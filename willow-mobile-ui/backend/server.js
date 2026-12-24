import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { addClient, broadcast } from './wsHub.js';
import { pollWillow } from './willowClient.js';
import { createSimulator } from './sim.js';

const MOWER_IP = process.env.MOWER_IP || '10.42.0.191';
const PORT = Number(process.env.PORT || 3001);

const fastify = Fastify({ logger: false });

await fastify.register(cors, { origin: true });
await fastify.register(websocket);

let lastFastUpdate = new Date().toISOString();
let latestTelemetry = null;

const sim = createSimulator((telemetry) => {
  latestTelemetry = telemetry;
  lastFastUpdate = telemetry.updatedAt;
  broadcast({ type: 'telemetry', data: telemetry });
});

fastify.get('/health', async () => ({
  ok: true,
  mowerIp: MOWER_IP,
  simEnabled: sim.isEnabled,
  lastFastUpdate
}));

fastify.get('/api/status', async () => {
  const now = Date.now();
  const ageMs = followState.lastUpdate ? now - followState.lastUpdate : null;
  const personDetected = Boolean(
    followState.active &&
    ageMs !== null &&
    ageMs < 3000 &&
    followState.targetArea > 0.02
  );
  return {
    ok: true,
    simEnabled: sim.isEnabled,
    telemetry: latestTelemetry,
    followState: {
      ...followState,
      ageMs,
      personDetected
    }
  };
});

fastify.get('/api/sim', async () => sim.status());

fastify.post('/api/sim', async (request) => {
  const result = sim.update(request.body ?? {});
  if (!result.simEnabled) {
    latestTelemetry = null;
    broadcast({ type: 'telemetry', data: null });
  }
  return result;
});

fastify.register(async function (app) {
  app.get('/ws', { websocket: true }, (socketOrConn) => {
    const clientSocket = addClient(socketOrConn);
    if (!clientSocket) return;

    clientSocket.on?.('error', (err) => {
      console.error('[ws] client error:', err?.message || err);
    });

    try {
      if (clientSocket.readyState === 1) {
        clientSocket.send(JSON.stringify({ type: 'telemetry', data: latestTelemetry }));
      }
    } catch (err) {
      console.error('[ws] initial send failed:', err?.message || err);
    }
  });
});

setInterval(async () => {
  if (sim.isEnabled) return;
  const data = await pollWillow(MOWER_IP);
  lastFastUpdate = new Date().toISOString();
  latestTelemetry = data;
  broadcast({ type: 'telemetry', data });
}, 2000);



const EMOTION_OPTIONS = [
  'HardEmergencyStop', 'EmergencyStop', 'Docked', 'FollowPersons', 'WaitForPersons',
  'NoPersonFound', 'SupervisedMappingFailed', 'Docking', 'QrScanning', 'QrScanned',
  'WifiConnected', 'WifiFailed', 'BackendConnected', 'UserLinked', 'BatteryEmpty',
  'BatteryLow', 'BatteryMedium', 'BatteryHigh', 'BatteryFull', 'RemoteControl'
];

let followState = { active: false, lastUpdate: 0, targetOffsetX: 0, targetArea: 0 };

fastify.post('/api/act', async (request, reply) => {
  const { action, emotionName } = request.body || {};
  const mowerIp = process.env.MOWER_IP || '10.42.0.191';


  if (action === 'followPerson') {
    const enabled = Boolean(request.body?.enabled);
    const vol = Number(request.body?.volume ?? 100);
    followState = { active: enabled, lastUpdate: Date.now(), targetOffsetX: 0, targetArea: 0 };

    if (sim.isEnabled) {
      return { ok: true, simulated: true, action, enabled, followState };
    }

    try {
      if (enabled) {
        await ensureManualDriving(mowerIp);
        const emoUrl = new URL(`http://${mowerIp}:8080/api/maintenance/showEmotion`);
        emoUrl.searchParams.set('emotionName', 'FollowPersons');
        await fetch(emoUrl.toString(), { method: 'PUT', headers: { accept: '*/*' }, signal: AbortSignal.timeout(8000) }).catch(() => {});
      } else {
        const emoUrl = new URL(`http://${mowerIp}:8080/api/maintenance/showEmotion`);
        emoUrl.searchParams.set('emotionName', 'WaitForPersons');
        await fetch(emoUrl.toString(), { method: 'PUT', headers: { accept: '*/*' }, signal: AbortSignal.timeout(8000) }).catch(() => {});
      }
      return { ok: true, simulated: false, action, enabled, followState };
    } catch (err) {
      return reply.code(502).send({ ok: false, simulated: false, action, error: err.message || 'Follow toggle failed' });
    }
  }

  if (action === 'followStep') {
    const offsetX = Number(request.body?.offsetX ?? 0);
    const areaRatio = Number(request.body?.areaRatio ?? 0);
    followState = { active: true, lastUpdate: Date.now(), targetOffsetX: offsetX, targetArea: areaRatio };

    if (sim.isEnabled) {
      return { ok: true, simulated: true, action, offsetX, areaRatio };
    }

    // Deadband on horizontal alignment (-0.22 to +0.22)
    if (Math.abs(offsetX) > 0.22) {
      const deg = Math.round(Math.min(25, Math.max(6, Math.abs(offsetX) * 28))) * (offsetX > 0 ? -1 : 1);
      const spinUrl = new URL(`http://${mowerIp}:8080/navigation/spinaround`);
      spinUrl.searchParams.set('rotation', String(deg));
      spinUrl.searchParams.set('speed', '0.2');
      const res = await fetch(spinUrl.toString(), { method: 'PUT', headers: { accept: '*/*' }, signal: AbortSignal.timeout(8000) });
      return { ok: res.ok, simulated: false, action, step: 'spin', rotation: deg, status: res.status };
    }

    // Move forward gently if person is in desired distance window (0.03 < areaRatio < 0.65)
    if (areaRatio > 0.03 && areaRatio < 0.65) {
      const fwdUrl = new URL(`http://${mowerIp}:8080/api/navigation/move`);
      fwdUrl.searchParams.set('distance', '0.15');
      fwdUrl.searchParams.set('speed', '0.18');
      const res = await fetch(fwdUrl.toString(), { method: 'PUT', headers: { accept: '*/*' }, signal: AbortSignal.timeout(8000) }).catch(() => null);
      return { ok: Boolean(res?.ok), simulated: false, action, step: 'forward', distance: 0.15, status: res?.status ?? 502 };
    }

    return { ok: true, simulated: false, action, step: 'hold', offsetX, areaRatio };
  }

  if (action === 'showEmotion') {
    if (!emotionName || !EMOTION_OPTIONS.includes(emotionName)) {
      return reply.code(400).send({ ok: false, error: 'Invalid emotionName' });
    }

    if (sim.isEnabled) {
      return { ok: true, simulated: true, action, emotionName };
    }

    const url = new URL(`http://${mowerIp}:8080/api/maintenance/showEmotion`);
    url.searchParams.set('emotionName', emotionName);

    try {
      const res = await fetch(url.toString(), {
        method: 'PUT',
        headers: { accept: '*/*' },
        signal: AbortSignal.timeout(12000)
      });
      const body = await res.text();
      return reply.code(res.status).send({
        ok: res.ok,
        simulated: false,
        action,
        emotionName,
        status: res.status,
        body
      });
    } catch (err) {
      const isTimeout = err?.name === 'TimeoutError' || err?.code === 'ABORT_ERR';
      return reply.code(isTimeout ? 504 : 502).send({
        ok: false,
        simulated: false,
        action,
        emotionName,
        status: isTimeout ? 504 : 502,
        error: isTimeout ? 'Toadi timed out (Wi-Fi spike)' : (err.cause?.code || err.message || 'Relay error')
      });
    }
  }

  if (action === 'manualDrive') {
    const enabled = Boolean(request.body?.enabled);
    if (sim.isEnabled) {
      return { ok: true, simulated: true, action, enabled };
    }
    const path = enabled ? '/api/navigation/startmanualdriving' : '/api/navigation/stopmanualdriving';
    try {
      const res = await fetch(`http://${mowerIp}:8080${path}`, {
        method: 'PUT',
        headers: { accept: '*/*' },
        signal: AbortSignal.timeout(10000)
      });
      const body = await res.text();
      return reply.code(res.status).send({
        ok: res.ok,
        simulated: false,
        action,
        enabled,
        status: res.status,
        body
      });
    } catch (err) {
      const isTimeout = err?.name === 'TimeoutError' || err?.code === 'ABORT_ERR';
      return reply.code(isTimeout ? 504 : 502).send({
        ok: false,
        simulated: false,
        action,
        enabled,
        status: isTimeout ? 504 : 502,
        error: isTimeout ? 'Toadi timed out' : (err.cause?.code || err.message || 'Relay error')
      });
    }
  }

  const manualDriveState = globalThis.__barkbotManualDriveState ??= new Map();
  const MANUAL_DRIVE_TTL_MS = 60_000;

  function resetManualDriveState(ip) {
    manualDriveState.delete(ip);
  }

  function markManualDriveActive(ip) {
    manualDriveState.set(ip, {
      active: true,
      verifiedAt: Date.now(),
      inFlight: null
    });
  }

  async function ensureManualDriving(ip, { force = false } = {}) {
    const now = Date.now();
    const current = manualDriveState.get(ip);

    if (
      !force &&
      current?.active &&
      now - current.verifiedAt < MANUAL_DRIVE_TTL_MS
    ) {
      return true;
    }

    if (current?.inFlight) {
      return current.inFlight;
    }

    const run = (async () => {
      try {
        const res = await fetch(`http://${ip}:8080/api/navigation/startmanualdriving`, {
          method: 'PUT',
          headers: { accept: '*/*' },
          signal: AbortSignal.timeout(6000)
        });
        if (!res.ok) {
          resetManualDriveState(ip);
          return false;
        }
        markManualDriveActive(ip);
        return true;
      } catch {
        resetManualDriveState(ip);
        return false;
      }
    })();

    manualDriveState.set(ip, {
      active: current?.active ?? false,
      verifiedAt: current?.verifiedAt ?? 0,
      inFlight: run
    });

    return run;
  }

  if (action === 'stop' || action === 'releaseEStop') {
    if (sim.isEnabled) {
      return { ok: true, simulated: true, action };
    }
    const path = action === 'stop' ? '/api/navigation/stop' : '/api/navigation/releaseEmergencyStop';
    try {
      const res = await fetch(`http://${mowerIp}:8080${path}`, {
        method: 'PUT',
        headers: { accept: '*/*' },
        signal: AbortSignal.timeout(8000)
      });
      const body = await res.text();
      return reply.code(res.status).send({
        ok: res.ok,
        simulated: false,
        action,
        status: res.status,
        body
      });
    } catch (err) {
      const isTimeout = err?.name === 'TimeoutError' || err?.code === 'ABORT_ERR';
      return reply.code(isTimeout ? 504 : 502).send({
        ok: false,
        simulated: false,
        action,
        status: isTimeout ? 504 : 502,
        error: isTimeout ? 'Toadi timed out' : (err.cause?.code || err.message || 'Relay error')
      });
    }
  }

  if (action === 'moveForward' || action === 'moveBackward') {
    const speed = Number(request.body?.speed ?? 0.2);
    const distance = Number(request.body?.distance ?? 0.3);
    const turnRadius = Number(request.body?.turnRadius ?? 0);
    if (sim.isEnabled) {
      return { ok: true, simulated: true, action, speed, distance, turnRadius };
    }

    await ensureManualDriving(mowerIp);

    const isFwd = action === 'moveForward';
    const url = new URL(
      isFwd
        ? `http://${mowerIp}:8080/api/navigation/forward`
        : `http://${mowerIp}:8080/navigation/backwards`
    );
    url.searchParams.set('speed', speed.toFixed(1));
    url.searchParams.set('distance', distance.toFixed(1));
    url.searchParams.set('turnRadius', turnRadius.toFixed(1));

    try {
      const res = await fetch(url.toString(), {
        method: isFwd ? 'PUT' : 'GET',
        headers: { accept: '*/*' },
        signal: AbortSignal.timeout(10000)
      });
      const body = await res.text();
      return reply.code(res.status).send({
        ok: res.ok,
        simulated: false,
        action,
        speed,
        distance,
        turnRadius,
        status: res.status,
        body
      });
    } catch (err) {
      const isTimeout = err?.name === 'TimeoutError' || err?.code === 'ABORT_ERR';
      return reply.code(isTimeout ? 504 : 502).send({
        ok: false,
        simulated: false,
        action,
        status: isTimeout ? 504 : 502,
        error: isTimeout ? 'Toadi timed out' : (err.cause?.code || err.message || 'Relay error')
      });
    }
  }

  async function playCueSound(targetIp, vol, fileName = 'R2D2.wav') {
    const clampedVol = Math.min(Math.max(Math.round(Number(vol ?? 100)), 0), 100);
    if (clampedVol <= 0) return;
    const soundUrl = new URL(`http://${targetIp}:8080/maintenance/sound/play`);
    soundUrl.searchParams.set('fileName', fileName);
    soundUrl.searchParams.set('volume', String(clampedVol));
    await fetch(soundUrl.toString(), {
      method: 'GET',
      headers: { accept: '*/*' },
      signal: AbortSignal.timeout(8000)
    }).catch(() => {});
  }

  if (action === 'spin' || action === 'happySpin') {
    const isHappy = action === 'happySpin';
    const speed = Math.min(Math.max(Number(request.body?.speed ?? (isHappy ? 0.15 : 0.2)), 0.05), 0.35);
    const rotation = Number(request.body?.rotation ?? (isHappy ? 360 : 45));
    if (sim.isEnabled) {
      return { ok: true, simulated: true, action, speed, rotation };
    }

    await ensureManualDriving(mowerIp);

    if (isHappy) {
      const emoUrl = new URL(`http://${mowerIp}:8080/api/maintenance/showEmotion`);
      emoUrl.searchParams.set('emotionName', 'FollowPersons');
      await fetch(emoUrl.toString(), {
        method: 'PUT',
        headers: { accept: '*/*' },
        signal: AbortSignal.timeout(8000)
      }).catch(() => {});
    }
    if (isHappy) {
      // Sound cue removed from happySpin to reduce power draw on external supply
    }

    try {
      const spinUrl = new URL(`http://${mowerIp}:8080/navigation/spinaround`);
      spinUrl.searchParams.set('speed', String(speed));
      spinUrl.searchParams.set('rotation', String(rotation));
      const res = await fetch(spinUrl.toString(), {
        method: 'GET',
        headers: { accept: '*/*' },
        signal: AbortSignal.timeout(12000)
      });
      const body = await res.text();
      return reply.code(res.status).send({
        ok: res.ok,
        simulated: false,
        action,
        speed,
        rotation,
        status: res.status,
        body
      });
    } catch (err) {
      const isTimeout = err?.name === 'TimeoutError' || err?.code === 'ABORT_ERR';
      return reply.code(isTimeout ? 504 : 502).send({
        ok: false,
        simulated: false,
        action,
        status: isTimeout ? 504 : 502,
        error: isTimeout ? 'Toadi timed out' : (err.cause?.code || err.message || 'Relay error')
      });
    }
  }

  if (action === 'dogTrick') {
    const TRICK_PRESETS = {
      greet: {
        emotionName: 'FollowPersons',
        steps: [
          { type: 'forward', speed: 0.2, distance: 0.2 },
          { type: 'spin', speed: 0.25, rotation: 360 }
        ]
      },
      wiggle: {
        emotionName: 'RemoteControl',
        steps: [
          { type: 'spin', speed: 0.25, rotation: 35 },
          { type: 'spin', speed: 0.25, rotation: -70 },
          { type: 'spin', speed: 0.25, rotation: 35 }
        ]
      },
      bow: {
        emotionName: 'FollowPersons',
        steps: [
          { type: 'forward', speed: 0.2, distance: 0.2 },
          { type: 'pause', ms: 600 },
          { type: 'backward', speed: 0.2, distance: 0.2 }
        ]
      },
      search: {
        emotionName: 'WaitForPersons',
        steps: [
          { type: 'spin', speed: 0.2, rotation: 45 },
          { type: 'pause', ms: 500 },
          { type: 'spin', speed: 0.2, rotation: -90 },
          { type: 'pause', ms: 500 },
          { type: 'spin', speed: 0.2, rotation: 45 }
        ]
      },
      patrol: {
        emotionName: 'FollowPersons',
        steps: [
          { type: 'forward', speed: 0.2, distance: 0.35 },
          { type: 'pause', ms: 400 },
          { type: 'spin', speed: 0.2, rotation: 90 },
          { type: 'pause', ms: 400 },
          { type: 'spin', speed: 0.2, rotation: -90 },
          { type: 'pause', ms: 400 },
          { type: 'backward', speed: 0.2, distance: 0.35 }
        ]
      },
      lookAround: {
        emotionName: 'WaitForPersons',
        steps: [
          { type: 'spin', speed: 0.2, rotation: 60 },
          { type: 'pause', ms: 450 },
          { type: 'spin', speed: 0.2, rotation: -120 },
          { type: 'pause', ms: 450 },
          { type: 'spin', speed: 0.2, rotation: 60 }
        ]
      }
    };

    const trickName = String(request.body?.trick || 'greet');
    const preset = TRICK_PRESETS[trickName] || TRICK_PRESETS.greet;
    const chosenEmotion = EMOTION_OPTIONS.includes(request.body?.emotionName)
      ? request.body.emotionName
      : preset.emotionName;
    const steps = Array.isArray(request.body?.steps) && request.body.steps.length > 0
      ? request.body.steps
      : preset.steps;

    if (sim.isEnabled) {
      return { ok: true, simulated: true, action, trick: trickName, emotionName: chosenEmotion, steps };
    }

    await ensureManualDriving(mowerIp);

    if (trickName === 'greet' || trickName === 'wiggle') {
      await playCueSound(mowerIp, request.body?.volume ?? 100, 'R2D2.wav');
    }

    const emoUrl = new URL(`http://${mowerIp}:8080/api/maintenance/showEmotion`);
    emoUrl.searchParams.set('emotionName', chosenEmotion);
    await fetch(emoUrl.toString(), {
      method: 'PUT',
      headers: { accept: '*/*' },
      signal: AbortSignal.timeout(8000)
    }).catch(() => {});

    const results = [];
    try {
      for (const step of steps) {
        if (step.type === 'pause') {
          const ms = Math.min(Math.max(Number(step.ms ?? 400), 50), 3000);
          await new Promise((r) => setTimeout(r, ms));
          results.push({ type: 'pause', ms, ok: true });
          continue;
        }

        if (step.type === 'forward' || step.type === 'backward') {
          const isFwd = step.type === 'forward';
          const speed = Math.min(Math.max(Number(step.speed ?? 0.2), 0.05), 0.5);
          const distance = Math.min(Math.max(Number(step.distance ?? 0.2), 0.05), 1.0);
          const turnRadius = Number(step.turnRadius ?? 0);
          const navUrl = new URL(
            isFwd
              ? `http://${mowerIp}:8080/api/navigation/forward`
              : `http://${mowerIp}:8080/navigation/backwards`
          );
          navUrl.searchParams.set('speed', speed.toFixed(2));
          navUrl.searchParams.set('distance', distance.toFixed(2));
          navUrl.searchParams.set('turnRadius', turnRadius.toFixed(1));

          const res = await fetch(navUrl.toString(), {
            method: isFwd ? 'PUT' : 'GET',
            headers: { accept: '*/*' },
            signal: AbortSignal.timeout(10000)
          });
          results.push({ type: step.type, speed, distance, status: res.status, ok: res.ok });
          await new Promise((r) => setTimeout(r, 900));
          continue;
        }

        if (step.type === 'spin') {
          const speed = Math.min(Math.max(Number(step.speed ?? 0.2), 0.05), 0.5);
          const rotation = Math.min(Math.max(Number(step.rotation ?? 45), -360), 360);
          const spinUrl = new URL(`http://${mowerIp}:8080/navigation/spinaround`);
          spinUrl.searchParams.set('speed', speed.toFixed(2));
          spinUrl.searchParams.set('rotation', String(rotation));

          const res = await fetch(spinUrl.toString(), {
            method: 'GET',
            headers: { accept: '*/*' },
            signal: AbortSignal.timeout(10000)
          });
          results.push({ type: 'spin', speed, rotation, status: res.status, ok: res.ok });
          await new Promise((r) => setTimeout(r, 900));
        }
      }

      return reply.code(200).send({
        ok: true,
        simulated: false,
        action,
        trick: trickName,
        emotionName: chosenEmotion,
        results
      });
    } catch (err) {
      const isTimeout = err?.name === 'TimeoutError' || err?.code === 'ABORT_ERR';
      return reply.code(isTimeout ? 504 : 502).send({
        ok: false,
        simulated: false,
        action,
        trick: trickName,
        results,
        status: isTimeout ? 504 : 502,
        error: isTimeout ? 'Toadi timed out during trick' : (err.cause?.code || err.message || 'Relay error')
      });
    }
  }

  if (action === 'setVolume') {
    const volume = Math.min(Math.max(Math.round(Number(request.body?.volume ?? 100)), 0), 100);
    if (sim.isEnabled) {
      return { ok: true, simulated: true, action, volume };
    }
    try {
      const res = await fetch(`http://${mowerIp}:8080/settings/audioPlayer/masterVolume`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', accept: '*/*' },
        body: JSON.stringify(volume),
        signal: AbortSignal.timeout(8000)
      });
      const body = await res.text();
      return reply.code(res.status).send({ ok: res.ok, simulated: false, action, volume, status: res.status, body });
    } catch (err) {
      const isTimeout = err?.name === 'TimeoutError' || err?.code === 'ABORT_ERR';
      return reply.code(isTimeout ? 504 : 502).send({
        ok: false, simulated: false, action, volume,
        status: isTimeout ? 504 : 502,
        error: isTimeout ? 'Toadi timed out' : (err.cause?.code || err.message || 'Relay error')
      });
    }
  }

  if (action === 'playSound' || action === 'stopSound') {
    const isStop = action === 'stopSound';
    const fileName = String(request.body?.fileName || request.body?.soundName || 'R2D2.wav');
    const volume = Math.min(Math.max(Math.round(Number(request.body?.volume ?? 100)), 0), 100);
    if (sim.isEnabled) {
      return { ok: true, simulated: true, action, fileName, volume };
    }

    const url = isStop
      ? new URL(`http://${mowerIp}:8080/maintenance/sound/stop`)
      : new URL(`http://${mowerIp}:8080/maintenance/sound/play`);
    if (!isStop) {
      url.searchParams.set('fileName', fileName);
      url.searchParams.set('volume', String(volume));
    }

    try {
      const res = await fetch(url.toString(), {
        method: 'GET',
        headers: { accept: '*/*' },
        signal: AbortSignal.timeout(8000)
      });
      const body = await res.text();
      return reply.code(res.status).send({
        ok: res.ok,
        simulated: false,
        action,
        fileName,
        volume,
        status: res.status,
        body
      });
    } catch (err) {
      const isTimeout = err?.name === 'TimeoutError' || err?.code === 'ABORT_ERR';
      return reply.code(isTimeout ? 504 : 502).send({
        ok: false,
        simulated: false,
        action,
        fileName,
        volume,
        status: isTimeout ? 504 : 502,
        error: isTimeout ? 'Toadi timed out' : (err.cause?.code || err.message || 'Relay error')
      });
    }
  }

  return reply.code(400).send({ ok: false, error: 'Unsupported action' });
});


await fastify.listen({ port: PORT, host: '0.0.0.0' });
console.log(`Willow relay listening on http://0.0.0.0:${PORT}`);

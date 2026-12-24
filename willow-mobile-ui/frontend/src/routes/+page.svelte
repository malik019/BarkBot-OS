<script>
  let followStatus = $state({
    active: false,
    personDetected: false,
    targetOffsetX: 0,
    targetArea: 0
  });

  async function refreshFollowStatus() {
    try {
      const res = await fetch('http://localhost:3001/api/status');
      if (!res.ok) return;
      const data = await res.json();
      if (data?.followState) {
        followStatus = {
          active: Boolean(data.followState.active),
          personDetected: Boolean(data.followState.personDetected),
          targetOffsetX: Number(data.followState.targetOffsetX ?? 0),
          targetArea: Number(data.followState.targetArea ?? 0)
        };
      }
    } catch {
      // ignore transient network errors while switching hotspots
    }
  }

  $effect(() => {
    refreshFollowStatus();
    const timer = setInterval(refreshFollowStatus, 750);
    return () => clearInterval(timer);
  });

  import PowerGraph from '#lib/PowerGraph.svelte';
  import PowerBarGraph from '#lib/PowerBarGraph.svelte';
  import EyeController from '#lib/EyeController.svelte';
  import { onMount } from 'svelte';
  import { connectRelayWebSocket, fetchSimStatus, setSimState } from '#lib/willowSim.js';

  let linkStatus = $state('connecting');
  let simEnabled = $state(false);
  let busy = $state(false);
  let dogBusy = $state(false);
  let manualDriveOn = $state(false);
  let dogStatus = $state('');
  let activeDogMood = $state('');
  let activeDogAction = $state('');
  /**
   * @typedef {Object} TelemetryPower
   * @property {number=} batVoltage
   * @property {number=} watts
   */

  /**
   * @typedef {Object} TelemetryState
   * @property {boolean} simulated
   * @property {boolean} online
   * @property {string} activity
   * @property {number|null} battery
   * @property {string|null} dockState
   * @property {string|null} rainSensor
   * @property {string|null} zone
   * @property {number|null} bladeRpm
   * @property {number|null} groundSpeed
   * @property {number|null} heading
   * @property {string} errorCode
   * @property {string} mowerIp
   * @property {TelemetryPower|null} power
   * @property {string|null} updatedAt
   */

  /** @type {TelemetryState} */
  let telemetry = $state({
    simulated: false,
    online: false,
    activity: 'PAUSED',
    battery: null,
    dockState: null,
    rainSensor: null,
    zone: null,
    bladeRpm: null,
    groundSpeed: null,
    heading: null,
    errorCode: 'NONE',
    mowerIp: '10.42.0.191',
    power: null,
    updatedAt: null
  });

  /** @param {Record<string, any>} payload @param {string} label @param {string} [key=''] */
  async function sendDogAct(payload, label, key = '') {
    dogBusy = true;
    dogStatus = '';
    if (payload.action === 'showEmotion') {
      activeDogMood = key || payload.emotionName || '';
    } else if (key) {
      activeDogAction = key;
    }

    try {
      const host =
        typeof window !== 'undefined' && window.location?.hostname
          ? window.location.hostname
          : '127.0.0.1';
      const enrichedPayload =
        payload.action === 'dogTrick' || payload.action === 'happySpin'
          ? { volume: soundVolume, ...payload }
          : payload;
      const res = await fetch(`http://${host}:3001/api/act`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(enrichedPayload)
      });
      const data = await res.json();
      if (data.simulated) {
        dogStatus = `Sim: ${label}`;
      } else if (res.ok && data.ok) {
        dogStatus = `OK: ${label} (${data.status ?? res.status})`;
      } else if (
        payload.action === 'showEmotion' &&
        (data.status === 500 || res.status === 500) &&
        !data.body
      ) {
        dogStatus = `Cue: ${label} (FW 500)`;
      } else {
        dogStatus = `${label}: ${data.error || `HTTP ${data.status || res.status}`}`;
      }
    } catch {
      dogStatus = `${label}: Relay unreachable`;
    } finally {
      dogBusy = false;
      if (key && payload.action !== 'showEmotion') {
        setTimeout(() => {
          if (activeDogAction === key) activeDogAction = '';
        }, 700);
      }
    }
  }

  async function toggleManualDrive() {
    const nextState = !manualDriveOn;
    await sendDogAct(
      { action: 'manualDrive', enabled: nextState },
      nextState ? 'Manual ON' : 'Manual OFF',
      'manualDrive'
    );
    manualDriveOn = nextState;
  }

  const zones = ['Front Lawn', 'Backyard', 'Side Strip'];

  function resetOffline() {
    telemetry = {
      simulated: false,
      online: false,
      activity: 'PAUSED',
      battery: null,
      dockState: null,
      rainSensor: null,
      zone: null,
      bladeRpm: null,
      groundSpeed: null,
      heading: null,
      errorCode: 'NONE',
      mowerIp: '10.42.0.191',
      power: null,
      updatedAt: null
    };
  }

  /** @param {Partial<TelemetryState>|null|undefined} data */
  function applyTelemetry(data) {
    if (!data) {
      resetOffline();
      return;
    }
    telemetry = { ...telemetry, ...data };
  }

  /** @param {string|null|undefined} iso */
  function formatTime(iso) {
    if (!iso) return '--';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '--' : d.toLocaleTimeString();
  }

  async function toggleSim() {
    if (busy) return;
    busy = true;
    try {
      const res = await setSimState({ enabled: !simEnabled });
      simEnabled = Boolean(res.simEnabled);
      applyTelemetry(res.telemetry);
    } catch (err) {
      console.error('Failed to toggle simulation:', err);
    } finally {
      busy = false;
    }
  }

  /** @param {Record<string, any>} patch */
  async function updateScenario(patch) {
    if (!simEnabled || busy) return;
    busy = true;
    try {
      const res = await setSimState(patch);
      applyTelemetry(res.telemetry);
    } catch (err) {
      console.error('Failed to update scenario:', err);
    } finally {
      busy = false;
    }
  }

  onMount(() => {
    fetchSimStatus()
      .then((res) => {
        simEnabled = Boolean(res.simEnabled);
        applyTelemetry(res.telemetry);
      })
      .catch(() => {});

    const disconnect = connectRelayWebSocket({
      onStatus: (/** @type {string} */ status) => {
        linkStatus = status;
      },
      onMessage: (/** @type {any} */ msg) => {
        if (msg?.type === 'telemetry') {
          if (msg.data?.simulated) simEnabled = true;
          applyTelemetry(msg.data);
        }
      }
    });

    return disconnect;
  });

  /** @param {boolean} isOn */
  function manualBtnClass(isOn) {
    return isOn
      ? 'rounded-lg px-3 py-1.5 text-xs font-medium border transition active:scale-95 disabled:opacity-60 cursor-pointer bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm shadow-emerald-500/20'
      : 'rounded-lg px-3 py-1.5 text-xs font-medium border transition active:scale-95 disabled:opacity-60 cursor-pointer bg-slate-800 text-slate-200 border-slate-700 hover:border-slate-600';
  }

  /** @param {boolean} isActive */
  function moodBtnClass(isActive) {
    return isActive
      ? 'rounded-lg border px-3 py-1.5 text-xs transition active:scale-95 disabled:opacity-60 cursor-pointer bg-sky-500/25 text-sky-200 border-sky-400 font-medium'
      : 'rounded-lg border px-3 py-1.5 text-xs transition active:scale-95 disabled:opacity-60 cursor-pointer bg-slate-800 text-slate-200 border-slate-700 hover:border-sky-500/60';
  }

  /** @param {boolean} isActive */
  function moveBtnClass(isActive) {
    return isActive
      ? 'rounded-lg border px-3 py-1.5 text-xs transition active:scale-95 disabled:opacity-60 cursor-pointer bg-emerald-500/25 text-emerald-200 border-emerald-400 font-medium'
      : 'rounded-lg border px-3 py-1.5 text-xs transition active:scale-95 disabled:opacity-60 cursor-pointer bg-slate-800 text-slate-200 border-slate-700 hover:border-slate-500';
  }

  /** @param {boolean} isActive */
  function happyBtnClass(isActive) {
    return isActive
      ? 'rounded-lg border px-3 py-1.5 text-xs font-medium transition active:scale-95 disabled:opacity-60 cursor-pointer bg-sky-500/40 text-white border-sky-300 shadow-sm shadow-sky-500/30'
      : 'rounded-lg border px-3 py-1.5 text-xs font-medium transition active:scale-95 disabled:opacity-60 cursor-pointer bg-sky-600/30 text-sky-200 border-sky-500/50 hover:bg-sky-600/40';
  }

  /** @param {boolean} isActive */
  function trickBtnClass(isActive) {
    return isActive
      ? 'rounded-lg border px-3 py-1.5 text-xs font-medium transition active:scale-95 disabled:opacity-60 cursor-pointer bg-amber-500/25 text-amber-200 border-amber-400 shadow-sm shadow-amber-500/20'
      : 'rounded-lg border px-3 py-1.5 text-xs font-medium transition active:scale-95 disabled:opacity-60 cursor-pointer bg-slate-800 text-slate-200 border-slate-700 hover:border-amber-500/60';
  }

  /** @param {boolean} isActive */
  function stopBtnClass(isActive) {
    return isActive
      ? 'rounded-lg border px-3 py-1.5 text-xs font-medium transition active:scale-95 disabled:opacity-60 cursor-pointer bg-rose-500/30 text-rose-200 border-rose-400'
      : 'rounded-lg border px-3 py-1.5 text-xs font-medium transition active:scale-95 disabled:opacity-60 cursor-pointer bg-rose-950/50 text-rose-300 border-rose-800/70 hover:border-rose-500/70';
  }

  /** @param {boolean} isActive */
  function soundBtnClass(isActive) {
    return isActive
      ? 'rounded-lg border px-3 py-1.5 text-xs font-medium transition active:scale-95 disabled:opacity-60 cursor-pointer bg-violet-500/25 text-violet-200 border-violet-400 shadow-sm shadow-violet-500/20'
      : 'rounded-lg border px-3 py-1.5 text-xs font-medium transition active:scale-95 disabled:opacity-60 cursor-pointer bg-slate-800 text-slate-200 border-slate-700 hover:border-violet-500/60';
  }

  let soundVolume = $state(100);
  const BARKBOT_SOUNDS = [
    { file: 'R2D2.wav', label: 'R2D2' }
  ];


  /** @param {number} nextVol */
  async function applySoundVolume(nextVol) {
    const clamped = Math.min(100, Math.max(0, Math.round(Number(nextVol) || 0)));
    soundVolume = clamped;
    await sendDogAct({ action: 'setVolume', volume: clamped }, `Volume ${clamped}%`, 'sound_vol');
  }
</script>

<main class="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6">
  <header class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
    <div class="min-w-0">
      <h1 class="text-lg font-semibold tracking-tight">Toadi / Willow</h1>
      <p class="text-xs text-slate-400">
        Activity:
        <span
          class="font-medium {telemetry.activity === 'ERROR'
            ? 'text-rose-400'
            : telemetry.activity === 'RAIN_DELAY'
              ? 'text-amber-300'
              : 'text-emerald-400'}"
        >
          {telemetry.activity ?? 'PAUSED'}
        </span>
      </p>
    </div>

    <div class="flex items-center gap-2 shrink-0">
      <button
        type="button"
        disabled={busy}
        onclick={toggleSim}
        class="rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer {simEnabled
          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
          : 'bg-sky-500/20 text-sky-200 border border-sky-400/50 hover:bg-sky-500/30'}"
      >
        {simEnabled ? 'Sim: ON' : 'Simulate'}
      </button>

      <span
        class="rounded-full px-3 py-1 text-xs font-medium {linkStatus === 'live'
          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
          : 'bg-slate-800 text-slate-400 border border-slate-700'}"
      >
        {linkStatus === 'live' ? 'Live' : linkStatus}
      </span>
    </div>
  </header>

  {#if simEnabled}
    <section class="mt-4 space-y-3 rounded-xl border border-slate-800/80 bg-slate-900/40 p-3.5">
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onclick={() =>
            updateScenario({ errorCode: 'NONE', activity: 'MOWING', dockState: 'UNDOCKED' })}
          class="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs hover:border-slate-700 cursor-pointer"
        >
          Mow
        </button>
        <button
          type="button"
          disabled={busy}
          onclick={() => updateScenario({ activity: 'PAUSED' })}
          class="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs hover:border-slate-700 cursor-pointer"
        >
          Pause
        </button>
        <button
          type="button"
          disabled={busy}
          onclick={() => updateScenario({ activity: 'RETURNING' })}
          class="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs hover:border-slate-700 cursor-pointer"
        >
          Return to Dock
        </button>
        <button
          type="button"
          disabled={busy}
          onclick={() =>
            updateScenario({ activity: 'DOCKED', dockState: 'CHARGING', battery: 65 })}
          class="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs hover:border-slate-700 cursor-pointer"
        >
          Charge (65%)
        </button>
        <button
          type="button"
          disabled={busy}
          onclick={() =>
            updateScenario({
              errorCode: 'NONE',
              activity: 'MOWING',
              dockState: 'UNDOCKED',
              battery: 21
            })}
          class="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs hover:border-slate-700 cursor-pointer"
        >
          Low Battery (21%)
        </button>
        <button
          type="button"
          disabled={busy}
          onclick={() =>
            updateScenario({ rainSensor: telemetry.rainSensor === 'WET' ? 'DRY' : 'WET' })}
          class="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs hover:border-slate-700 cursor-pointer"
        >
          Rain: {telemetry.rainSensor ?? 'DRY'}
        </button>
        <button
          type="button"
          disabled={busy}
          onclick={() =>
            updateScenario({
              errorCode: telemetry.errorCode === 'NONE' ? 'STUCK' : 'NONE'
            })}
          class="rounded-lg border px-3 py-1.5 text-xs cursor-pointer {telemetry.errorCode !== 'NONE'
            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
            : 'bg-slate-900 border-slate-800 hover:border-slate-700'}"
        >
          {telemetry.errorCode !== 'NONE' ? `Clear Fault (${telemetry.errorCode})` : 'Simulate Stuck'}
        </button>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-800/70">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[11px] uppercase tracking-wider text-slate-400 mr-1">Zone:</span>
          {#each zones as z}
            <button
              type="button"
              disabled={busy}
              onclick={() => updateScenario({ zone: z })}
              class="rounded-md px-2.5 py-1 text-xs border transition cursor-pointer {telemetry.zone === z
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'}"
            >
              {z}
            </button>
          {/each}
        </div>

        <label class="flex items-center gap-2 text-xs text-slate-300">
          <span class="text-[11px] uppercase tracking-wider text-slate-400">Battery:</span>
          <input
            type="range"
            min="10"
            max="100"
            value={telemetry.battery ?? 84}
            onchange={(e) => updateScenario({ battery: Number(e.currentTarget.value) })}
            class="accent-emerald-400 cursor-pointer"
          />
          <span class="w-9 text-right font-mono">{telemetry.battery ?? '--'}%</span>
        </label>
      </div>
    </section>
  {/if}

  <section class="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
    <div class="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div class="text-[11px] uppercase tracking-wider text-slate-400">Battery</div>
      <div class="mt-1 text-2xl font-semibold">
        {telemetry.battery !== null && telemetry.battery !== undefined ? `${telemetry.battery}%` : '--%'}
      </div>
      {#if telemetry.power?.batVoltage !== null && telemetry.power?.batVoltage !== undefined}
        <div class="mt-1 text-xs text-slate-400 tabular-nums">
          {telemetry.power.batVoltage.toFixed(2)} V{telemetry.power.watts !== null && telemetry.power.watts !== undefined ? ` · ${telemetry.power.watts.toFixed(1)} W` : ''}
        </div>
      {/if}
    </div>

    <div class="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div class="text-[11px] uppercase tracking-wider text-slate-400">Dock State</div>
      <div class="mt-1 text-lg font-medium">{telemetry.dockState ?? '--'}</div>
    </div>

    <div class="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div class="text-[11px] uppercase tracking-wider text-slate-400">Active Zone</div>
      <div class="mt-1 text-lg font-medium">{telemetry.zone ?? '--'}</div>
    </div>

    <div class="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div class="text-[11px] uppercase tracking-wider text-slate-400">Blade / Speed</div>
      <div class="mt-1 text-lg font-medium">
        {telemetry.bladeRpm !== null && telemetry.bladeRpm !== undefined
          ? `${telemetry.bladeRpm} RPM · ${telemetry.groundSpeed ?? 0} m/s`
          : '--'}
      </div>
    </div>

    <div class="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div class="text-[11px] uppercase tracking-wider text-slate-400">Rain / Fault</div>
      <div
        class="mt-1 text-lg font-medium {telemetry.errorCode && telemetry.errorCode !== 'NONE'
          ? 'text-rose-400'
          : ''}"
      >
        {telemetry.rainSensor ?? '--'}
        {telemetry.errorCode && telemetry.errorCode !== 'NONE' ? ` · ${telemetry.errorCode}` : ''}
      </div>
    </div>

    <div class="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div class="text-[11px] uppercase tracking-wider text-slate-400">Heading / Updated</div>
      <div class="mt-1 text-lg font-medium">
        {telemetry.heading !== null && telemetry.heading !== undefined ? `${telemetry.heading}° · ` : ''}
        {formatTime(telemetry.updatedAt)}
      </div>
    </div>
  </section>

  <PowerGraph power={telemetry?.power} updatedAt={telemetry?.updatedAt ?? undefined} />
  <PowerBarGraph power={telemetry?.power} updatedAt={telemetry?.updatedAt ?? undefined} />
  <section class="mt-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <div class="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
          WORKSHOP DOG COMPANION · BLADE DISCONNECTED
        </div>
        <div class="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-300">
          <span>Rover mode: <strong>{manualDriveOn ? 'Manual Drive ON' : 'Standby'}</strong></span>
          {#if dogStatus}
            <span class="rounded-full bg-slate-800 border border-slate-700 px-2.5 py-0.5 text-[11px] text-sky-300">
              {dogStatus}
            </span>
          {/if}
        </div>
      </div>

      <button
        type="button"
        onclick={toggleManualDrive}
        class={manualBtnClass(manualDriveOn)}
      >
        {manualDriveOn ? 'Manual Drive: ON' : 'Enable Manual Drive'}
      </button>
    </div>

    <div class="flex flex-wrap gap-2">
      <button
        type="button"
        disabled={dogBusy}
        onclick={() => sendDogAct({ action: 'showEmotion', emotionName: 'WaitForPersons' }, 'Look for Person', 'WaitForPersons')}
        class={moodBtnClass(activeDogMood === 'WaitForPersons')}
      >
        Look for Person
      </button>
      <button
        type="button"
        disabled={dogBusy}
        onclick={() => sendDogAct({ action: 'showEmotion', emotionName: 'FollowPersons' }, 'Follow Cue', 'FollowPersons')}
        class={moodBtnClass(activeDogMood === 'FollowPersons')}
      >
        Follow Cue
      </button>
      <button
        type="button"
        onclick={() => sendDogAct({ action: 'followPerson', enabled: true, volume: soundVolume }, 'Follow Person ON', 'follow_on')}
        class={soundBtnClass(activeDogAction === 'follow_on')}
      >
        Follow Person
      </button>
      <button
        type="button"
        onclick={() => sendDogAct({ action: 'followPerson', enabled: false }, 'Follow Person OFF', 'follow_off')}
        class={soundBtnClass(activeDogAction === 'follow_off')}
      >
        Stop Follow
      </button>
      {#if followStatus.active}
<div class="follow-status-badge" data-testid="follow-status-badge">
        <span class="pill {followStatus.active ? 'on' : 'off'}">
          Follow: {followStatus.active ? 'ACTIVE' : 'IDLE'}
        </span>
        <span class="pill {followStatus.personDetected ? 'detected' : 'none'}">
          Person: {followStatus.personDetected ? 'DETECTED' : 'NO TARGET'}
        </span>
        <span class="metric">offsetX: {followStatus.targetOffsetX >= 0 ? '+' : ''}{followStatus.targetOffsetX.toFixed(2)}</span>
        <span class="metric">area: {followStatus.targetArea.toFixed(3)}</span>
      </div>
{/if}
      <button
        type="button"
        disabled={dogBusy}
        onclick={() => sendDogAct({ action: 'showEmotion', emotionName: 'NoPersonFound' }, 'Lost Person', 'NoPersonFound')}
        class={moodBtnClass(activeDogMood === 'NoPersonFound')}
      >
        Lost Person
      </button>
      <button
        type="button"
        disabled={dogBusy}
        onclick={() => sendDogAct({ action: 'showEmotion', emotionName: 'RemoteControl' }, 'Dog Mode Eyes', 'RemoteControl')}
        class={moodBtnClass(activeDogMood === 'RemoteControl')}
      >
        Dog Mode Eyes
      </button>
    </div>

    <div class="flex flex-wrap gap-2 pt-1 border-t border-slate-800/80">
      <button
        type="button"
        disabled={dogBusy}
        onclick={() => sendDogAct({ action: 'moveForward', speed: 0.2, distance: 0.2 }, 'Step Forward', 'fwd')}
        class={moveBtnClass(activeDogAction === 'fwd')}
      >
        Step Fwd (0.2m)
      </button>
      <button
        type="button"
        disabled={dogBusy}
        onclick={() => sendDogAct({ action: 'moveBackward', speed: 0.2, distance: 0.2 }, 'Step Back', 'back')}
        class={moveBtnClass(activeDogAction === 'back')}
      >
        Step Back (0.2m)
      </button>
      <button
        type="button"
        disabled={dogBusy}
        onclick={() => sendDogAct({ action: 'spin', speed: 0.2, rotation: 45 }, 'Spin Left', 'left')}
        class={moveBtnClass(activeDogAction === 'left')}
      >
        Spin Left 45°
      </button>
      <button
        type="button"
        disabled={dogBusy}
        onclick={() => sendDogAct({ action: 'spin', speed: 0.2, rotation: -45 }, 'Spin Right', 'right')}
        class={moveBtnClass(activeDogAction === 'right')}
      >
        Spin Right 45°
      </button>
      <button
        type="button"
        disabled={dogBusy}
        onclick={() => sendDogAct({ action: 'happySpin', speed: 0.25, rotation: 360 }, 'Happy Spin', 'happy')}
        class={happyBtnClass(activeDogAction === 'happy')}
      >
        Happy Spin (360°)
      </button>
    </div>

    <div class="flex flex-wrap gap-2 pt-1 border-t border-slate-800/80">
      <button
        type="button"
        disabled={dogBusy}
        onclick={() => sendDogAct({ action: 'dogTrick', trick: 'greet' }, 'Trick: Greet', 'trick_greet')}
        class={trickBtnClass(activeDogAction === 'trick_greet')}
      >
        Greet
      </button>
      <button
        type="button"
        disabled={dogBusy}
        onclick={() => sendDogAct({ action: 'dogTrick', trick: 'wiggle' }, 'Trick: Tail Wiggle', 'trick_wiggle')}
        class={trickBtnClass(activeDogAction === 'trick_wiggle')}
      >
        Tail Wiggle
      </button>
      <button
        type="button"
        disabled={dogBusy}
        onclick={() => sendDogAct({ action: 'dogTrick', trick: 'bow' }, 'Trick: Play Bow', 'trick_bow')}
        class={trickBtnClass(activeDogAction === 'trick_bow')}
      >
        Play Bow
      </button>
      <button
        type="button"
        disabled={dogBusy}
        onclick={() => sendDogAct({ action: 'dogTrick', trick: 'search' }, 'Trick: Scan', 'trick_search')}
        class={trickBtnClass(activeDogAction === 'trick_search')}
      >
        Scan
      </button>
      <button
        type="button"
        disabled={dogBusy}
        onclick={() => sendDogAct({ action: 'dogTrick', trick: 'patrol' }, 'Trick: Patrol', 'trick_patrol')}
        class={trickBtnClass(activeDogAction === 'trick_patrol')}
      >
        Patrol
      </button>
      <button
        type="button"
        disabled={dogBusy}
        onclick={() => sendDogAct({ action: 'dogTrick', trick: 'lookAround' }, 'Trick: Look Around', 'trick_look')}
        class={trickBtnClass(activeDogAction === 'trick_look')}
      >
        Look Around
      </button>
      <button
        type="button"
        onclick={() => sendDogAct({ action: 'stop' }, 'Stop Motion', 'stop')}
        class={stopBtnClass(activeDogAction === 'stop')}
      >
        Stop
      </button>
      {#each BARKBOT_SOUNDS as s}
        <button
          type="button"
          onclick={() => sendDogAct({ action: 'playSound', soundName: s.file, volume: soundVolume }, `Sound: ${s.label} (${soundVolume}%)`, `sound_${s.file}`)}
          class={soundBtnClass(activeDogAction === `sound_${s.file}`)}
        >
          {s.label}
        </button>
      {/each}
        <button
          type="button"
          onclick={() => sendDogAct({ action: 'stopSound' }, 'Stop Sound', 'stop_sound')}
          class={soundBtnClass(activeDogAction === 'stop_sound')}
        >
          Stop Sound
        </button>
        <label class="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-xs text-slate-200">
          <span class="whitespace-nowrap text-slate-400">Vol</span>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={soundVolume}
            oninput={(e) => {
              soundVolume = Number(/** @type {HTMLInputElement} */ (e.currentTarget).value);
            }}
            onchange={(e) => applySoundVolume(Number(/** @type {HTMLInputElement} */ (e.currentTarget).value))}
            class="w-28 accent-violet-400 cursor-pointer"
          />
          <span class="w-9 text-right font-mono text-violet-300">{soundVolume}%</span>
        </label>
    </div>
  </section>

  <EyeController simEnabled={simEnabled} activity={telemetry?.activity} errorCode={telemetry?.errorCode} />
</main>



<style>
  .follow-status-badge {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    padding: 0.45rem 0.7rem;
    border-radius: 0.5rem;
    background: rgba(15, 23, 42, 0.75);
    border: 1px solid rgba(148, 163, 184, 0.25);
    font-size: 0.85rem;
    margin: 0.5rem 0;
  }
  .follow-status-badge .pill {
    padding: 0.15rem 0.5rem;
    border-radius: 999px;
    font-weight: 600;
  }
  .follow-status-badge .pill.on,
  .follow-status-badge .pill.detected {
    background: rgba(34, 197, 94, 0.2);
    color: #86efac;
  }
  .follow-status-badge .pill.off,
  .follow-status-badge .pill.none {
    background: rgba(148, 163, 184, 0.15);
    color: #cbd5e1;
  }
  .follow-status-badge .metric {
    font-family: monospace;
    color: #e2e8f0;
  }
</style>

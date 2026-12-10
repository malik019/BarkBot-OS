import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { WillowClient } from './willowClient.js';
import { createWsHub } from './wsHub.js';

const MOWER_IP = process.env.MOWER_IP || '10.42.0.191';
const PORT = Number(process.env.PORT || 3001);
const FAST_POLL_MS = Number(process.env.FAST_POLL_MS || 4000);
const SLOW_POLL_MS = Number(process.env.SLOW_POLL_MS || 120000);

const client = new WillowClient(MOWER_IP);
const app = Fastify({ logger: true });
await app.register(cors, { origin: true });

let state = {
  fast: {},
  slow: {},
  lastFastUpdate: null,
  lastSlowUpdate: null,
  lastError: null
};

function getSnapshot() {
  return {
    ...state.slow,
    ...state.fast,
    meta: {
      mowerIp: MOWER_IP,
      lastFastUpdate: state.lastFastUpdate,
      lastSlowUpdate: state.lastSlowUpdate,
      lastError: state.lastError
    }
  };
}

const hub = createWsHub(app.server, getSnapshot);

async function tickFast() {
  try {
    state.fast = await client.pollFast(state.fast);
    state.lastFastUpdate = new Date().toISOString();
    state.lastError = null;
  } catch (err) {
    state.lastError = err.message;
  }
  hub.broadcast('telemetry', getSnapshot());
}

async function tickSlow() {
  try {
    state.slow = await client.pollSlow(state.slow);
    state.lastSlowUpdate = new Date().toISOString();
  } catch (err) {
    state.lastError = err.message;
  }
  hub.broadcast('system', getSnapshot());
}

app.get('/health', async () => ({
  ok: true,
  mowerIp: MOWER_IP,
  lastFastUpdate: state.lastFastUpdate
}));

app.get('/api/state', async () => getSnapshot());

app.post('/api/commands/mow', async (req, reply) => {
  const maxMowingTime = Number(req.body?.maxMowingTime ?? 0);
  await client.startMowing(maxMowingTime);
  await tickFast();
  return reply.send({ ok: true, command: 'mow' });
});

app.post('/api/commands/dock', async (_req, reply) => {
  await client.startDocking();
  await tickFast();
  return reply.send({ ok: true, command: 'dock' });
});

app.post('/api/commands/stop', async (_req, reply) => {
  await client.stop();
  await tickFast();
  return reply.send({ ok: true, command: 'stop' });
});

await Promise.all([tickFast(), tickSlow()]);
const fastTimer = setInterval(tickFast, FAST_POLL_MS);
const slowTimer = setInterval(tickSlow, SLOW_POLL_MS);

app.addHook('onClose', async () => {
  clearInterval(fastTimer);
  clearInterval(slowTimer);
});

await app.listen({ port: PORT, host: '0.0.0.0' });

/* Run It in VS Code Terminals
* **Terminal 1 (Backend):** `cd ~/Pandora/iot/stage/willow-mobile-ui && node backend/src/server.js`[cite: 2, 3]
* **Terminal 2 (Frontend):** `cd ~/Pandora/iot/stage/willow-mobile-ui/frontend && npm run dev -- --host 0.0.0.0`

Let me know if `10.42.0.191:8080` connects cleanly or if any endpoint field names look different on your Willow unit.

*/
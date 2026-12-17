#!/usr/bin/env node

const RELAY_URL = process.env.RELAY_URL || 'http://127.0.0.1:3001';

async function postAct(payload) {
  const res = await fetch(`${RELAY_URL}/api/act`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(45000)
  });
  const text = await res.text();
  try {
    console.log(JSON.stringify({ httpStatus: res.status, ...JSON.parse(text) }, null, 2));
  } catch {
    console.log(JSON.stringify({ httpStatus: res.status, raw: text }, null, 2));
  }
  if (!res.ok) process.exitCode = 1;
}

const [cmd, arg1, arg2] = process.argv.slice(2);
if (!cmd || cmd === '--help' || cmd === '-h') {
  console.log('Usage: node backend/cli.js <greet|wiggle|bow|search|patrol|lookAround|happySpin|stop|volume|sound|stopSound> [arg1] [arg2]');
  process.exit(0);
}

const trickCommands = ['greet', 'wiggle', 'bow', 'search', 'patrol', 'lookAround'];
if (trickCommands.includes(cmd)) {
  await postAct({ action: 'dogTrick', trick: cmd, volume: Number(arg1 ?? 100) });
} else if (cmd === 'happySpin') {
  await postAct({ action: 'happySpin', speed: 0.25, rotation: 360, volume: Number(arg1 ?? 100) });
} else if (cmd === 'stop') {
  await postAct({ action: 'stop' });
} else if (cmd === 'volume') {
  await postAct({ action: 'setVolume', volume: Number(arg1 ?? 100) });
} else if (cmd === 'sound') {
  await postAct({ action: 'playSound', fileName: arg1 || 'chirp.wav', volume: Number(arg2 ?? 100) });
} else if (cmd === 'stopSound') {
  await postAct({ action: 'stopSound' });
} else {
  console.error(`Unknown command: ${cmd}`);
  process.exit(1);
}

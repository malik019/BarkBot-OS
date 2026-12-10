export function getRelayEndpoints() {
  const host = typeof window !== 'undefined' ? window.location.hostname : '127.0.0.1';
  return {
    host,
    apiBase: `http://${host}:3001`,
    wsUrl: `ws://${host}:3001/ws`
  };
}

export async function fetchSimStatus() {
  const { apiBase } = getRelayEndpoints();
  const res = await fetch(`${apiBase}/api/sim`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function setSimState(payload) {
  const { apiBase } = getRelayEndpoints();
  const res = await fetch(`${apiBase}/api/sim`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function connectRelayWebSocket({ onMessage, onStatus }) {
  const { wsUrl } = getRelayEndpoints();
  let ws = null;
  let retryTimer = null;
  let closedByUser = false;

  function open() {
    if (closedByUser) return;
    onStatus?.('connecting');
    ws = new WebSocket(wsUrl);

    ws.onopen = () => onStatus?.('live');

    ws.onmessage = (event) => {
      try {
        onMessage?.(JSON.parse(event.data));
      } catch {
        // Ignore non-JSON frames
      }
    };

    ws.onclose = () => {
      onStatus?.('offline');
      if (!closedByUser) retryTimer = setTimeout(open, 2000);
    };

    ws.onerror = () => onStatus?.('offline');
  }

  open();

  return () => {
    closedByUser = true;
    if (retryTimer) clearTimeout(retryTimer);
    if (ws && ws.readyState < WebSocket.CLOSING) ws.close();
  };
}

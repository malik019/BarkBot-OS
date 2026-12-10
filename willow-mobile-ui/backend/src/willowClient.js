const FAST_ENDPOINTS = {
  activities: '/api/activities/info',
  battery: '/api/system/batteryStatus',
  emergencyStop: '/api/system/emergencyStop',
  dockingInfo: '/api/system/dockingInfo',
  mowingInfo: '/api/system/mowingInfo',
  toolplanner: '/api/toolplanner/status',
  rainSensor: '/sensors/rain',
  slamOdometry: '/api/slam/odometry'
};

const SLOW_ENDPOINTS = {
  networkInfo: '/api/system/networkInfo',
  hardwareInfo: '/api/system/hardwareInfo',
  motorController: '/api/system/motorController/status',
  version: '/api/system/version',
  time: '/api/system/time',
  bootCount: '/api/system/bootcount',
  gps: '/api/statuslog/sensors/gps',
  powermanager: '/api/system/powermanager',
  diskInfo: '/api/maintenance/mapsFilesystem/diskInfo',
  zones: '/api/zones/list',
  zoneSettings: '/settings/zones',
  exploringInfo: '/api/system/exploringInfo',
  mowerInfo: '/api/system/mowerInfo',
  mapRecording: '/api/recording/maps/info',
  distanceCharger: '/api/slam/distanceToObject/toadicharger',
  distancePerson: '/api/slam/distanceToObject/person',
  cameraCalibrated: '/api/calibration/camera/lens/isCalibrated'
};

export class WillowClient {
  constructor(ipAddress, timeoutMs = 8000) {
    this.ipAddress = ipAddress;
    this.baseUrl = `http://${ipAddress}:8080`;
    this.timeoutMs = timeoutMs;
  }

  async getJson(path) {
    const res = await fetch(`${this.baseUrl}${path}`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(this.timeoutMs)
    });
    if (!res.ok) {
      throw new Error(`GET ${path} returned HTTP ${res.status}`);
    }
    return res.json();
  }

  async putCommand(path, query = '') {
    const res = await fetch(`${this.baseUrl}${path}${query}`, {
      method: 'PUT',
      headers: { accept: '*/*' },
      signal: AbortSignal.timeout(this.timeoutMs)
    });
    if (!res.ok) {
      throw new Error(`PUT ${path}${query} returned HTTP ${res.status}`);
    }
    const text = await res.text();
    try {
      return text ? JSON.parse(text) : { ok: true };
    } catch {
      return { ok: true, raw: text };
    }
  }

  async pollGroup(endpoints, previous = {}) {
    const entries = await Promise.all(
      Object.entries(endpoints).map(async ([key, path]) => {
        try {
          const value = await this.getJson(path);
          return [key, value];
        } catch {
          return [key, previous[key] ?? null];
        }
      })
    );
    return Object.fromEntries(entries);
  }

  pollFast(previous = {}) {
    return this.pollGroup(FAST_ENDPOINTS, previous);
  }

  pollSlow(previous = {}) {
    return this.pollGroup(SLOW_ENDPOINTS, previous);
  }

  startMowing(maxMowingTime = 0) {
    return this.putCommand('/api/navigation/startmowing', `?maxMowingTime=${maxMowingTime}`);
  }

  startDocking() {
    return this.putCommand('/api/navigation/startdocking');
  }

  stop() {
    return this.putCommand('/api/navigation/stop');
  }
}

import { WebSocketServer } from 'ws';

export function createWsHub(server, getSnapshot) {
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    if (pathname !== '/ws') {
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      ws.send(JSON.stringify({ type: 'snapshot', data: getSnapshot() }));
      wss.emit('connection', ws, req);
    });
  });

  function broadcast(type, data) {
    const payload = JSON.stringify({ type, data });
    for (const client of wss.clients) {
      if (client.readyState === 1) {
        client.send(payload);
      }
    }
  }

  return { wss, broadcast };
}
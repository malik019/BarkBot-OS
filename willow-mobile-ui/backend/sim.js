export function createSimulator(onTick) {
  let enabled = false;
  let timer = null;

  let state = {
    simulated: true,
    online: true,
    activity: 'MOWING',        // 'PAUSED' | 'MOWING' | 'RETURNING' | 'DOCKED' | 'RAIN_DELAY' | 'ERROR'
    battery: 84,               // 0..100
    dockState: 'UNDOCKED',     // 'DOCKED' | 'UNDOCKED' | 'CHARGING'
    rainSensor: 'DRY',         // 'DRY' | 'WET'
    zone: 'Front Lawn',        // 'Front Lawn' | 'Backyard' | 'Side Strip'
    bladeRpm: 2850,            // RPM
    groundSpeed: 0.42,         // m/s
    heading: 120,              // degrees
    errorCode: 'NONE',         // 'NONE' | 'STUCK' | 'LIFTED' | 'NO_LOOP_SIGNAL'
    mowerIp: '10.42.0.191',
    updatedAt: new Date().toISOString()
  };

  function syncKinematics() {
    if (state.activity === 'MOWING') {
      state.bladeRpm = 2820 + Math.floor(Math.random() * 60);
      state.groundSpeed = Number((0.38 + Math.random() * 0.08).toFixed(2));
      state.heading = (state.heading + 15) % 360;
    } else if (state.activity === 'RETURNING') {
      state.bladeRpm = 0;
      state.groundSpeed = 0.5;
      state.heading = (state.heading + 5) % 360;
    } else {
      state.bladeRpm = 0;
      state.groundSpeed = 0;
    }
  }

  function step() {
    if (state.errorCode !== 'NONE') {
      state.activity = 'ERROR';
      syncKinematics();
      state.updatedAt = new Date().toISOString();
      return { ...state };
    }

    if (state.rainSensor === 'WET' && state.activity === 'MOWING') {
      state.activity = 'RETURNING';
    }

    if (state.activity === 'MOWING') {
      state.battery = Math.max(15, state.battery - 1);
      if (state.battery <= 20) {
        state.activity = 'RETURNING';
        state.dockState = 'UNDOCKED';
      }
    } else if (state.activity === 'RETURNING') {
      state.activity = state.rainSensor === 'WET' ? 'RAIN_DELAY' : 'DOCKED';
      state.dockState = state.battery < 100 ? 'CHARGING' : 'DOCKED';
    } else if (state.dockState === 'CHARGING') {
      state.battery = Math.min(100, state.battery + 3);
      if (state.battery >= 100) {
        state.dockState = 'DOCKED';
        state.activity = state.rainSensor === 'WET' ? 'RAIN_DELAY' : 'PAUSED';
      }
    } else if (state.rainSensor === 'DRY' && state.activity === 'RAIN_DELAY') {
      state.activity = 'PAUSED';
    }

    syncKinematics();
    state.updatedAt = new Date().toISOString();
    return { ...state };
  }

  function start(intervalMs = 1500) {
    if (timer) return;
    enabled = true;
    syncKinematics();
    state.updatedAt = new Date().toISOString();
    onTick({ ...state });
    timer = setInterval(() => {
      onTick(step());
    }, intervalMs);
  }

  function stop() {
    enabled = false;
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  function update({
    enabled: nextEnabled,
    activity,
    rainSensor,
    battery,
    dockState,
    zone,
    errorCode
  } = {}) {
    if (typeof nextEnabled === 'boolean') {
      if (nextEnabled) start();
      else stop();
    }
    if (rainSensor) state.rainSensor = rainSensor;
    if (typeof battery === 'number') state.battery = Math.max(0, Math.min(100, battery));
    if (dockState) state.dockState = dockState;
    if (zone) state.zone = zone;

    if (errorCode) {
      state.errorCode = errorCode;
      if (errorCode !== 'NONE') {
        state.activity = 'ERROR';
      } else if (state.activity === 'ERROR') {
        state.activity = 'PAUSED';
      }
    }

    if (activity && state.errorCode === 'NONE') {
      if (activity === 'MOWING' && state.rainSensor === 'WET') {
        state.activity = 'RAIN_DELAY';
      } else {
        state.activity = activity;
      }
    } else if (state.errorCode === 'NONE' && state.rainSensor === 'DRY' && state.activity === 'RAIN_DELAY') {
      state.activity = 'PAUSED';
    }

    syncKinematics();
    state.updatedAt = new Date().toISOString();

    if (enabled) {
      onTick({ ...state });
    }

    return {
      ok: true,
      simEnabled: enabled,
      telemetry: enabled ? { ...state } : null
    };
  }

  function status() {
    return {
      simEnabled: enabled,
      telemetry: enabled ? { ...state } : null
    };
  }

  return {
    start,
    stop,
    update,
    status,
    get isEnabled() {
      return enabled;
    }
  };
}

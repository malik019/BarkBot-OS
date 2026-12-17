async function fetchJson(url, timeoutMs = 4000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function normalizePower(powerData) {
  if (!powerData || typeof powerData !== 'object') return null;
  const batVoltage =
    typeof powerData.chg_bat_voltage === 'number'
      ? Number(powerData.chg_bat_voltage.toFixed(3))
      : null;
  const batCurrent =
    typeof powerData.chg_bat_current === 'number'
      ? Number(powerData.chg_bat_current.toFixed(3))
      : null;

  return {
    batVoltage,
    batCurrent,
    watts:
      batVoltage !== null && batCurrent !== null
        ? Number((batVoltage * batCurrent).toFixed(2))
        : null,
    chgBatVoltage: batVoltage,
    mowerVoltage: Number((powerData.mower_voltage ?? batVoltage ?? 0).toFixed(3)),
    motorCtrlVoltage: Number((powerData.motor_ctrl_voltage ?? batVoltage ?? 0).toFixed(3)),
    chgOutVoltage: Number((powerData.chg_out_voltage ?? batVoltage ?? 0).toFixed(3)),
    chgBatCurrent: batCurrent ?? 0,
    leftWheelCurrent: Number((powerData.left_wheel_current ?? 0).toFixed(3)),
    rightWheelCurrent: Number((powerData.right_wheel_current ?? 0).toFixed(3)),
    mowerCurrent: Number((powerData.mower_current ?? 0).toFixed(3))
  };
}

let lastReachable = null;
let consecutiveFailures = 0;

export async function pollWillow(mowerIp = '10.42.0.191') {
  const mowerPort = process.env.MOWER_PORT || '8080';
  const target = mowerIp.includes(':') ? mowerIp : `${mowerIp}:${mowerPort}`;
  const base = `http://${target}`;

  const batteryData = await fetchJson(`${base}/api/system/batteryStatus`, 3500);
  const powerData = await fetchJson(`${base}/statuslog/sensors/power`, 3500);

  if (batteryData === null && powerData === null) {
    consecutiveFailures += 1;
    if (consecutiveFailures >= 3 && lastReachable !== false) {
      console.warn(`[willowClient] all endpoints unreachable (${target})`);
      lastReachable = false;
    }
    return null;
  }

  consecutiveFailures = 0;
  if (lastReachable !== true) {
    console.info(`[willowClient] connected to mower at ${target}`);
    lastReachable = true;
  }

  const [
    estopData,
    dockingData,
    activityData,
    mowingData,
    rainData,
    odomData
  ] = await Promise.all([
    fetchJson(`${base}/api/system/emergencyStop`, 3000),
    fetchJson(`${base}/api/system/dockingInfo`, 3000),
    fetchJson(`${base}/api/activities/info`, 3000),
    fetchJson(`${base}/api/system/mowingInfo`, 3000),
    fetchJson(`${base}/sensors/rain`, 3000),
    fetchJson(`${base}/api/slam/odometry`, 3000)
  ]);

  const batteryPct =
    typeof batteryData?.percentage === 'number'
      ? batteryData.percentage
      : typeof batteryData?.batteryPercentage === 'number'
        ? batteryData.batteryPercentage
        : null;

  const isCharging = Boolean(
    dockingData?.charging ??
      dockingData?.isCharging ??
      batteryData?.charging ??
      ((powerData?.chg_in_voltage ?? 0) > 5)
  );
  const dockState = isCharging ? 'CHARGING' : 'UNDOCKED';

  const estopActive = Boolean(
    estopData?.active ?? estopData?.emergencyStop ?? estopData?.estop ?? false
  );

  const rawActivity = String(
    activityData?.currentActivity ??
      activityData?.activity ??
      activityData?.state ??
      ''
  ).toUpperCase();

  const activity = estopActive
    ? 'ERROR'
    : rawActivity.includes('MOW')
      ? 'MOWING'
      : isCharging
        ? 'CHARGING'
        : rawActivity || 'PAUSED';

  const bladeRpm =
    typeof mowingData?.bladeRpm === 'number'
      ? mowingData.bladeRpm
      : typeof mowingData?.rpm === 'number'
        ? mowingData.rpm
        : 0;

  const groundSpeed =
    typeof odomData?.speed === 'number'
      ? Number(odomData.speed.toFixed(2))
      : typeof odomData?.linearVelocity === 'number'
        ? Number(odomData.linearVelocity.toFixed(2))
        : 0;

  const yawRad = odomData?.pose?.yaw ?? odomData?.yaw;
  const heading =
    typeof yawRad === 'number'
      ? Math.round(((yawRad * 180) / Math.PI + 360) % 360)
      : typeof odomData?.heading === 'number'
        ? Math.round(odomData.heading)
        : null;

  const isWet = Boolean(rainData?.wet ?? rainData?.raining ?? rainData?.detected ?? false);
  const rainSensor = isWet ? 'WET' : 'DRY';

  const errorCode = estopActive
    ? `E-STOP (${estopData?.reason ?? estopData?.type ?? 'ACTIVE'})`
    : null;

  return {
    activity,
    battery: batteryPct,
    dockState,
    zone: mowingData?.zoneName ?? mowingData?.zone ?? 'Live Mower',
    bladeRpm,
    groundSpeed,
    heading,
    rainSensor,
    errorCode,
    power: normalizePower(powerData),
    mowerIp,
    simulated: false,
    online: true,
    stale: false,
    updatedAt: new Date().toISOString()
  };
}

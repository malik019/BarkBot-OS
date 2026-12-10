export function resolveActivity(state = {}) {
  const eStop = state.emergencyStop?.description;
  if (eStop && eStop !== 'none') {
    return { label: `ERROR: ${eStop}`, tone: 'error' };
  }

  const tools = state.toolplanner?.tools || [];
  const activeTool = tools.find((t) => t?.active)?.name;
  if (activeTool === 'mowing' || activeTool === 'MowingPlannerTool') {
    return { label: 'MOWING', tone: 'mowing' };
  }
  if (activeTool === 'docking') {
    return { label: 'RETURNING', tone: 'docking' };
  }

  const activities = state.activities || {};
  const userAct = activities.userActivity || '';
  const schedAct = activities.scheduledActivity || '';
  if (userAct === 'MowActivity' || schedAct === 'MowingPlannerActivity' || schedAct === 'MowActivity') {
    return { label: 'MOWING', tone: 'mowing' };
  }
  if (userAct === 'DockingActivity' || schedAct === 'DockingActivity') {
    return { label: 'RETURNING', tone: 'docking' };
  }

  const dockState = (state.dockingInfo?.dockingState || '').toLowerCase();
  const charge = (state.dockingInfo?.chargeStatus || '').toLowerCase();
  const dockedKeywords = ['charging', 'docked', 'inchargingstation', 'idle_docked'];
  if (
    dockedKeywords.some((k) => dockState.includes(k)) ||
    ['charging', 'full'].some((k) => charge.includes(k))
  ) {
    return { label: 'DOCKED', tone: 'docked' };
  }

  const dockingTool = tools.find((t) => t?.name === 'docking');
  const blockedBy = dockingTool?.manual?.blockedBy || [];
  if (blockedBy.some((b) => b?.name === 'inChargingStation')) {
    return { label: 'DOCKED', tone: 'docked' };
  }

  return { label: 'PAUSED', tone: 'paused' };
}

<script>
  let { power = null, updatedAt = '' } = $props();

  let mode = $state('current'); // 'current' | 'voltage'

  const VOLTAGE_BARS = [
    { key: 'chgBatVoltage', fallback: 'batVoltage', label: 'chg_bat_voltage', unit: 'V', color: '#3b82f6', max: 18 },
    { key: 'mowerVoltage', label: 'mower_voltage', unit: 'V', color: '#22c55e', max: 18 },
    { key: 'motorCtrlVoltage', label: 'motor_ctrl_voltage', unit: 'V', color: '#ec4899', max: 18 },
    { key: 'chgOutVoltage', label: 'chg_out_voltage', unit: 'V', color: '#67e8f9', max: 18 }
  ];

  const CURRENT_BARS = [
    { key: 'chgBatCurrent', fallback: 'batCurrent', label: 'chg_bat_current', unit: 'A', color: '#ef4444', max: 3 },
    { key: 'leftWheelCurrent', label: 'left_wheel_current', unit: 'A', color: '#a3e635', max: 3 },
    { key: 'rightWheelCurrent', label: 'right_wheel_current', unit: 'A', color: '#f59e0b', max: 3 },
    { key: 'mowerCurrent', label: 'mower_current', unit: 'A', color: '#c084fc', max: 3 }
  ];

  function formatStamp(iso) {
    if (!iso) return '--:--:--';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleTimeString();
  }

  let rows = $derived.by(() => {
    const defs = mode === 'voltage' ? VOLTAGE_BARS : CURRENT_BARS;
    const raw = defs.map((d) => {
      const val = power?.[d.key] ?? (d.fallback ? power?.[d.fallback] : null);
      const num = typeof val === 'number' && Number.isFinite(val) ? val : null;
      return { ...d, value: num };
    });

    const absVals = raw.map((r) => (r.value !== null ? Math.abs(r.value) : 0));
    const peak = Math.max(...absVals, mode === 'voltage' ? 16 : 0.25);
    const scaleMax = Number((peak * 1.15).toFixed(2));

    return raw.map((r) => ({
      ...r,
      scaleMax,
      pct: r.value !== null ? Math.min(100, (Math.abs(r.value) / scaleMax) * 100) : 0
    }));
  });
</script>

<section class="bar-card">
  <div class="bar-header">
    <div>
      <div class="bar-eyebrow">
        INSTANTANEOUS RAILS · BAR COMPARISON
        {#if updatedAt}
          <span class="stamp-badge">{formatStamp(updatedAt)}</span>
        {/if}
      </div>
      <div class="bar-sub">
        {#if power}
          Net Draw: <strong>{power.watts !== null && power.watts !== undefined ? `${power.watts.toFixed(1)} W` : '--'}</strong> ·
          Scale Max: <strong>{rows[0]?.scaleMax ?? '--'} {mode === 'voltage' ? 'V' : 'A'}</strong>
        {:else}
          Waiting for power telemetry...
        {/if}
      </div>
    </div>

    <div class="mode-toggle" role="group" aria-label="Bar chart metric mode">
      <button
        type="button"
        class="mode-btn"
        class:active={mode === 'current'}
        onclick={() => (mode = 'current')}
      >
        Currents (A)
      </button>
      <button
        type="button"
        class="mode-btn"
        class:active={mode === 'voltage'}
        onclick={() => (mode = 'voltage')}
      >
        Voltages (V)
      </button>
    </div>
  </div>

  <div class="bars-list">
    {#each rows as row}
      <div class="bar-row">
        <div class="bar-meta">
          <span class="bar-label">
            <span class="dot" style="background: {row.color};"></span>
            {row.label}
          </span>
          <span class="bar-val">
            {row.value !== null ? `${row.value.toFixed(3)} ${row.unit}` : `-- ${row.unit}`}
          </span>
        </div>
        <div class="bar-track">
          <div
            class="bar-fill"
            style="width: {row.pct.toFixed(1)}%; background: {row.color};"
          ></div>
        </div>
      </div>
    {/each}
  </div>
</section>

<style>
  .bar-card {
    margin-top: 1rem;
    background: #0f172a;
    border: 1px solid rgba(148, 163, 184, 0.2);
    border-radius: 12px;
    padding: 1rem;
  }

  .bar-header {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-start;
    gap: 0.75rem;
    margin-bottom: 0.9rem;
  }

  .bar-eyebrow {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.72rem;
    letter-spacing: 0.08em;
    color: #94a3b8;
    font-weight: 600;
  }

  .stamp-badge {
    background: rgba(30, 41, 59, 0.9);
    border: 1px solid rgba(148, 163, 184, 0.25);
    color: #cbd5e1;
    border-radius: 999px;
    padding: 0.1rem 0.5rem;
    font-size: 0.68rem;
    letter-spacing: 0.04em;
    font-variant-numeric: tabular-nums;
  }

  .bar-sub {
    margin-top: 0.25rem;
    font-size: 0.9rem;
    color: #e2e8f0;
  }

  .mode-toggle {
    display: inline-flex;
    background: #1e293b;
    border: 1px solid rgba(148, 163, 184, 0.25);
    border-radius: 8px;
    padding: 2px;
  }

  .mode-btn {
    background: transparent;
    color: #94a3b8;
    border: none;
    border-radius: 6px;
    padding: 0.3rem 0.65rem;
    font-size: 0.78rem;
    cursor: pointer;
  }

  .mode-btn.active {
    background: #334155;
    color: #f8fafc;
    font-weight: 600;
  }

  .bars-list {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
  }

  .bar-row {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .bar-meta {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.8rem;
  }

  .bar-label {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    color: #cbd5e1;
  }

  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }

  .bar-val {
    color: #f8fafc;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .bar-track {
    width: 100%;
    height: 10px;
    background: rgba(30, 41, 59, 0.9);
    border: 1px solid rgba(148, 163, 184, 0.14);
    border-radius: 999px;
    overflow: hidden;
  }

  .bar-fill {
    height: 100%;
    border-radius: 999px;
    transition: width 180ms ease-out;
  }
</style>

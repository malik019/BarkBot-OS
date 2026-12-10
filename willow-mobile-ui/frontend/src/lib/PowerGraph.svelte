<script>
  let { power = null, updatedAt = '' } = $props();

  const MAX_POINTS = 120;

  const SERIES = [
    { key: 'chgBatVoltage', label: 'chg_bat_voltage (V)', color: '#3b82f6', defaultOn: true },
    { key: 'mowerVoltage', label: 'mower_voltage (V)', color: '#22c55e', defaultOn: true },
    { key: 'motorCtrlVoltage', label: 'motor_ctrl_voltage (V)', color: '#ec4899', defaultOn: false },
    { key: 'chgOutVoltage', label: 'chg_out_voltage (V)', color: '#67e8f9', defaultOn: false },
    { key: 'chgBatCurrent', label: 'chg_bat_current (A)', color: '#ef4444', defaultOn: true },
    { key: 'leftWheelCurrent', label: 'left_wheel_current (A)', color: '#a3e635', defaultOn: true },
    { key: 'rightWheelCurrent', label: 'right_wheel_current (A)', color: '#f59e0b', defaultOn: true },
    { key: 'mowerCurrent', label: 'mower_current (A)', color: '#c084fc', defaultOn: false }
  ];

  let history = $state([]);
  let lastStamp = $state('');
  let enabled = $state(Object.fromEntries(SERIES.map((s) => [s.key, s.defaultOn])));
  let hoverIdx = $state(null);
  let svgEl = $state(null);

  $effect(() => {
    if (power && updatedAt && updatedAt !== lastStamp) {
      lastStamp = updatedAt;
      const sample = {
        ts: updatedAt,
        chgBatVoltage: power.chgBatVoltage ?? power.batVoltage ?? null,
        mowerVoltage: power.mowerVoltage ?? null,
        motorCtrlVoltage: power.motorCtrlVoltage ?? null,
        chgOutVoltage: power.chgOutVoltage ?? null,
        chgBatCurrent: power.chgBatCurrent ?? power.batCurrent ?? null,
        leftWheelCurrent: power.leftWheelCurrent ?? null,
        rightWheelCurrent: power.rightWheelCurrent ?? null,
        mowerCurrent: power.mowerCurrent ?? null
      };
      history = [...history.slice(-(MAX_POINTS - 1)), sample];
    }
  });

  function clearHistory() {
    history = [];
    lastStamp = '';
    hoverIdx = null;
  }

  function toggleSeries(key) {
    enabled = { ...enabled, [key]: !enabled[key] };
  }

  function formatStamp(iso) {
    if (!iso) return '--:--:--';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleTimeString();
  }

  const W = 760;
  const H = 260;
  const PAD = { top: 14, right: 16, bottom: 28, left: 48 };
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  let activeSeries = $derived(SERIES.filter((s) => enabled[s.key]));

  let yBounds = $derived.by(() => {
    const vals = [];
    for (const pt of history) {
      for (const s of activeSeries) {
        const v = pt[s.key];
        if (typeof v === 'number' && Number.isFinite(v)) vals.push(v);
      }
    }
    if (vals.length === 0) return { min: -2, max: 16 };
    let min = Math.min(...vals);
    let max = Math.max(...vals);
    if (min === max) {
      min -= 1;
      max += 1;
    }
    const pad = (max - min) * 0.1;
    return {
      min: Number((min - pad).toFixed(2)),
      max: Number((max + pad).toFixed(2))
    };
  });

  function xPos(idx) {
    if (MAX_POINTS <= 1) return PAD.left;
    return PAD.left + (idx / (MAX_POINTS - 1)) * plotW;
  }

  function yPos(val) {
    const span = yBounds.max - yBounds.min || 1;
    const ratio = (val - yBounds.min) / span;
    return PAD.top + (1 - ratio) * plotH;
  }

  function buildPath(key) {
    const parts = [];
    history.forEach((pt, idx) => {
      const v = pt[key];
      if (typeof v !== 'number' || !Number.isFinite(v)) return;
      const x = xPos(idx).toFixed(1);
      const y = yPos(v).toFixed(1);
      parts.push(`${parts.length === 0 ? 'M' : 'L'} ${x} ${y}`);
    });
    return parts.join(' ');
  }

  function handlePointerMove(e) {
    if (!svgEl || history.length === 0) return;
    const rect = svgEl.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const clamped = Math.max(PAD.left, Math.min(PAD.left + plotW, relX));
    const rawIdx = Math.round(((clamped - PAD.left) / plotW) * (MAX_POINTS - 1));
    hoverIdx = Math.max(0, Math.min(history.length - 1, rawIdx));
  }

  function handlePointerLeave() {
    hoverIdx = null;
  }

  let yTicks = $derived(
    [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const val = yBounds.min + t * (yBounds.max - yBounds.min);
      return {
        val: Number(val.toFixed((yBounds.max - yBounds.min) < 2 ? 2 : 1)),
        y: yPos(val)
      };
    })
  );

  let inspectedIdx = $derived(
    hoverIdx !== null && hoverIdx < history.length ? hoverIdx : history.length - 1
  );
  let inspectedSample = $derived(inspectedIdx >= 0 ? history[inspectedIdx] : null);
  let latestSample = $derived(history.length > 0 ? history[history.length - 1] : null);
</script>

<section class="graph-card">
  <div class="graph-header">
    <div>
      <div class="graph-eyebrow">
        MONITORING · /STATUSLOG/SENSORS/POWER
        {#if inspectedSample}
          <span class="stamp-badge">
            {hoverIdx !== null ? 'SAMPLE' : 'LATEST'} · {formatStamp(inspectedSample.ts)}
          </span>
        {/if}
      </div>
      <div class="graph-sub">
        {#if power}
          Pack: <strong>{(power.chgBatVoltage ?? power.batVoltage)?.toFixed(2) ?? '--'} V</strong> ·
          Current: <strong>{(power.chgBatCurrent ?? power.batCurrent)?.toFixed(2) ?? '--'} A</strong> ·
          Power: <strong>{power.watts?.toFixed(1) ?? '--'} W</strong>
        {:else}
          Waiting for power telemetry...
        {/if}
      </div>
    </div>
    <button type="button" class="clear-btn" onclick={clearHistory}>Clear</button>
  </div>

  <div class="legend-row">
    {#each SERIES as s}
      <button
        type="button"
        class="legend-pill"
        class:active={enabled[s.key]}
        style="--dot: {s.color};"
        onclick={() => toggleSeries(s.key)}
      >
        <span class="dot"></span>
        <span>{s.label}</span>
        {#if inspectedSample && typeof inspectedSample[s.key] === 'number'}
          <span class="val">{inspectedSample[s.key].toFixed(2)}</span>
        {/if}
      </button>
    {/each}
  </div>

  <div class="svg-wrap">
    <svg
      bind:this={svgEl}
      viewBox="0 0 {W} {H}"
      class="chart-svg"
      role="img"
      aria-label="Power sensors time series"
      onpointermove={handlePointerMove}
      onpointerleave={handlePointerLeave}
    >
      {#each yTicks as tick}
        <line
          x1={PAD.left}
          y1={tick.y}
          x2={W - PAD.right}
          y2={tick.y}
          stroke="rgba(148, 163, 184, 0.14)"
          stroke-dasharray="3 3"
        />
        <text
          x={PAD.left - 8}
          y={tick.y + 4}
          text-anchor="end"
          class="axis-text"
        >
          {tick.val}
        </text>
      {/each}

      <line
        x1={PAD.left}
        y1={PAD.top}
        x2={PAD.left}
        y2={H - PAD.bottom}
        stroke="rgba(148, 163, 184, 0.35)"
      />
      <line
        x1={PAD.left}
        y1={H - PAD.bottom}
        x2={W - PAD.right}
        y2={H - PAD.bottom}
        stroke="rgba(148, 163, 184, 0.35)"
      />

      {#each activeSeries as s}
        <path
          d={buildPath(s.key)}
          fill="none"
          stroke={s.color}
          stroke-width="2"
          stroke-linejoin="round"
          stroke-linecap="round"
        />
      {/each}

      {#if hoverIdx !== null && inspectedSample}
        {@const hx = xPos(hoverIdx)}
        <line
          x1={hx}
          y1={PAD.top}
          x2={hx}
          y2={H - PAD.bottom}
          stroke="rgba(248, 250, 252, 0.45)"
          stroke-width="1"
          stroke-dasharray="4 3"
        />
        {#each activeSeries as s}
          {@const val = inspectedSample[s.key]}
          {#if typeof val === 'number' && Number.isFinite(val)}
            <circle
              cx={hx}
              cy={yPos(val)}
              r="3.5"
              fill={s.color}
              stroke="#0f172a"
              stroke-width="1.5"
            />
          {/if}
        {/each}
      {/if}

      <text x={PAD.left} y={H - 8} class="axis-text">
        {history.length > 0 ? formatStamp(history[0].ts) : `-${history.length} samples`}
      </text>
      <text x={W - PAD.right} y={H - 8} text-anchor="end" class="axis-text">
        {latestSample ? formatStamp(latestSample.ts) : 'Now'}
      </text>
    </svg>
  </div>
</section>

<style>
  .graph-card {
    margin-top: 1rem;
    background: #0f172a;
    border: 1px solid rgba(148, 163, 184, 0.2);
    border-radius: 12px;
    padding: 1rem;
  }

  .graph-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 1rem;
    margin-bottom: 0.75rem;
  }

  .graph-eyebrow {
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

  .graph-sub {
    margin-top: 0.25rem;
    font-size: 0.9rem;
    color: #e2e8f0;
  }

  .clear-btn {
    background: #1e293b;
    color: #f8fafc;
    border: 1px solid rgba(148, 163, 184, 0.3);
    border-radius: 6px;
    padding: 0.35rem 0.75rem;
    font-size: 0.8rem;
    cursor: pointer;
  }

  .clear-btn:hover {
    background: #334155;
  }

  .legend-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
    margin-bottom: 0.75rem;
  }

  .legend-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.25rem 0.55rem;
    border-radius: 999px;
    font-size: 0.75rem;
    background: rgba(30, 41, 59, 0.55);
    color: #94a3b8;
    border: 1px solid rgba(148, 163, 184, 0.15);
    cursor: pointer;
  }

  .legend-pill.active {
    color: #f8fafc;
    border-color: rgba(148, 163, 184, 0.45);
    background: rgba(30, 41, 59, 0.95);
  }

  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--dot);
  }

  .val {
    opacity: 0.9;
    font-variant-numeric: tabular-nums;
  }

  .svg-wrap {
    width: 100%;
    overflow: hidden;
  }

  .chart-svg {
    width: 100%;
    height: auto;
    display: block;
    touch-action: none;
    cursor: crosshair;
  }

  .axis-text {
    fill: #94a3b8;
    font-size: 10px;
    font-variant-numeric: tabular-nums;
  }
</style>

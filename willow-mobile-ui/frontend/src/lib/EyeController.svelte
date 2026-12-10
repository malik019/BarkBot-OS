<script>
  let { simEnabled = false, activity = 'PAUSED', errorCode = null } = $props();

  const EMOTIONS = [
    { id: 'Docked', label: 'Docked', style: 'sleepy' },
    { id: 'Docking', label: 'Docking', style: 'focused' },
    { id: 'RemoteControl', label: 'Remote Control', style: 'curious' },
    { id: 'FollowPersons', label: 'Follow Persons', style: 'happy' },
    { id: 'WaitForPersons', label: 'Wait For Persons', style: 'curious' },
    { id: 'NoPersonFound', label: 'No Person Found', style: 'sleepy' },
    { id: 'SupervisedMappingFailed', label: 'Mapping Failed', style: 'alert' },
    { id: 'QrScanning', label: 'QR Scanning', style: 'focused' },
    { id: 'QrScanned', label: 'QR Scanned', style: 'happy' },
    { id: 'WifiConnected', label: 'Wi-Fi Connected', style: 'happy' },
    { id: 'WifiFailed', label: 'Wi-Fi Failed', style: 'alert' },
    { id: 'BackendConnected', label: 'Backend Connected', style: 'happy' },
    { id: 'UserLinked', label: 'User Linked', style: 'happy' },
    { id: 'BatteryFull', label: 'Battery Full', style: 'happy' },
    { id: 'BatteryHigh', label: 'Battery High', style: 'neutral' },
    { id: 'BatteryMedium', label: 'Battery Medium', style: 'neutral' },
    { id: 'BatteryLow', label: 'Battery Low', style: 'sleepy' },
    { id: 'BatteryEmpty', label: 'Battery Empty', style: 'alert' },
    { id: 'EmergencyStop', label: 'Emergency Stop', style: 'alert' },
    { id: 'HardEmergencyStop', label: 'Hard E-Stop', style: 'alert' }
  ];

  const QUICK_PICKS = ['Docked', 'FollowPersons', 'BatteryFull', 'EmergencyStop'];

  let selectedEmotion = $state('Docked');
  let statusMsg = $state('');
  let busy = $state(false);

  let currentMeta = $derived(
    EMOTIONS.find((e) => e.id === selectedEmotion) ?? {
      id: selectedEmotion,
      label: selectedEmotion,
      style: 'neutral'
    }
  );

  let visualStyle = $derived(errorCode ? 'alert' : currentMeta.style);

  async function triggerEmotion(emotionName = selectedEmotion) {
    selectedEmotion = emotionName;
    busy = true;
    statusMsg = '';
      try {
        const host = typeof window !== 'undefined' && window.location?.hostname ? window.location.hostname : '127.0.0.1';
        const res = await fetch(`http://${host}:3001/api/act`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'showEmotion', emotionName })
        });
        const data = await res.json();
        if (data.simulated) {
          statusMsg = `Sim: ${emotionName}`;
        } else if (res.ok && data.ok) {
          statusMsg = `Sent: ${emotionName} (HTTP ${data.status ?? res.status})`;
        } else if ((data.status === 500 || res.status === 500) && !data.body) {
          statusMsg = `Triggered: ${emotionName} (FW 500)`;
        } else {
          statusMsg = data.error || `HTTP ${data.status || res.status}`;
        }
      } catch {
      statusMsg = 'Relay unreachable';
    } finally {
      busy = false;
    }
  }
</script>

<section class="eye-card">
  <div class="eye-header">
    <div>
      <div class="eye-eyebrow">EXPRESSION · /API/MAINTENANCE/SHOWEMOTION</div>
      <div class="eye-sub">
        Selected: <strong>{selectedEmotion}</strong>
        {#if statusMsg}
          <span class="status-pill">{statusMsg}</span>
        {/if}
      </div>
    </div>
    <span class="mode-tag">{simEnabled ? 'SIM VISOR' : 'LIVE MOWER'}</span>
  </div>

  <div class="picker-bar">
    <select
      class="emotion-select"
      aria-label="Choose eye expression"
      bind:value={selectedEmotion}
      disabled={busy}
     onchange={() => triggerEmotion(selectedEmotion)}>
      {#each EMOTIONS as item}
        <option value={item.id}>{item.label} ({item.id})</option>
      {/each}
    </select>

    <button
      type="button"
      class="send-btn"
      disabled={busy}
      onclick={() => triggerEmotion(selectedEmotion)}
    >
      {busy ? 'Sending...' : 'Show Emotion'}
    </button>
  </div>

  <div class="quick-row">
    <span class="quick-label">Quick:</span>
    {#each QUICK_PICKS as id}
      <button
        type="button"
        class="quick-chip"
        class:active={selectedEmotion === id}
        disabled={busy}
        onclick={() => triggerEmotion(id)}
      >
        {id}
      </button>
    {/each}
  </div>

  <div class="visor-strip">
    <div class="visor-glass" data-style={visualStyle}>
      <div class="eye left"><div class="pupil"></div></div>
      <div class="eye right"><div class="pupil"></div></div>
    </div>
  </div>
</section>

<style>
  .eye-card {
    margin-top: 1rem;
    background: #0f172a;
    border: 1px solid rgba(148, 163, 184, 0.2);
    border-radius: 12px;
    padding: 1rem;
  }

  .eye-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 1rem;
    margin-bottom: 0.85rem;
  }

  .eye-eyebrow {
    font-size: 0.72rem;
    letter-spacing: 0.08em;
    color: #94a3b8;
    font-weight: 600;
  }

  .eye-sub {
    margin-top: 0.25rem;
    font-size: 0.9rem;
    color: #e2e8f0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }

  .status-pill {
    font-size: 0.72rem;
    padding: 0.12rem 0.5rem;
    border-radius: 999px;
    background: rgba(30, 41, 59, 0.9);
    border: 1px solid rgba(148, 163, 184, 0.25);
    color: #93c5fd;
    font-variant-numeric: tabular-nums;
  }

  .mode-tag {
    font-size: 0.7rem;
    padding: 0.2rem 0.55rem;
    border-radius: 999px;
    background: rgba(30, 41, 59, 0.8);
    border: 1px solid rgba(148, 163, 184, 0.25);
    color: #cbd5e1;
  }

  .picker-bar {
    display: flex;
    gap: 0.5rem;
    margin-bottom: 0.65rem;
  }

  .emotion-select {
    flex: 1;
    min-width: 0;
    background: #1e293b;
    color: #f8fafc;
    border: 1px solid rgba(148, 163, 184, 0.3);
    border-radius: 8px;
    padding: 0.45rem 0.65rem;
    font-size: 0.85rem;
  }

  .send-btn {
    background: #0284c7;
    color: #ffffff;
    border: none;
    border-radius: 8px;
    padding: 0.45rem 0.9rem;
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }

  .send-btn:hover:not(:disabled) {
    background: #0369a1;
  }

  .send-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .quick-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.35rem;
    margin-bottom: 0.85rem;
  }

  .quick-label {
    font-size: 0.75rem;
    color: #94a3b8;
    margin-right: 0.15rem;
  }

  .quick-chip {
    background: rgba(30, 41, 59, 0.7);
    color: #cbd5e1;
    border: 1px solid rgba(148, 163, 184, 0.2);
    border-radius: 999px;
    padding: 0.2rem 0.6rem;
    font-size: 0.74rem;
    cursor: pointer;
  }

  .quick-chip.active {
    border-color: #38bdf8;
    color: #f8fafc;
    background: rgba(14, 116, 144, 0.35);
  }

  .visor-strip {
    background: #020617;
    border: 1px solid rgba(148, 163, 184, 0.22);
    border-radius: 12px;
    padding: 0.85rem;
    display: flex;
    justify-content: center;
  }

  .visor-glass {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 2.75rem;
    height: 64px;
  }

  .eye {
    width: 52px;
    height: 52px;
    border-radius: 16px;
    background: radial-gradient(circle at 35% 35%, #67e8f9, #0284c7 75%);
    box-shadow: 0 0 18px rgba(56, 189, 248, 0.4);
    position: relative;
    transition: all 200ms ease;
    overflow: hidden;
  }

  .pupil {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: #0f172a;
    position: absolute;
    top: 17px;
    left: 17px;
    transition: all 200ms ease;
  }

  .visor-glass[data-style='happy'] .eye {
    height: 34px;
    border-radius: 34px 34px 10px 10px;
    transform: translateY(-3px);
    background: radial-gradient(circle at 50% 30%, #6ee7b7, #10b981 75%);
  }

  .visor-glass[data-style='focused'] .eye {
    height: 28px;
    border-radius: 8px 8px 14px 14px;
  }
  .visor-glass[data-style='focused'] .eye.left {
    transform: rotate(8deg);
  }
  .visor-glass[data-style='focused'] .eye.right {
    transform: rotate(-8deg);
  }

  .visor-glass[data-style='curious'] .eye.left {
    height: 58px;
    width: 56px;
    transform: translateY(-2px);
  }
  .visor-glass[data-style='curious'] .eye.right {
    height: 42px;
    width: 48px;
    transform: translateY(2px);
  }
  .visor-glass[data-style='curious'] .pupil {
    transform: translate(6px, -4px);
  }

  .visor-glass[data-style='sleepy'] .eye {
    height: 18px;
    border-radius: 6px 6px 16px 16px;
    opacity: 0.75;
  }

  .visor-glass[data-style='alert'] .eye {
    height: 32px;
    border-radius: 8px 8px 16px 16px;
    background: radial-gradient(circle at 35% 35%, #fca5a5, #ef4444 75%);
    box-shadow: 0 0 20px rgba(239, 68, 68, 0.55);
  }
  .visor-glass[data-style='alert'] .eye.left {
    transform: rotate(12deg);
  }
  .visor-glass[data-style='alert'] .eye.right {
    transform: rotate(-12deg);
  }
</style>

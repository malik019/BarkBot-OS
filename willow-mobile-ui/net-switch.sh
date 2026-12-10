#!/usr/bin/env bash
set -euo pipefail

HOTSPOT_UUID="51c1e9ee-e751-4023-bf47-5b9a486617a5"
INTERNET_CONN="mnet-home"
IFACE="wlp1s0"

mode="${1:-toggle}"

is_hotspot_active() {
  nmcli -t -f UUID connection show --active | grep -Fxq "$HOTSPOT_UUID"
}

case "$mode" in
  toadi|hotspot)
    echo "Locking $IFACE -> Toadi hotspot ($HOTSPOT_UUID)..."
    for c in "eduroam" "TM_Intern" "TM_Guest" "campusroam"; do
      nmcli connection modify "$c" connection.autoconnect no 2>/dev/null || true
      nmcli connection down "$c" 2>/dev/null || true
    done
    nmcli connection up uuid "$HOTSPOT_UUID" ifname "$IFACE"
    echo "Active IP(s): $(hostname -I)"
    ping -c 1 -W 2 10.42.0.191 >/dev/null 2>&1 \
      && echo "Toadi reachable at 10.42.0.191" \
      || echo "Hotspot active (waiting for Toadi at 10.42.0.191)"
    ;;
  net|internet|wifi)
    echo "Switching $IFACE -> $INTERNET_CONN..."
    nmcli connection down uuid "$HOTSPOT_UUID" 2>/dev/null || true
    nmcli connection up "$INTERNET_CONN" ifname "$IFACE"
    echo "Active IP(s): $(hostname -I)"
    ;;
  toggle)
    if is_hotspot_active; then
      exec "$0" net
    else
      exec "$0" toadi
    fi
    ;;
  status)
    nmcli -f NAME,UUID,TYPE,DEVICE,STATE connection show --active
    echo "IPs: $(hostname -I)"
    ;;
  *)
    echo "Usage: $0 {toadi|net|toggle|status}"
    exit 1
    ;;
esac

#!/usr/bin/env bash
# Load a .vecto in the desktop harness on the Xephyr display, capture the window,
# print load errors, then close this instance (only its own PID).
set -u
FILE=$(realpath "$1"); OUT=${2:-/tmp/claude-1000/scene-check}; DISP=${DISP:-:5}
mkdir -p "$OUT"; rm -f "$OUT/ready" "$OUT/cap.png"
VECTO=$HOME/Projects/Vecto
QT=$HOME/Projects/.vecto-sdk-cache-linux-x64/installed/qt/6.8.4/linux-x64-shared-release
DISPLAY=$DISP QT_PLUGIN_PATH=$QT/plugins systemd-run --user --scope -p MemoryMax=12G --quiet \
  timeout ${LIFETIME:-120} "$VECTO/out/build/linux-x64-release/vecto-desktop-harness" --physics-demo "$FILE" \
  --linux-ready-file "$OUT/ready" --linux-capture "$OUT/cap.png" > "$OUT/log.txt" 2>&1 &
for _ in $(seq 1 60); do [ -s "$OUT/ready" ] && break; sleep 1; done
sleep 1
if [ -s "$OUT/ready" ]; then
  if [ "${KEEP:-0}" = 1 ]; then echo "running pid $(cat "$OUT/ready")"; else kill "$(cat "$OUT/ready")" 2>/dev/null; fi
fi
grep -v -E "QFormLayout|collation" "$OUT/log.txt" | tail -5
echo "capture: $OUT/cap.png"

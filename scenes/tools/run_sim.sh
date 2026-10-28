#!/usr/bin/env bash
# Open a scene on the Xephyr display, press Play, capture a contact sheet of the
# canvas over time plus the status bar, then close this instance (own PID only).
set -u
FILE=$1; OUT=$2; SHOTS=${SHOTS:-6}; GAP=${GAP:-1.5}
HERE=$(dirname "$(realpath "$0")"); export DISPLAY=${DISP:-:5}
LIFETIME=300 KEEP=1 "$HERE/check_scene.sh" "$FILE" "$OUT" >/dev/null
PID=$(cat "$OUT/ready")
main_window() {
  for w in $(xdotool search --pid "$PID" 2>/dev/null); do
    width=$(xdotool getwindowgeometry "$w" 2>/dev/null | awk '/Geometry/{split($2,a,"x"); print a[1]}')
    [ "${width:-0}" -ge 1000 ] && { echo "$w"; return; }
  done
}
W=""; for _ in $(seq 1 20); do W=$(main_window); [ -n "$W" ] && break; sleep 0.5; done
for _ in 1 2 3; do
  xdotool windowmove "$W" 0 0 windowsize "$W" 2560 1440; sleep 1.5
  xdotool getwindowgeometry "$W" | grep -q "2560x1440" && break
done
xdotool mousemove --window "$W" 2021 1111 click 1
for i in $(seq 1 "$SHOTS"); do sleep "$GAP"; xwd -silent -id "$W" -out "$OUT/f$i.xwd"; done
for i in $(seq 1 "$SHOTS"); do python3 "$HERE/xwd2png.py" "$OUT/f$i.xwd" "$OUT/f$i.png" ${CROP:-640,100,900,920}; done
python3 "$HERE/xwd2png.py" "$OUT/f$SHOTS.xwd" "$OUT/status.png" 0,1415,1300,25
{ echo '<html><body style="margin:0;display:grid;grid-template-columns:repeat(3,450px);gap:4px;background:#333">'
  for i in $(seq 1 "$SHOTS"); do echo "<img src='file://$OUT/f$i.png' width=450>"; done; echo '</body></html>'; } > "$OUT/sheet.html"
google-chrome --headless=new --disable-gpu --screenshot="$OUT/sheet.png" --window-size=1360,$(( (SHOTS+2)/3*465 )) "file://$OUT/sheet.html" 2>/dev/null
kill "$PID" 2>/dev/null
echo "sheet: $OUT/sheet.png status: $OUT/status.png"

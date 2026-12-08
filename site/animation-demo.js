// Animation demo: a small Vecto-like editor for the Animation basics tutorial.
//
// createAnimationDemo(root, { onEvent }) shows a canvas with one Circle, a
// timeline with transport controls and two editors under it: the Dope Sheet
// (keys as diamonds on a row per property) and F-curves (each property's value
// over time). As in Vecto, Set Key keys the checked Position, Rotation and
// Scale groups, Alt-click on a value keys that one value, and its right-click
// menu has the Animation actions. Auto Key decides whether editing a property
// that is not animated yet starts a track; a property that already has keys
// gets a key at the current frame whenever you change it. Animated values get
// an orange frame in Attributes, filled where a key sits on the current frame.
// Keys can be dragged in time, dragged in value in F-curves, given an
// interpolation and deleted.
//
// The demo keeps its own little animation model: per property a sorted list of
// keys { frame, value, interp, slope }. `interp` is how the segment after the
// key moves (Spline, Linear or Step); `slope` is the tangent at the key in
// value per frame, or null for an Automatic, clamped tangent.

window.createAnimationDemo = function createAnimationDemo(root, options = {}) {
  const emit = options.onEvent || (() => {});
  const SVGNS = 'http://www.w3.org/2000/svg';

  const FPS = 30;
  const END = 90;
  // Keyable properties of the Circle, as Attributes lists them.
  // `group` is the Set Key toggle (P, R or S) that keys the property.
  // Dope Sheet keys are red for X, green for Y and blue for the rest, as in Vecto.
  const PROPS = [
    { key: 'x', label: 'Position X', group: 'P', min: -40, max: 520, decimals: 0, color: '#ff6b6b', dope: '#c96a6a' },
    { key: 'y', label: 'Position Y', group: 'P', min: -40, max: 310, decimals: 0, color: '#6bd96b', dope: '#6ab36a' },
    { key: 'rotation', label: 'Rotation', group: 'R', min: -720, max: 720, decimals: 0, unit: '°', color: '#6ba8ff', dope: '#6a8fc9' },
    { key: 'scale', label: 'Scale', group: 'S', min: 10, max: 300, decimals: 0, unit: '%', color: '#ffd23f', dope: '#6a8fc9' },
    { key: 'opacity', label: 'Opacity', group: null, min: 0, max: 100, decimals: 0, unit: '%', color: '#d88bff', dope: '#6a8fc9' },
    { key: 'stroke', label: 'Stroke Width', group: null, min: 0, max: 16, decimals: 1, color: '#5ee0d0', dope: '#6a8fc9' },
  ];
  const GROUPS = [['P', 'Position'], ['R', 'Rotation'], ['S', 'Scale']];
  const propOf = (key) => PROPS.find((p) => p.key === key);
  // Vecto's Space playback hotkeys: [mode, keys, label].
  const SPACE_MODES = [
    ['play', ['Space'], 'Play / Pause'],
    ['reverse', ['Shift', 'Space'], 'Play in Reverse'],
    ['nextkey', ['Ctrl', 'Space'], 'Play to Next Key'],
    ['prevkey', ['Ctrl', 'Shift', 'Space'], 'Play to Previous Key'],
  ];
  const INTERPS = [['spline', 'Spline'], ['linear', 'Linear'], ['step', 'Step']];

  const fresh = () => ({
    base: { x: 90, y: 150, rotation: 0, scale: 100, opacity: 100, stroke: 2.5 },
    tracks: {},
    frame: 0,
    playing: false,
    autoKey: false,
    loop: true,
    prs: { P: true, R: true, S: true },
    view: 'dope',
    channel: 'x',
    selectedKeys: [],
    selected: 'circle',
    // Values being dragged, before the change is committed on release.
    pending: {},
    menu: null,
  });
  const state = fresh();
  let playFrom = 0;
  // Playback direction (1 or -1), and the frame it stops at, or null to run on.
  let playDir = 1;
  let playStop = null;
  let playMode = 'play';
  // When Space went down, to tell a tap from a held preview.
  let spaceDown = 0;
  const spaceUsed = new Set();

  root.classList.add('fd', 'ad');
  root.tabIndex = 0;
  root.setAttribute('role', 'application');
  root.setAttribute('aria-label', 'Animation demo');
  root.innerHTML = `
    <div class="fd-main">
      <div class="fd-toolbar">
        <span class="fd-toolbar-label">Animation Mode</span>
        <span class="fd-spacer"></span>
        <button type="button" class="fd-reset">Start over</button>
      </div>
      <div class="ad-canvas-wrap">
        <svg class="fd-svg ad-svg" viewBox="-20 -20 520 310" preserveAspectRatio="xMidYMid meet"></svg>
        <div class="ad-spacekeys" aria-label="Playback shortcuts">
          ${SPACE_MODES.map(([mode, keys, label]) => `<div class="ad-spacekey" data-mode="${mode}">${keys.map((k) => `<kbd>${k}</kbd>`).join('<i>+</i>')}<span>${label}</span></div>`).join('')}
          <p>Hold <kbd>Space</kbd> to preview: playback jumps back when you let go.</p>
        </div>
        <div class="ad-keycaps" aria-live="polite"></div>
      </div>
      <div class="ad-timeline">
        <div class="ad-transport">
          <button type="button" data-transport="start" title="Go to playback start (Home)" aria-label="Go to playback start">${icon('start')}</button>
          <button type="button" data-transport="prevkey" title="Previous keyframe (J)" aria-label="Previous keyframe">${icon('prevkey')}</button>
          <button type="button" data-transport="prev" title="Previous frame (PgUp)" aria-label="Previous frame">${icon('prev')}</button>
          <button type="button" data-transport="play" class="ad-play" title="Play / Pause (Space)" aria-label="Play">${icon('play')}</button>
          <button type="button" data-transport="next" title="Next frame (PgDown)" aria-label="Next frame">${icon('next')}</button>
          <button type="button" data-transport="nextkey" title="Next keyframe (K)" aria-label="Next keyframe">${icon('nextkey')}</button>
          <button type="button" data-transport="end" title="Go to playback end (End)" aria-label="Go to playback end">${icon('end')}</button>
          <span class="ad-frame" aria-live="off"></span>
          <span class="td-sep" aria-hidden="true"></span>
          <span class="ad-prs" data-target="prs">${GROUPS.map(([g, name]) => `<button type="button" data-group="${g}" title="Set Key keys ${name}" aria-pressed="true">${g}</button>`).join('')}</span>
          <button type="button" class="ad-setkey" data-action="setkey" title="Set Key: key the checked P, R and S at the current frame">${icon('key')}Set Key</button>
          <button type="button" class="ad-autokey" data-action="autokey" title="Automatically key edited properties at the current frame (Alt+Shift+K)" aria-pressed="false"><span class="ad-rec" aria-hidden="true"></span>Auto Key</button>
          <button type="button" class="ad-loop" title="Loop playback" aria-pressed="true" aria-label="Loop playback">${icon('loop')}</button>
          <span class="fd-spacer"></span>
          <span class="ad-fps">${FPS} FPS</span>
        </div>
        <div class="ad-editor-wrap">
          <div class="ad-editor-tabs" role="tablist">
            <button type="button" role="tab" class="ad-view" data-view="dope" title="Dope Sheet (Shift+F3 toggles)">Dope Sheet</button>
            <button type="button" role="tab" class="ad-view" data-view="curves" title="F-curves (Shift+F3 toggles)">F-curves</button>
          </div>
          <div class="ad-editor">
            <div class="ad-channels"></div>
            <svg class="ad-graph" preserveAspectRatio="none"></svg>
          </div>
          <div class="ad-keybar"></div>
        </div>
      </div>
      <div class="fd-status"></div>
    </div>
    <div class="fd-side">
      <div class="fd-title">Object Manager</div>
      <div class="fd-tree"></div>
      <div class="fd-title">Attributes</div>
      <div class="fd-attr"></div>
    </div>
    <div class="ad-menu" role="menu" hidden></div>`;

  const $ = (selector) => root.querySelector(selector);
  const svg = $('.ad-svg');
  const graph = $('.ad-graph');
  const channels = $('.ad-channels');
  const keybar = $('.ad-keybar');
  const tree = $('.fd-tree');
  const attr = $('.fd-attr');
  const status = $('.fd-status');
  const menu = $('.ad-menu');
  const keycaps = $('.ad-keycaps');
  let keycapTimer = 0;

  // Shows the shortcut just pressed over the canvas, so the reader sees what it did.
  function showKeys(keys, label) {
    keycaps.innerHTML = keys.map((k) => `<kbd>${k}</kbd>`).join('<i>+</i>') + `<span>${label}</span>`;
    keycaps.classList.remove('show');
    void keycaps.offsetWidth;
    keycaps.classList.add('show');
    clearTimeout(keycapTimer);
    keycapTimer = setTimeout(() => keycaps.classList.remove('show'), 1400);
  }
  let drag = null;
  let message = '';
  let messageTimer = 0;

  function icon(name) {
    const paths = {
      circle: '<circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="1.7"/>',
      key: '<path d="M10 3.5l6.5 6.5-6.5 6.5L3.5 10z" fill="currentColor"/>',
      start: '<path d="M5 4v12" stroke="currentColor" stroke-width="2"/><path d="M16 4v12L7 10z" fill="currentColor"/>',
      end: '<path d="M15 4v12" stroke="currentColor" stroke-width="2"/><path d="M4 4v12l9-6z" fill="currentColor"/>',
      prev: '<path d="M14 4v12L5 10z" fill="currentColor"/>',
      next: '<path d="M6 4v12l9-6z" fill="currentColor"/>',
      prevkey: '<path d="M12 4v12L3 10z" fill="currentColor"/><path d="M15 7l3 3-3 3-3-3z" fill="currentColor"/>',
      nextkey: '<path d="M8 4v12l9-6z" fill="currentColor"/><path d="M5 7l3 3-3 3-3-3z" fill="currentColor"/>',
      play: '<path d="M6 3.5v13l11-6.5z" fill="currentColor"/>',
      loop: '<path d="M4 9a4 4 0 0 1 4-4h7M16 11a4 4 0 0 1-4 4H5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M13 2.5l3 2.5-3 2.5zM7 12.5l-3 2.5 3 2.5z" fill="currentColor"/>',
      pause: '<rect x="5" y="4" width="3.5" height="12" rx="1" fill="currentColor"/><rect x="11.5" y="4" width="3.5" height="12" rx="1" fill="currentColor"/>',
    };
    return '<svg class="fd-icon" viewBox="0 0 20 20" aria-hidden="true">' + paths[name] + '</svg>';
  }

  // ---------- Animation model ----------

  const track = (key) => state.tracks[key] || [];
  const animated = (key) => track(key).length > 0;
  const keyAt = (key, frame) => track(key).find((k) => k.frame === frame);

  // Automatic tangent: the slope between the neighbours, flattened at the ends
  // and wherever the key is a peak or a dip, so curves never overshoot.
  function autoSlope(keys, i) {
    const k = keys[i];
    const a = keys[i - 1];
    const b = keys[i + 1];
    if (!a || !b) {
      return 0;
    }
    if ((k.value - a.value) * (b.value - k.value) <= 0) {
      return 0;
    }
    return (b.value - a.value) / (b.frame - a.frame);
  }

  const slopeOf = (keys, i) => (keys[i].slope === null ? autoSlope(keys, i) : keys[i].slope);

  function evaluate(key, frame) {
    const keys = track(key);
    if (!keys.length) {
      return state.base[key];
    }
    if (frame <= keys[0].frame) {
      return keys[0].value;
    }
    const last = keys[keys.length - 1];
    if (frame >= last.frame) {
      return last.value;
    }
    let i = 0;
    while (keys[i + 1].frame < frame) {
      i++;
    }
    const k0 = keys[i];
    const k1 = keys[i + 1];
    if (frame === k1.frame) {
      return k1.value;
    }
    const h = k1.frame - k0.frame;
    const t = (frame - k0.frame) / h;
    if (k0.interp === 'step') {
      return k0.value;
    }
    if (k0.interp === 'linear') {
      return k0.value + (k1.value - k0.value) * t;
    }
    // Spline: a cubic Hermite between the two keys.
    const m0 = slopeOf(keys, i) * h;
    const m1 = slopeOf(keys, i + 1) * h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * k0.value + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * k1.value + (t3 - t2) * m1;
  }

  // The value shown and drawn now: a value being dragged wins.
  const value = (key) => (key in state.pending ? state.pending[key] : evaluate(key, state.frame));

  function setKey(key, frame, v, auto) {
    const keys = state.tracks[key] || (state.tracks[key] = []);
    const existing = keys.find((k) => k.frame === frame);
    if (existing) {
      existing.value = v;
    } else {
      keys.push({ frame, value: v, interp: 'spline', slope: null });
      keys.sort((a, b) => a.frame - b.frame);
    }
    delete state.pending[key];
    emit('key', { prop: key, frame, auto: Boolean(auto), count: keys.length, distinct: distinctValues(key) });
  }

  function distinctValues(key) {
    return new Set(track(key).map((k) => Math.round(k.value))).size;
  }

  // Changing a value, as in Vecto: a property that already has keys gets a key
  // at the current frame; one that has none starts a track only with Auto Key
  // on, and otherwise its base value changes. While dragging (`final` false)
  // the value only shows; releasing commits it.
  function change(key, v, final) {
    const p = propOf(key);
    v = Math.min(p.max, Math.max(p.min, v));
    if (!final) {
      state.pending[key] = v;
      return 'preview';
    }
    delete state.pending[key];
    if (animated(key) || state.autoKey) {
      setKey(key, state.frame, v, true);
      return 'key';
    }
    state.base[key] = v;
    return 'base';
  }

  // Set Key keys every property in the checked P, R and S groups.
  function setKeyOnSelection() {
    const list = PROPS.filter((p) => p.group && state.prs[p.group]).map((p) => p.key);
    if (!list.length) {
      flash('Check P, R or S first: Set Key keys those groups.');
      return;
    }
    list.forEach((k) => setKey(k, state.frame, value(k), false));
    emit('setkey', { props: list, frame: state.frame });
    flash('Set Key: keyed ' + GROUPS.filter(([g]) => state.prs[g]).map(([, n]) => n).join(', ') + ' at frame ' + state.frame + '.');
  }

  function allKeyFrames() {
    const frames = new Set();
    for (const p of PROPS) {
      track(p.key).forEach((k) => frames.add(k.frame));
    }
    return [...frames].sort((a, b) => a - b);
  }

  function setFrame(frame, fromUser) {
    frame = Math.max(0, Math.min(END, Math.round(frame)));
    if (frame !== state.frame) {
      state.pending = {};
    }
    state.frame = frame;
    if (fromUser) {
      emit('frame', { frame });
    }
  }

  // ---------- Rendering helpers ----------

  function el(name, attrs, parent) {
    const node = document.createElementNS(SVGNS, name);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, v);
    }
    if (parent) {
      parent.appendChild(node);
    }
    return node;
  }

  const fmt = (p, v) => (p.decimals ? v.toFixed(p.decimals) : Math.round(v)) + (p.unit ? ' ' + p.unit : '');

  // ---------- Canvas ----------

  function renderCanvas() {
    svg.innerHTML = '';
    el('rect', { x: 0, y: 0, width: 480, height: 270, rx: 4, class: 'fd-board' }, svg);

    // Motion path: where the circle is on every frame, with a dot per frame
    // and a larger one on each position key.
    if (animated('x') || animated('y')) {
      const pts = [];
      for (let f = 0; f <= END; f++) {
        pts.push([evaluate('x', f), evaluate('y', f)]);
      }
      el('polyline', { points: pts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' '), class: 'ad-path' }, svg);
      pts.forEach(([x, y], f) => {
        if (f % 2 === 0) {
          el('circle', { cx: x, cy: y, r: 1.4, class: 'ad-path-dot' }, svg);
        }
      });
      const keyed = new Set([...track('x'), ...track('y')].map((k) => k.frame));
      keyed.forEach((f) => {
        el('rect', { x: evaluate('x', f) - 3.5, y: evaluate('y', f) - 3.5, width: 7, height: 7, transform: `rotate(45 ${evaluate('x', f)} ${evaluate('y', f)})`, class: 'ad-path-key' }, svg);
      });
    }

    const x = value('x');
    const y = value('y');
    const s = value('scale') / 100;
    const g = el('g', {
      'data-pick': 'circle',
      class: 'ad-obj' + (state.selected === 'circle' ? ' selected' : ''),
      transform: `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${value('rotation').toFixed(2)}) scale(${s.toFixed(3)})`,
      opacity: (value('opacity') / 100).toFixed(3),
    }, svg);
    el('circle', { cx: 0, cy: 0, r: 30, class: 'ad-ball' }, g);
    // A stripe and a dot make rotation visible.
    el('path', { d: 'M -30 0 A 30 30 0 0 1 30 0 Z', class: 'ad-ball-half' }, g);
    el('circle', { cx: 0, cy: -16, r: 5, class: 'ad-ball-dot' }, g);
    el('circle', { cx: 0, cy: 0, r: 30, class: 'ad-ball-edge', 'stroke-width': value('stroke').toFixed(2) }, g);
    if (state.selected === 'circle') {
      const r = (30 + value('stroke') / 2) * s + 5;
      el('rect', { x: x - r, y: y - r, width: r * 2, height: r * 2, class: 'ad-bbox' }, svg);
    }
  }

  // ---------- Timeline ----------

  // The graph is drawn in its own pixel space, so it is laid out for its size.
  let gw = 600;
  let gh = 160;
  const RULER = 22;
  const PAD = 12;
  const frameX = (f) => PAD + (f / END) * (gw - PAD * 2);
  const xFrame = (x) => ((x - PAD) / (gw - PAD * 2)) * END;
  const ROW = 22;

  // F-curve value range: frames the channel's keys and current value, with margin.
  function valueRange(key) {
    const keys = track(key);
    const vals = keys.map((k) => k.value);
    vals.push(value(key));
    for (let f = 0; f <= END; f += 2) {
      vals.push(evaluate(key, f));
    }
    let lo = Math.min(...vals);
    let hi = Math.max(...vals);
    if (hi - lo < 1e-6) {
      lo -= 10;
      hi += 10;
    }
    const margin = (hi - lo) * 0.15;
    return [lo - margin, hi + margin];
  }

  function curveMap(key) {
    const [lo, hi] = drag && drag.kind === 'fkey' && drag.range ? drag.range : valueRange(key);
    const top = RULER + 10;
    const bottom = gh - 10;
    return {
      lo, hi,
      y: (v) => bottom - ((v - lo) / (hi - lo)) * (bottom - top),
      v: (y) => lo + ((bottom - y) / (bottom - top)) * (hi - lo),
    };
  }

  const isSelectedKey = (key, frame) => state.selectedKeys.some((s) => s.key === key && s.frame === frame);

  function renderGraph() {
    const box = graph.getBoundingClientRect();
    gw = Math.max(200, box.width || gw);
    gh = Math.max(100, box.height || gh);
    graph.setAttribute('viewBox', `0 0 ${gw} ${gh}`);
    graph.innerHTML = '';

    // Ruler with frame numbers every 10 frames, ticks every 5.
    el('rect', { x: 0, y: 0, width: gw, height: RULER, class: 'ad-ruler', 'data-ruler': '1' }, graph);
    for (let f = 0; f <= END; f += 5) {
      const x = frameX(f);
      el('line', { x1: x, x2: x, y1: f % 10 ? RULER - 5 : RULER - 9, y2: RULER, class: 'ad-tick' }, graph);
      if (f % 10 === 0) {
        const label = el('text', { x, y: 11, class: 'ad-tick-label', 'text-anchor': 'middle' }, graph);
        label.textContent = f;
      }
      el('line', { x1: x, x2: x, y1: RULER, y2: gh, class: f % 10 ? 'ad-grid minor' : 'ad-grid' }, graph);
    }

    if (state.view === 'dope') {
      renderDope();
    } else {
      renderCurves();
    }

    // Playhead.
    const px = frameX(state.frame);
    el('line', { x1: px, x2: px, y1: 0, y2: gh, class: 'ad-playhead' }, graph);
    el('rect', { x: px - 14, y: 2, width: 28, height: 16, rx: 4, class: 'ad-playhead-flag', 'data-ruler': '1' }, graph);
    const label = el('text', { x: px, y: 14, 'text-anchor': 'middle', class: 'ad-playhead-label', 'data-ruler': '1' }, graph);
    label.textContent = state.frame;
  }

  // Rows: a summary row for the Circle, then one row per animated property.
  function dopeRows() {
    const rows = [{ key: null, label: 'Circle' }];
    PROPS.filter((p) => animated(p.key)).forEach((p) => rows.push({ key: p.key, label: p.label }));
    return rows;
  }

  function diamond(x, y, cls, attrs) {
    return el('path', { d: `M ${x} ${y - 6} L ${x + 6} ${y} L ${x} ${y + 6} L ${x - 6} ${y} Z`, class: cls, ...attrs }, graph);
  }

  function renderDope() {
    dopeRows().forEach((row, i) => {
      const y = RULER + 6 + i * ROW + ROW / 2;
      el('rect', { x: 0, y: y - ROW / 2, width: gw, height: ROW, class: i % 2 ? 'ad-row odd' : 'ad-row', ...(row.key ? { 'data-row': row.key } : {}) }, graph);
      if (row.key) {
        // A bar between keys that hold the same value.
        const keys = track(row.key);
        for (let k = 0; k + 1 < keys.length; k++) {
          if (Math.abs(keys[k].value - keys[k + 1].value) < 1e-6) {
            el('rect', { x: frameX(keys[k].frame), y: y - 2, width: frameX(keys[k + 1].frame) - frameX(keys[k].frame), height: 4, class: 'ad-hold' }, graph);
          }
        }
        keys.forEach((k) => {
          const sel = isSelectedKey(row.key, k.frame);
          diamond(frameX(k.frame), y, 'ad-key' + (sel ? ' selected' : ''), { 'data-key': row.key, 'data-frame': k.frame, style: sel ? '' : 'fill:' + propOf(row.key).dope });
        });
      } else {
        allKeyFrames().forEach((f) => {
          const sel = PROPS.every((p) => !keyAt(p.key, f) || isSelectedKey(p.key, f));
          diamond(frameX(f), y, 'ad-key summary' + (sel && state.selectedKeys.length ? ' selected' : ''), { 'data-summary': f });
        });
      }
    });
  }

  function renderCurves() {
    const key = state.channel;
    const keys = track(key);
    const p = propOf(key);
    const map = curveMap(key);

    // Value labels at the top and bottom of the range.
    [map.hi, map.lo].forEach((v, i) => {
      const t = el('text', { x: 4, y: i ? gh - 4 : RULER + 12, class: 'ad-vlabel' }, graph);
      t.textContent = fmt(p, v);
    });

    if (!keys.length) {
      const t = el('text', { x: gw / 2, y: (RULER + gh) / 2, 'text-anchor': 'middle', class: 'ad-empty' }, graph);
      t.textContent = p.label + ' has no keys yet.';
      return;
    }

    let d = '';
    for (let f = 0; f <= END; f += 0.5) {
      d += (f ? ' L ' : 'M ') + frameX(f).toFixed(1) + ' ' + map.y(evaluate(key, f)).toFixed(1);
    }
    el('path', { d, class: 'ad-curve', stroke: p.color }, graph);

    keys.forEach((k, i) => {
      const x = frameX(k.frame);
      const y = map.y(k.value);
      const selected = isSelectedKey(key, k.frame);
      // Tangent handles on selected Bezier keys.
      if (selected && (k.interp === 'spline' || (keys[i - 1] && keys[i - 1].interp === 'spline'))) {
        const slope = slopeOf(keys, i);
        const len = 34;
        const dxPerFrame = (gw - PAD * 2) / END;
        const dyPerValue = map.y(0) - map.y(1);
        const vx = dxPerFrame;
        const vy = -slope * dyPerValue;
        const n = Math.hypot(vx, vy) || 1;
        const hx = (vx / n) * len;
        const hy = (vy / n) * len;
        el('line', { x1: x - hx, y1: y - hy, x2: x + hx, y2: y + hy, class: 'ad-tangent' }, graph);
        [-1, 1].forEach((side) => {
          el('circle', { cx: x + side * hx, cy: y + side * hy, r: 4.5, class: 'ad-tangent-handle', 'data-tangent': side, 'data-frame': k.frame }, graph);
        });
      }
      diamond(x, y, 'ad-key' + (selected ? ' selected' : ''), { 'data-key': key, 'data-frame': k.frame, 'data-fcurve': '1' });
    });
  }

  function renderChannels() {
    if (state.view === 'dope') {
      channels.innerHTML = dopeRows().map((row, i) =>
        `<div class="ad-channel${row.key ? '' : ' summary'}" style="top:${RULER + 6 + i * ROW}px">${row.key ? '' : icon('circle')}<span>${row.label}</span></div>`).join('');
    } else {
      channels.innerHTML = `<div class="ad-channel-head" style="top:0">Circle</div>` + PROPS.map((p, i) =>
        `<button type="button" class="ad-channel ad-pick${state.channel === p.key ? ' active' : ''}${animated(p.key) ? '' : ' empty'}" data-channel="${p.key}" style="top:${RULER + 4 + i * ROW}px"><i style="background:${p.color}"></i><span>${p.label}</span></button>`).join('');
    }
  }

  // Interpolation for the selected keys, and Delete.
  function renderKeybar() {
    const sel = selectedKeyObjects();
    if (!sel.length) {
      keybar.innerHTML = '<span class="ad-keybar-hint">' +
        (allKeyFrames().length ? 'Click a key to select it. Drag keys to retime them.' : 'No keys yet.') + '</span>';
      return;
    }
    const interp = sel.every((k) => k.interp === sel[0].interp) ? sel[0].interp : null;
    keybar.innerHTML = `<span class="ad-keybar-count">${sel.length} key${sel.length > 1 ? 's' : ''}</span>` +
      '<span class="ad-interp" data-target="interp">' +
      INTERPS.map(([v, label]) => `<button type="button" data-interp="${v}" aria-pressed="${interp === v}">${label}</button>`).join('') +
      '</span>' +
      '<button type="button" data-action="flat" title="Easy Ease: flat tangents, slow in and out (F9)">Easy Ease</button>' +
      '<span class="fd-spacer"></span><button type="button" data-action="delete" title="Delete (Del)">Delete</button>';
  }

  function selectedKeyObjects() {
    return state.selectedKeys.map((s) => keyAt(s.key, s.frame)).filter(Boolean);
  }

  function renderTimeline() {
    $('.ad-frame').innerHTML = `<b>${state.frame}</b> / ${END}`;
    const play = $('[data-transport="play"]');
    play.innerHTML = icon(state.playing ? 'pause' : 'play');
    play.setAttribute('aria-label', state.playing ? 'Pause' : 'Play');
    play.setAttribute('aria-pressed', String(state.playing));
    $('.ad-autokey').setAttribute('aria-pressed', String(state.autoKey));
    $('.ad-loop').setAttribute('aria-pressed', String(state.loop));
    root.querySelectorAll('[data-group]').forEach((b) => b.setAttribute('aria-pressed', String(state.prs[b.dataset.group])));
    root.classList.toggle('autokey', state.autoKey);
    root.querySelectorAll('.ad-view').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.view === state.view)));
    renderChannels();
    renderGraph();
    renderKeybar();
  }

  // ---------- Side panel ----------

  function renderTree() {
    tree.innerHTML = `<div class="fd-row${state.selected === 'circle' ? ' selected' : ''}" data-sel="circle" style="padding-left:8px">${icon('circle')}<span>Circle</span>` +
      (allKeyFrames().length ? '<em class="ad-animtag" title="Animated">' + icon('key') + '</em>' : '') + '</div>';
  }

  // Vecto frames an animated value in orange: outline only when it is
  // animated, outline and fill when a key sits on the current frame.
  function keyState(key) {
    if (!animated(key)) {
      return 'none';
    }
    return keyAt(key, state.frame) ? 'on' : 'animated';
  }

  const KEY_TITLES = {
    none: 'not animated',
    animated: 'animated; no key on current frame',
    on: 'key on current frame',
  };

  function renderAttributes() {
    if (state.selected !== 'circle') {
      attr.innerHTML = '<p class="fd-note">Nothing selected. Click the circle.</p>';
      return;
    }
    const field = (p) => {
      const ks = keyState(p.key);
      return `<div class="fd-num nofield ks-${ks}" data-target="${p.key}" data-min="${p.min}" data-max="${p.max}" ` +
        `title="${p.label}: ${KEY_TITLES[ks]}. Alt-click label/surface to set key; right-click for animation actions">` +
        `<span class="fd-num-label">${p.label}</span><span class="fd-num-value">${fmt(p, value(p.key))}</span></div>`;
    };
    attr.innerHTML = '<div class="fd-attr-head"><span>Circle</span></div>' +
      '<div class="fd-group"><h4>Transform</h4>' + PROPS.slice(0, 4).map(field).join('') + '</div>' +
      '<div class="fd-group"><h4>Display</h4>' + PROPS.slice(4).map(field).join('') + '</div>' +
      '<p class="fd-note ad-legend"><span class="ad-ks animated"></span>animated <span class="ad-ks on"></span>key on this frame</p>' +
      '<p class="fd-note">Alt-click a value to key it. Right-click it for the Animation menu.</p>';
  }

  // ---------- Animation menu (right-click a value) ----------

  function openMenu(key, x, y) {
    const ks = keyState(key);
    state.menu = key;
    const item = (action, label, enabled = true) =>
      `<button type="button" role="menuitem" data-menu="${action}"${enabled ? '' : ' disabled'}>${label}</button>`;
    menu.innerHTML = '<div class="ad-menu-head">Animation</div>' +
      item('set', 'Set Keyframe') +
      item('clear', 'Clear Keyframe at Current Frame', ks === 'on') +
      item('fcurve', 'Show in F-Curve', ks !== 'none') +
      item('dope', 'Show in Dopesheet', ks !== 'none') +
      item('cleartrack', 'Clear Animation Track', ks !== 'none');
    const box = root.getBoundingClientRect();
    menu.hidden = false;
    const w = menu.offsetWidth;
    const h = menu.offsetHeight;
    menu.style.left = Math.max(4, Math.min(x - box.left, box.width - w - 4)) + 'px';
    menu.style.top = Math.max(4, Math.min(y - box.top, box.height - h - 4)) + 'px';
    applyHighlights();
  }

  function closeMenu() {
    state.menu = null;
    menu.hidden = true;
  }

  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-menu]');
    if (!b || b.disabled) {
      return;
    }
    const key = state.menu;
    closeMenu();
    const action = b.dataset.menu;
    if (action === 'set') {
      setKey(key, state.frame, value(key), false);
      flash('Set Keyframe: ' + propOf(key).label + ' at frame ' + state.frame + '.');
    } else if (action === 'clear') {
      state.selectedKeys = [{ key, frame: state.frame }];
      deleteSelectedKeys();
      return;
    } else if (action === 'cleartrack') {
      state.base[key] = value(key);
      delete state.tracks[key];
      state.selectedKeys = state.selectedKeys.filter((k) => k.key !== key);
      emit('delete', { track: key });
      flash('Cleared the ' + propOf(key).label + ' track. It keeps its current value.');
    } else {
      state.view = action === 'fcurve' ? 'curves' : 'dope';
      state.channel = key;
      emit('view', { view: state.view, from: 'menu' });
    }
    render();
  });

  document.addEventListener('pointerdown', (e) => {
    if (!menu.hidden && !menu.contains(e.target)) {
      closeMenu();
    }
  });

  function renderStatus() {
    let text = message;
    if (!text) {
      if (state.playing) {
        text = (playMode === 'reverse' ? 'Playing in reverse' : playMode === 'nextkey' ? 'Playing to the next key'
          : playMode === 'prevkey' ? 'Playing to the previous key' : 'Playing') + '. Space pauses.';
      } else if (state.autoKey) {
        text = 'Auto Key is on: edits set keys at frame ' + state.frame + '.';
      } else if (!allKeyFrames().length) {
        text = 'Click Set Key, or Alt-click a value, to set your first key.';
      } else {
        text = 'Drag in the ruler to scrub. Space plays. J and K jump between keys.';
      }
    }
    status.textContent = text;
  }

  function flash(text) {
    message = text;
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => {
      message = '';
      renderStatus();
    }, 2800);
    renderStatus();
  }

  function render() {
    renderCanvas();
    renderTimeline();
    renderTree();
    renderAttributes();
    renderStatus();
    applyHighlights();
  }

  // Redraws what changes while scrubbing or playing; Attributes only updates
  // values so a scrub in progress is not interrupted.
  function renderLive() {
    renderCanvas();
    renderTimeline();
    if (!drag || drag.kind !== 'scrub') {
      renderAttributes();
    }
    renderStatus();
    applyHighlights();
  }

  // ---------- Playback ----------

  let raf = 0;
  let lastTime = null;
  let acc = 0;

  function tick(now) {
    if (!state.playing) {
      return;
    }
    if (lastTime !== null) {
      acc += (now - lastTime) / 1000;
    }
    lastTime = now;
    const steps = Math.floor(acc * FPS);
    if (steps > 0) {
      acc -= steps / FPS;
      const next = state.frame + steps * playDir;
      // Play to Next or Previous Key stops on that key.
      if (playStop !== null && (playDir > 0 ? next >= playStop : next <= playStop)) {
        setFrame(playStop, false);
        setPlaying(false);
        return;
      }
      // Loop playback wraps around; without it playback stops at the end.
      if ((next > END || next < 0) && !state.loop) {
        setFrame(next > END ? END : 0, false);
        setPlaying(false);
        return;
      }
      setFrame(((next % (END + 1)) + END + 1) % (END + 1), false);
      renderLive();
    }
    raf = requestAnimationFrame(tick);
  }

  // mode: 'play' forward, 'reverse', or 'nextkey' / 'prevkey' to stop on a key.
  // via: 'key' when Space started it, 'button' otherwise.
  function setPlaying(on, mode = 'play', via = 'button') {
    if (on === state.playing) {
      return;
    }
    if (on && (mode === 'nextkey' || mode === 'prevkey')) {
      const frames = allKeyFrames();
      const target = mode === 'nextkey' ? frames.find((f) => f > state.frame) : frames.reverse().find((f) => f < state.frame);
      if (target === undefined) {
        flash(mode === 'nextkey' ? 'No key after frame ' + state.frame + '.' : 'No key before frame ' + state.frame + '.');
        return;
      }
      playStop = target;
    } else {
      playStop = null;
    }
    state.playing = on;
    cancelAnimationFrame(raf);
    if (on) {
      playMode = mode;
      playDir = mode === 'reverse' || mode === 'prevkey' ? -1 : 1;
      playFrom = state.frame;
      state.pending = {};
      lastTime = null;
      acc = 0;
      raf = requestAnimationFrame(tick);
      if (via === 'key') {
        spaceUsed.add(mode);
        root.querySelectorAll(`.ad-spacekey[data-mode="${mode}"]`).forEach((n) => n.classList.add('used'));
      }
      emit('play', { keys: allKeyFrames().length, mode, via, used: [...spaceUsed] });
    } else {
      emit('pause', { from: playFrom });
    }
    render();
  }

  // ---------- Commands ----------

  function deleteSelectedKeys() {
    const sel = state.selectedKeys;
    if (!sel.length) {
      return;
    }
    sel.forEach(({ key, frame }) => {
      state.tracks[key] = track(key).filter((k) => k.frame !== frame);
      if (!state.tracks[key].length) {
        // The last key goes: the property keeps the value it had there.
        state.base[key] = evaluate(key, frame);
        delete state.tracks[key];
      }
    });
    emit('delete', { count: sel.length });
    flash('Deleted ' + sel.length + ' key' + (sel.length > 1 ? 's' : '') + '.');
    state.selectedKeys = [];
    render();
  }

  function goKey(direction) {
    const frames = allKeyFrames();
    const target = direction > 0 ? frames.find((f) => f > state.frame) : frames.reverse().find((f) => f < state.frame);
    if (target !== undefined) {
      setFrame(target, true);
      render();
    }
  }

  function transport(action) {
    if (action === 'play') {
      setPlaying(!state.playing);
      return;
    }
    setPlaying(false);
    if (action !== 'start' && action !== 'end') {
      emit('step', { action });
    }
    if (action === 'start') {
      setFrame(0, true);
    } else if (action === 'end') {
      setFrame(END, true);
    } else if (action === 'prev') {
      setFrame(state.frame - 1, true);
    } else if (action === 'next') {
      setFrame(state.frame + 1, true);
    } else if (action === 'prevkey') {
      goKey(-1);
      return;
    } else if (action === 'nextkey') {
      goKey(1);
      return;
    }
    render();
  }

  root.querySelectorAll('[data-transport]').forEach((button) => {
    button.addEventListener('click', () => transport(button.dataset.transport));
  });

  $('.ad-setkey').addEventListener('click', () => {
    setPlaying(false);
    setKeyOnSelection();
    render();
  });

  function toggleAutoKey() {
    state.autoKey = !state.autoKey;
    emit('autokey', { on: state.autoKey });
    flash(state.autoKey ? 'Auto Key on: edits now key properties that have no keys yet.' : 'Auto Key off.');
    render();
  }

  $('.ad-autokey').addEventListener('click', toggleAutoKey);

  $('.ad-loop').addEventListener('click', () => {
    state.loop = !state.loop;
    emit('loop', { on: state.loop });
    render();
  });

  root.querySelectorAll('[data-group]').forEach((button) => {
    button.addEventListener('click', () => {
      state.prs[button.dataset.group] = !state.prs[button.dataset.group];
      emit('prs', { group: button.dataset.group, on: state.prs[button.dataset.group] });
      render();
    });
  });

  function setView(view) {
    state.view = view;
    if (state.view === 'curves' && !animated(state.channel)) {
      const first = PROPS.find((p) => animated(p.key));
      if (first) {
        state.channel = first.key;
      }
    }
    emit('view', { view: state.view });
    render();
  }

  function easyEase() {
    const sel = selectedKeyObjects();
    if (!sel.length) {
      flash('Select keys first, then Easy Ease (F9).');
      return;
    }
    sel.forEach((k) => {
      k.slope = 0;
      k.interp = 'spline';
    });
    emit('interp', { interp: 'ease' });
    flash('Easy Ease: flat tangents, so the motion slows into and out of the key.');
    render();
  }

  // Arrow keys nudge the selected keys one frame.
  function nudgeKeys(df) {
    const sel = state.selectedKeys;
    const refs = sel.map((s) => keyAt(s.key, s.frame));
    const blocked = sel.some((s) => s.frame + df < 0 || s.frame + df > END ||
      track(s.key).some((k) => !refs.includes(k) && k.frame === s.frame + df));
    if (blocked) {
      return;
    }
    refs.forEach((k) => {
      k.frame += df;
    });
    new Set(sel.map((s) => s.key)).forEach((key) => track(key).sort((a, b) => a.frame - b.frame));
    state.selectedKeys = sel.map((s) => ({ key: s.key, frame: s.frame + df }));
    emit('retime', { by: df });
    render();
  }

  root.querySelectorAll('.ad-view').forEach((button) => {
    button.addEventListener('click', () => setView(button.dataset.view));
  });

  $('.fd-reset').addEventListener('click', () => {
    setPlaying(false);
    spaceUsed.clear();
    root.querySelectorAll('.ad-spacekey.used').forEach((n) => n.classList.remove('used'));
    Object.assign(state, fresh());
    render();
  });

  // Vecto's default timeline hotkeys.
  root.addEventListener('keydown', (event) => {
    if (event.target.tagName === 'SELECT' || event.target.tagName === 'INPUT') {
      return;
    }
    const k = event.key;
    const lower = k.toLowerCase();
    let handled = true;
    const ctrl = event.ctrlKey || event.metaKey;
    if (k === ' ' && !event.altKey) {
      // Space plays; Shift reverses; Ctrl plays to the next key, Ctrl+Shift to
      // the previous one. Pressing Space again pauses.
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) {
        return;
      }
      const mode = ctrl && event.shiftKey ? 'prevkey' : ctrl ? 'nextkey' : event.shiftKey ? 'reverse' : 'play';
      const [, keys, label] = SPACE_MODES.find(([m]) => m === mode);
      if (state.playing) {
        spaceDown = 0;
        showKeys(keys, 'Pause');
        setPlaying(false);
      } else {
        spaceDown = mode === 'play' ? performance.now() : 0;
        showKeys(keys, label);
        setPlaying(true, mode, 'key');
      }
      return;
    } else if (lower === 'k' && event.altKey && event.shiftKey) {
      showKeys(['Alt', 'Shift', 'K'], state.autoKey ? 'Auto Key off' : 'Auto Key on');
      toggleAutoKey();
    } else if (k === 'F3' && event.shiftKey) {
      showKeys(['Shift', 'F3'], state.view === 'dope' ? 'F-curves' : 'Dope Sheet');
      setView(state.view === 'dope' ? 'curves' : 'dope');
    } else if (k === 'F9') {
      showKeys(['F9'], 'Easy Ease');
      easyEase();
    } else if (ctrl || event.altKey) {
      handled = false;
    } else if (k === 'PageUp' || k === 'PageDown') {
      // Shift steps ten frames.
      const back = k === 'PageUp';
      const by = event.shiftKey ? 10 : 1;
      showKeys(event.shiftKey ? ['Shift', back ? 'PgUp' : 'PgDown'] : [back ? 'PgUp' : 'PgDown'],
        event.shiftKey ? (back ? 'Back Ten Frames' : 'Forward Ten Frames') : (back ? 'Previous Frame' : 'Next Frame'));
      setPlaying(false);
      emit('step', { action: back ? 'prev' : 'next', by });
      setFrame(state.frame + (back ? -by : by), true);
      render();
    } else if (k === 'ArrowLeft' || k === 'ArrowRight') {
      // Arrows nudge selected keys a frame; with none selected they step the playhead.
      if (state.selectedKeys.length) {
        nudgeKeys(k === 'ArrowLeft' ? -1 : 1);
      } else {
        transport(k === 'ArrowLeft' ? 'prev' : 'next');
      }
    } else if (lower === 'j') {
      showKeys(['J'], 'Previous Keyframe');
      transport('prevkey');
    } else if (lower === 'k') {
      showKeys(['K'], 'Next Keyframe');
      transport('nextkey');
    } else if (k === 'Home') {
      showKeys(['Home'], 'Playback Start');
      transport('start');
    } else if (k === 'End') {
      showKeys(['End'], 'Playback End');
      transport('end');
    } else if (k === 'Delete' || k === 'Backspace') {
      deleteSelectedKeys();
    } else if (k === 'Escape') {
      closeMenu();
      state.selectedKeys = [];
      render();
    } else {
      handled = false;
    }
    if (handled) {
      event.preventDefault();
      event.stopPropagation();
    }
  });

  // Holding Space plays a preview: letting go stops and returns to where it started.
  root.addEventListener('keyup', (event) => {
    if (event.key !== ' ' || !spaceDown) {
      return;
    }
    const held = performance.now() - spaceDown;
    spaceDown = 0;
    if (held > 450 && state.playing) {
      const from = playFrom;
      setPlaying(false);
      setFrame(from, false);
      showKeys(['Space'], 'Preview: back to frame ' + from);
      emit('preview', { from });
      render();
    }
  });

  // ---------- Canvas pointer ----------

  function toSvg(node, event) {
    const point = node.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(node.getScreenCTM().inverse());
  }

  svg.addEventListener('pointerdown', (event) => {
    root.focus({ preventScroll: true });
    event.preventDefault();
    const pick = event.target.closest('[data-pick]');
    if (!pick) {
      state.selected = null;
      render();
      return;
    }
    setPlaying(false);
    state.selected = 'circle';
    const p = toSvg(svg, event);
    drag = { kind: 'move', start: p, x: value('x'), y: value('y') };
    try {
      svg.setPointerCapture(event.pointerId);
    } catch (error) {
      // The drag still works without capture.
    }
    render();
  });

  svg.addEventListener('pointermove', (event) => {
    if (!drag || drag.kind !== 'move') {
      return;
    }
    const p = toSvg(svg, event);
    const dx = p.x - drag.start.x;
    const dy = p.y - drag.start.y;
    if (!drag.moved && Math.hypot(dx, dy) < 2) {
      return;
    }
    drag.moved = true;
    change('x', drag.x + dx, false);
    change('y', drag.y + dy, false);
    renderLive();
  });

  svg.addEventListener('pointerup', () => {
    if (!drag || drag.kind !== 'move') {
      return;
    }
    const d = drag;
    drag = null;
    if (d.moved) {
      const wasAnimated = animated('x') || animated('y');
      const result = change('x', value('x'), true);
      change('y', value('y'), true);
      emit('change', { props: ['x', 'y'], auto: state.autoKey, keyed: result === 'key', wasAnimated });
      if (result === 'key') {
        flash((wasAnimated ? 'Position is animated, so the move set a key' : 'Auto Key started a Position track') + ' at frame ' + state.frame + '.');
      }
    }
    render();
  });

  // ---------- Timeline pointer ----------

  graph.addEventListener('pointerdown', (event) => {
    root.focus({ preventScroll: true });
    event.preventDefault();
    const p = toSvg(graph, event);
    const target = event.target;
    try {
      graph.setPointerCapture(event.pointerId);
    } catch (error) {
      // The drag still works without capture.
    }

    if (target.dataset.tangent) {
      setPlaying(false);
      drag = { kind: 'tangent', key: state.channel, frame: +target.dataset.frame, side: +target.dataset.tangent, range: valueRange(state.channel) };
      return;
    }

    if (target.dataset.key || target.dataset.summary !== undefined) {
      setPlaying(false);
      let picked;
      if (target.dataset.key) {
        picked = [{ key: target.dataset.key, frame: +target.dataset.frame }];
      } else {
        const f = +target.dataset.summary;
        picked = PROPS.filter((pr) => keyAt(pr.key, f)).map((pr) => ({ key: pr.key, frame: f }));
      }
      const already = picked.every((s) => isSelectedKey(s.key, s.frame));
      if (event.shiftKey) {
        state.selectedKeys = already
          ? state.selectedKeys.filter((s) => !picked.some((q) => q.key === s.key && q.frame === s.frame))
          : state.selectedKeys.concat(picked);
      } else if (!already) {
        state.selectedKeys = picked;
      }
      const fcurve = Boolean(target.dataset.fcurve);
      drag = {
        kind: fcurve ? 'fkey' : 'dkey',
        startFrame: xFrame(p.x),
        startY: p.y,
        offset: 0,
        originals: state.selectedKeys.map((s) => {
          const ref = keyAt(s.key, s.frame);
          return { ...s, value: ref.value, ref };
        }),
        range: fcurve ? valueRange(state.channel) : null,
      };
      emit('select-key', { count: state.selectedKeys.length });
      render();
      return;
    }

    // Ctrl-click on a Dope Sheet row inserts a key there.
    if (target.dataset.row && (event.ctrlKey || event.metaKey)) {
      const key = target.dataset.row;
      const frame = Math.max(0, Math.min(END, Math.round(xFrame(p.x))));
      setKey(key, frame, evaluate(key, frame), false);
      state.selectedKeys = [{ key, frame }];
      render();
      return;
    }

    // Anywhere else: the ruler scrubs; an empty spot clears the key selection and scrubs too.
    setPlaying(false);
    if (!target.dataset.ruler) {
      state.selectedKeys = [];
    }
    drag = { kind: 'time' };
    setFrame(xFrame(p.x), true);
    render();
  });

  graph.addEventListener('pointermove', (event) => {
    if (!drag) {
      return;
    }
    const p = toSvg(graph, event);
    if (drag.kind === 'time') {
      const before = state.frame;
      setFrame(xFrame(p.x), false);
      if (state.frame !== before) {
        drag.moved = true;
        renderLive();
      }
    } else if (drag.kind === 'dkey' || drag.kind === 'fkey') {
      moveKeys(drag, p, event.shiftKey);
    } else if (drag.kind === 'tangent') {
      const keys = track(drag.key);
      const k = keys.find((q) => q.frame === drag.frame);
      if (!k) {
        return;
      }
      const map = curveMap(drag.key);
      const dxFrames = xFrame(p.x) - k.frame;
      const dv = map.v(p.y) - k.value;
      if (Math.abs(dxFrames) > 0.2) {
        k.slope = dv / dxFrames;
        k.interp = 'spline';
        drag.moved = true;
        renderLive();
      }
    }
  });

  // Moves the dragged keys: in time on whole frames, and in the F-Curve editor
  // also in value. Shift keeps F-curve keys on their frames.
  function moveKeys(d, p, shift) {
    let df = Math.round(xFrame(p.x) - d.startFrame);
    const lo = Math.min(...d.originals.map((o) => o.frame));
    const hi = Math.max(...d.originals.map((o) => o.frame));
    df = Math.max(-lo, Math.min(END - hi, df));
    let dv = 0;
    if (d.kind === 'fkey') {
      const map = curveMap(state.channel);
      dv = map.v(p.y) - map.v(d.startY);
      if (shift) {
        df = 0;
      }
    }
    // A key cannot land on a frame that already holds another key of its track.
    const refs = d.originals.map((o) => o.ref);
    for (const o of d.originals) {
      if (track(o.key).some((k) => !refs.includes(k) && k.frame === o.frame + df)) {
        return;
      }
    }
    d.originals.forEach((o) => {
      o.ref.frame = o.frame + df;
      if (d.kind === 'fkey') {
        const pr = propOf(o.key);
        o.ref.value = Math.min(pr.max, Math.max(pr.min, o.value + dv));
      }
    });
    new Set(d.originals.map((o) => o.key)).forEach((key) => track(key).sort((a, b) => a.frame - b.frame));
    state.selectedKeys = d.originals.map((o) => ({ key: o.key, frame: o.ref.frame }));
    if (df !== 0 || Math.abs(dv) > 1e-6) {
      d.moved = true;
    }
    d.df = df;
    d.dv = dv;
    renderLive();
  }

  graph.addEventListener('pointerup', () => {
    if (!drag) {
      return;
    }
    const d = drag;
    drag = null;
    if (d.kind === 'dkey' && d.moved && d.df) {
      emit('retime', { by: d.df });
      flash('Moved ' + d.originals.length + ' key' + (d.originals.length > 1 ? 's' : '') + ' by ' + (d.df > 0 ? '+' : '') + d.df + ' frames.');
    } else if (d.kind === 'fkey' && d.moved) {
      emit('fcurve-key', { dv: d.dv || 0, df: d.df || 0 });
    } else if (d.kind === 'tangent' && d.moved) {
      emit('tangent', {});
    } else if (d.kind === 'time' && d.moved) {
      emit('scrub', { frame: state.frame });
    }
    render();
  });

  channels.addEventListener('click', (e) => {
    const b = e.target.closest('[data-channel]');
    if (b) {
      state.channel = b.dataset.channel;
      state.selectedKeys = state.selectedKeys.filter((s) => s.key === state.channel);
      emit('channel', { key: state.channel });
      render();
    }
  });

  keybar.addEventListener('click', (e) => {
    const interp = e.target.closest('[data-interp]');
    if (interp) {
      selectedKeyObjects().forEach((k) => {
        k.interp = interp.dataset.interp;
      });
      emit('interp', { interp: interp.dataset.interp });
      flash(interp.dataset.interp === 'step' ? 'Step: the value holds, then jumps at the next key.'
        : interp.dataset.interp === 'linear' ? 'Linear: an even speed with no easing.'
          : 'Spline: smooth, with tangent handles.');
      render();
      return;
    }
    const action = e.target.closest('[data-action]');
    if (action && action.dataset.action === 'delete') {
      deleteSelectedKeys();
    } else if (action && action.dataset.action === 'flat') {
      easyEase();
    }
  });

  // ---------- Attributes ----------

  attr.addEventListener('contextmenu', (e) => {
    const num = e.target.closest('.fd-num[data-target]');
    if (!num) {
      return;
    }
    e.preventDefault();
    setPlaying(false);
    openMenu(num.dataset.target, e.clientX, e.clientY);
  });

  attr.addEventListener('pointerdown', (e) => {
    const num = e.target.closest('.fd-num[data-target]');
    if (!num) {
      return;
    }
    if (e.button !== 0) {
      return;
    }
    e.preventDefault();
    setPlaying(false);
    root.focus({ preventScroll: true });
    const key = num.dataset.target;
    if (e.altKey) {
      // Alt-click keys this one value.
      setKey(key, state.frame, value(key), false);
      emit('altkey', { prop: key });
      flash('Key set: ' + propOf(key).label + ' at frame ' + state.frame + '.');
      render();
      return;
    }
    drag = { kind: 'scrub', key, startX: e.clientX, start: value(key), min: +num.dataset.min, max: +num.dataset.max };
    num.setPointerCapture(e.pointerId);
  });

  attr.addEventListener('pointermove', (e) => {
    if (!drag || drag.kind !== 'scrub') {
      return;
    }
    const step = drag.key === 'x' || drag.key === 'y' ? 1 : (drag.max - drag.min) / 400;
    change(drag.key, drag.start + (e.clientX - drag.startX) * step, false);
    drag.moved = true;
    const shown = attr.querySelector(`.fd-num[data-target="${drag.key}"] .fd-num-value`);
    if (shown) {
      shown.textContent = fmt(propOf(drag.key), value(drag.key));
    }
    renderCanvas();
    renderTimeline();
    applyHighlights();
  });

  attr.addEventListener('pointerup', () => {
    if (drag && drag.kind === 'scrub') {
      const d = drag;
      drag = null;
      if (d.moved) {
        const wasAnimated = animated(d.key);
        const result = change(d.key, value(d.key), true);
        emit('change', { props: [d.key], auto: state.autoKey, keyed: result === 'key', wasAnimated });
      }
      render();
    }
  });

  // Buttons the demo redraws lose focus with them; keep the keyboard in the
  // demo so its shortcuts still work after a click.
  root.addEventListener('click', () => {
    if (!root.contains(document.activeElement)) {
      root.focus({ preventScroll: true });
    }
  });

  // ---------- Lesson highlights ----------

  let highlights = [];

  function applyHighlights() {
    root.querySelectorAll('.hl').forEach((node) => node.classList.remove('hl'));
    for (const selector of highlights) {
      root.querySelectorAll(selector).forEach((node) => node.classList.add('hl'));
    }
  }

  function setHighlight(selectors) {
    highlights = selectors || [];
    applyHighlights();
  }

  // The graph is drawn to its pixel size; redraw it when that changes.
  new ResizeObserver(() => {
    renderTimeline();
    applyHighlights();
  }).observe(graph);

  render();
  return { render, setHighlight };
};

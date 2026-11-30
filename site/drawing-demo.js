// Drawing tools demo: a small Vecto-like editor for the Drawing tools tutorial.
//
// createDrawingDemo(root, { onEvent }) builds the editor inside `root` and reports
// what the reader does through onEvent(name, details), so lessons can tick
// themselves off. The tools follow Vecto's: the rail order and hotkeys, the
// status-bar hints, the Pencil, Blob Brush, Knife, Twirl and Shape Builder option
// bars, and the click, drag and modifier behaviour of each tool. Results are kept
// simple: Shape Builder results and cuts are drawn with clip paths and masks
// rather than rebuilt as new curves.

window.createDrawingDemo = function createDrawingDemo(root, options = {}) {
  const emit = options.onEvent || (() => {});
  const SVGNS = 'http://www.w3.org/2000/svg';
  const W = 960;
  const H = 540;
  const INK = '#17131F';
  const PALETTE = ['#4C8DFF', '#5B8DEF', '#FF4A1C', '#FFB23E', '#2FBF71', '#7C5CFF', '#17131F'];
  const K = 0.5523;

  // Rail order, names, hotkeys and status-bar hints as in Vecto (tool_rail.cpp,
  // hotkey_defaults.cpp, tool_hints.cpp). Tools this tutorial does not cover are
  // left out of the rail.
  const TOOLS = {
    move: { name: 'Move / Select', key: 'V', hints: [['LMB', 'Select · drag to move'], ['Shift', 'Add']] },
    node: { name: 'Node', key: 'A', hints: [['LMB', 'Select · drag point or segment'], ['Shift', 'Add'], ['Alt', 'Break handles'], ['Del', 'Delete point'], ['Arrows', 'Nudge (Shift ×10)']] },
    corner: { name: 'Corner', key: '', hints: [['LMB', 'Drag a corner to round it'], ['Del', 'Remove rounding'], ['Esc', 'Move tool']] },
    pen: { name: 'Pen', key: 'P', hints: [['LMB', 'Add point · drag for handles'], ['Shift', '90° from last point'], ['Ctrl', 'Snap angle'], ['Ctrl+LMB', 'Delete point'], ['Backspace', 'Undo last point'], ['Esc', 'Finish path']] },
    pencil: { name: 'Pencil', key: 'N', hints: [['LMB', 'Draw'], ['Esc', 'Cancel']] },
    width: { name: 'Stroke Width', key: 'Shift+W', hints: [['LMB', 'Drag a curve to set width'], ['Alt', 'One side'], ['Shift', 'Lock position'], ['Del', 'Delete width point'], ['Esc', 'Cancel']] },
    builder: { name: 'Shape Builder', key: 'Shift+M', hints: [['LMB', 'Paint regions'], ['Alt', 'Remove paint'], ['Shift+LMB', 'Add source curve'], ['RMB', 'Confirm'], ['Esc', 'Cancel']] },
    shape: { name: 'Shapes', key: 'U', hints: [['LMB', 'Drag to draw'], ['Shift', 'Square · 45° lines'], ['Alt', 'From center'], ['Esc', 'Cancel']] },
    blend: { name: 'Blend', key: 'W', hints: [['LMB', 'Pick source A, then source B'], ['RMB', 'Cancel']] },
    blob: { name: 'Blob Brush', key: 'Shift+B', hints: [['LMB', 'Paint'], ['Ctrl', 'Erase'], ['Shift', 'Smooth'], ['Alt', 'Drag to resize brush'], ['Esc', 'Cancel']] },
    knife: { name: 'Knife', key: 'Shift+K', hints: [['LMB', 'Drag across selected artwork to cut'], ['Esc', 'Cancel']] },
    twirl: { name: 'Twirl', key: '', hints: [['LMB', 'Hold over curves to twirl'], ['Ctrl', 'Reverse'], ['Alt', 'Drag to resize brush'], ['Esc', 'Cancel']] },
  };
  const SHAPES = { rect: 'Rectangle', circle: 'Circle', polygon: 'Polygon', star: 'Star' };

  // ---------- Layout ----------

  root.classList.add('fd', 'dd');
  root.tabIndex = 0;
  root.setAttribute('role', 'application');
  root.setAttribute('aria-label', 'Drawing tools demo. Click inside so your keyboard shortcuts work there.');
  root.innerHTML = `
    <div class="dd-rail">
      ${railButton('move')}${railButton('node')}${railButton('corner')}
      <span class="dd-sep"></span>
      ${railButton('pen')}${railButton('pencil')}${railButton('width')}${railButton('builder')}
      <div class="dd-fly-host" data-fly="shape">
        <button type="button" class="dd-tool dd-has-fly" data-tool="shape" title="Shapes (U) · hover to choose another shape"></button>
        <div class="dd-fly" role="menu">
          ${Object.entries(SHAPES).map(([k, n]) => `<button type="button" data-shape="${k}">${icon(k)}<span>${n}</span></button>`).join('')}
        </div>
      </div>
      <span class="dd-sep"></span>
      ${railButton('blend')}
      <div class="dd-fly-host" data-fly="blob">
        <button type="button" class="dd-tool dd-has-fly" data-tool="blobfly"></button>
        <div class="dd-fly" role="menu">
          <button type="button" data-pick="blob">${icon('blob')}<span>Blob Brush</span><kbd>Shift+B</kbd></button>
          <button type="button" data-pick="knife">${icon('knife')}<span>Knife</span><kbd>Shift+K</kbd></button>
          <button type="button" data-pick="twirl">${icon('twirl')}<span>Twirl</span></button>
        </div>
      </div>
    </div>
    <div class="fd-main">
      <div class="fd-toolbar dd-bar"></div>
      <svg class="fd-svg dd-svg" viewBox="-20 -20 1000 580" preserveAspectRatio="xMidYMid meet"></svg>
      <div class="fd-status dd-status"></div>
    </div>
    <div class="fd-side">
      <div class="fd-title">Object Manager</div>
      <div class="fd-tree dd-tree" role="tree"></div>
      <div class="fd-title">Attributes</div>
      <div class="fd-attr dd-attr"></div>
    </div>`;

  const $ = (s) => root.querySelector(s);
  const svg = $('.dd-svg');
  const bar = $('.dd-bar');
  const status = $('.dd-status');
  const tree = $('.dd-tree');
  const attr = $('.dd-attr');

  function railButton(t) {
    const k = TOOLS[t].key;
    return `<button type="button" class="dd-tool" data-tool="${t}" title="${TOOLS[t].name}${k ? ' (' + k + ')' : ''}">${icon(t)}</button>`;
  }

  function icon(name) {
    const s = 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';
    const paths = {
      move: '<path d="M5 3l12 6-5 1.6L10 16z" fill="currentColor"/>',
      node: `<path d="M5 3l9 5-4 1.4L8.6 14z" ${s}/><rect x="12" y="12" width="5" height="5" fill="currentColor"/>`,
      corner: `<path d="M4 16V9a5 5 0 0 1 5-5h7" ${s}/><circle cx="6.5" cy="6.5" r="1.6" fill="currentColor"/>`,
      pen: `<path d="M10 2.5l5 7-5 8-5-8z" ${s}/><circle cx="10" cy="10" r="1.4" fill="currentColor"/>`,
      pencil: `<path d="M4 16l1-4 8.5-8.5 3 3L8 15z" ${s}/>`,
      width: `<path d="M3 13c3-7 7 2 14-5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>`,
      builder: `<circle cx="8" cy="10" r="5" ${s}/><circle cx="12.5" cy="10" r="5" ${s}/><path d="M10.25 5.6a5 5 0 0 1 0 8.8a5 5 0 0 1 0-8.8z" fill="currentColor"/>`,
      rect: `<rect x="3.5" y="5.5" width="13" height="9" rx="1" ${s}/>`,
      circle: `<circle cx="10" cy="10" r="6.2" ${s}/>`,
      polygon: `<path d="M10 3.2l6.5 4.7-2.5 7.6H6l-2.5-7.6z" ${s}/>`,
      star: `<path d="M10 3l2.1 4.4 4.8.6-3.5 3.3.9 4.8L10 13.8 5.7 16.1l.9-4.8L3.1 8l4.8-.6z" ${s}/>`,
      blend: `<circle cx="5" cy="10" r="3" fill="currentColor"/><circle cx="10" cy="10" r="2.4" fill="currentColor" opacity=".65"/><circle cx="15" cy="10" r="1.8" fill="currentColor" opacity=".4"/>`,
      blob: '<path d="M4 12c0-4 4-7 7-6s5 4 4 7-5 4-8 3-3-2-3-4z" fill="currentColor"/>',
      knife: `<path d="M3 15L15 3c1.5 2 1 5-2 8l-4 4z" ${s}/>`,
      twirl: `<path d="M10 10a1.5 1.5 0 0 1 3 0a3 3 0 0 1-6 0a4.5 4.5 0 0 1 9 0a6 6 0 0 1-12 0" ${s}/>`,
    };
    return `<svg class="fd-icon" viewBox="0 0 20 20" aria-hidden="true">${paths[name]}</svg>`;
  }

  // ---------- State ----------

  let objects;
  let order;
  let nextId;
  let selection;
  let tool = 'move';
  let shapeKind = 'rect';
  let blobPick = 'blob';
  let gesture = null;
  let pen = null; // { id } of the path being drawn
  let pointSel = []; // Node tool: [{ id, ci, i }]
  let knotSel = null; // Stroke Width: { id, k }
  let builder = null;
  let blendPick = null;
  let hover = null;
  const undoStack = [];
  const opts = {
    pencil: { stab: true, mode: 'rope', lazy: 12, smooth: 50, close: false },
    blob: { size: 20, color: '#4C8DFF', lock: false, pressure: true },
    knife: { width: 10 },
    twirl: { size: 100, rate: 360 },
    builder: { mode: 'intersect' },
  };
  let message = '';
  let messageTimer = 0;

  const pt = (x, y) => ({ x, y, hi: null, ho: null, r: 0 });

  function reset() {
    objects = {};
    order = [];
    nextId = 1;
    selection = [];
    pen = null;
    pointSel = [];
    knotSel = null;
    builder = null;
    blendPick = null;
    const curve = add({ kind: 'path', name: 'Curve', fill: null, stroke: INK, sw: 6, contours: [{ closed: false, pts: [
      { ...pt(110, 170), ho: { x: 170, y: 80 } },
      { ...pt(260, 170), hi: { x: 200, y: 260 }, ho: { x: 320, y: 80 } },
      { ...pt(400, 170), hi: { x: 340, y: 260 } },
    ] }] });
    add(shapeObject('rect', { x: 520, y: 220, w: 200, h: 150 }, '#5B8DEF'));
    add(shapeObject('circle', { x: 640, y: 130, w: 180, h: 180 }, '#FFB23E'));
    return curve;
  }

  function add(props, index) {
    const id = 'o' + nextId++;
    objects[id] = { id, erases: [], holes: [], widths: [], parent: null, ...props };
    order.splice(index === undefined ? order.length : index, 0, id);
    return id;
  }

  function remove(id) {
    const i = order.indexOf(id);
    if (i >= 0) {
      order.splice(i, 1);
    }
    delete objects[id];
    selection = selection.filter((s) => s !== id);
  }

  function shapeObject(kind, b, fill) {
    const { x, y, w, h } = b;
    const cx = x + w / 2;
    const cy = y + h / 2;
    let pts;
    if (kind === 'rect') {
      pts = [pt(x, y), pt(x + w, y), pt(x + w, y + h), pt(x, y + h)];
    } else if (kind === 'circle') {
      const rx = w / 2;
      const ry = h / 2;
      pts = [
        { ...pt(cx, y), hi: { x: cx - rx * K, y }, ho: { x: cx + rx * K, y } },
        { ...pt(x + w, cy), hi: { x: x + w, y: cy - ry * K }, ho: { x: x + w, y: cy + ry * K } },
        { ...pt(cx, y + h), hi: { x: cx + rx * K, y: y + h }, ho: { x: cx - rx * K, y: y + h } },
        { ...pt(x, cy), hi: { x, y: cy + ry * K }, ho: { x, y: cy - ry * K } },
      ];
    } else {
      const n = kind === 'star' ? 10 : 6;
      pts = [];
      for (let i = 0; i < n; i += 1) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / n;
        const r = kind === 'star' && i % 2 ? 0.21 : 0.5;
        pts.push(pt(cx + Math.cos(a) * r * w, cy + Math.sin(a) * r * h));
      }
    }
    return { kind: 'path', name: SHAPES[kind], fill, stroke: null, sw: 0, contours: [{ closed: true, pts }] };
  }

  function snapshot() {
    undoStack.push(JSON.stringify({ objects, order, nextId, selection }));
    if (undoStack.length > 60) {
      undoStack.shift();
    }
  }

  function undo() {
    const s = undoStack.pop();
    if (!s) {
      return;
    }
    ({ objects, order, nextId, selection } = JSON.parse(s));
    pen = null;
    pointSel = [];
    knotSel = null;
    builder = null;
    if (tool === 'builder') {
      startBuilder();
    }
    flash('Undo');
    render();
  }

  // ---------- Geometry ----------

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const lerp = (a, b, t) => a + (b - a) * t;

  function segments(c) {
    const n = c.pts.length;
    const out = [];
    const count = c.closed ? n : n - 1;
    for (let i = 0; i < count; i += 1) {
      const a = c.pts[i];
      const b = c.pts[(i + 1) % n];
      out.push({ i, a, b, c1: a.ho || a, c2: b.hi || b });
    }
    return out;
  }

  function bez(s, t) {
    const u = 1 - t;
    return {
      x: u * u * u * s.a.x + 3 * u * u * t * s.c1.x + 3 * u * t * t * s.c2.x + t * t * t * s.b.x,
      y: u * u * u * s.a.y + 3 * u * u * t * s.c1.y + 3 * u * t * t * s.c2.y + t * t * t * s.b.y,
    };
  }

  function flatten(c, steps = 20) {
    const out = [];
    for (const s of segments(c)) {
      const straight = !s.a.ho && !s.b.hi;
      const n = straight ? 1 : steps;
      for (let k = 0; k < n; k += 1) {
        out.push(bez(s, k / n));
      }
    }
    if (!c.closed && c.pts.length) {
      out.push({ x: c.pts[c.pts.length - 1].x, y: c.pts[c.pts.length - 1].y });
    }
    if (c.pts.length === 1) {
      out.push({ x: c.pts[0].x, y: c.pts[0].y });
    }
    return out;
  }

  // Path data, with rounded corners from the Corner tool.
  function contourD(c) {
    const p = c.pts;
    const n = p.length;
    if (!n) {
      return '';
    }
    const rounded = (i) => {
      const a = p[i];
      if (!a.r || a.hi || a.ho || (!c.closed && (i === 0 || i === n - 1))) {
        return null;
      }
      const prev = p[(i - 1 + n) % n];
      const next = p[(i + 1) % n];
      const r = Math.min(a.r, dist(a, prev) / 2, dist(a, next) / 2);
      const toward = (q) => ({ x: a.x + ((q.x - a.x) * r) / dist(a, q), y: a.y + ((q.y - a.y) * r) / dist(a, q) });
      return { inP: toward(prev), outP: toward(next) };
    };
    const f = (q) => q.x.toFixed(1) + ' ' + q.y.toFixed(1);
    const r0 = rounded(0);
    let d = 'M' + f(r0 ? r0.outP : p[0]);
    for (const s of segments(c)) {
      const j = (s.i + 1) % n;
      const rj = rounded(j);
      if (!s.a.ho && !s.b.hi) {
        d += 'L' + f(rj ? rj.inP : s.b);
      } else {
        d += 'C' + f(s.c1) + ' ' + f(s.c2) + ' ' + f(s.b);
      }
      if (rj && (j !== 0 || c.closed)) {
        d += 'Q' + f(s.b) + ' ' + f(rj.outP);
      }
    }
    return d + (c.closed ? 'Z' : '');
  }

  const polyD = (pts, close) => pts.length ? 'M' + pts.map((q) => q.x.toFixed(1) + ' ' + q.y.toFixed(1)).join('L') + (close ? 'Z' : '') : '';

  function inside(polys, p) {
    let wind = 0;
    for (const poly of polys) {
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
        const a = poly[j];
        const b = poly[i];
        if (a.y <= p.y) {
          if (b.y > p.y && (b.x - a.x) * (p.y - a.y) - (p.x - a.x) * (b.y - a.y) > 0) {
            wind += 1;
          }
        } else if (b.y <= p.y && (b.x - a.x) * (p.y - a.y) - (p.x - a.x) * (b.y - a.y) < 0) {
          wind -= 1;
        }
      }
    }
    return wind !== 0;
  }

  function nearestOnPoly(poly, p, closed) {
    let best = { d: Infinity, q: null, i: 0, u: 0 };
    const n = closed ? poly.length : poly.length - 1;
    for (let i = 0; i < n; i += 1) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const l2 = dx * dx + dy * dy || 1;
      const u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
      const q = { x: a.x + dx * u, y: a.y + dy * u };
      const d = dist(p, q);
      if (d < best.d) {
        best = { d, q, i, u };
      }
    }
    return best;
  }

  function pathPolys(o) {
    return o.contours.map((c) => flatten(c));
  }

  function eachPoint(o, fn) {
    if (o.kind === 'path' || o.kind === 'blob') {
      for (const c of o.contours || []) {
        for (const q of c.pts) {
          fn(q);
          if (q.hi) fn(q.hi);
          if (q.ho) fn(q.ho);
        }
      }
    }
    if (o.kind === 'blob') {
      o.strokes.forEach((s) => s.pts.forEach(fn));
    }
    if (o.kind === 'region') {
      o.def.shapes.forEach((sh) => sh.forEach((poly) => poly.forEach(fn)));
    }
    o.erases.forEach((s) => s.pts.forEach(fn));
    o.holes.forEach((h) => h.shapes.forEach((sh) => sh.forEach((poly) => poly.forEach(fn))));
    if (o.kind === 'blend') {
      o.sources.forEach((id) => eachPoint(objects[id], fn));
    }
  }

  function translate(o, dx, dy) {
    eachPoint(o, (q) => {
      q.x += dx;
      q.y += dy;
    });
  }

  function bbox(o) {
    let b = null;
    const grow = (q) => {
      b = b ? { x0: Math.min(b.x0, q.x), y0: Math.min(b.y0, q.y), x1: Math.max(b.x1, q.x), y1: Math.max(b.y1, q.y) } : { x0: q.x, y0: q.y, x1: q.x, y1: q.y };
    };
    if (o.kind === 'path') {
      pathPolys(o).forEach((poly) => poly.forEach(grow));
    } else if (o.kind === 'blob') {
      (o.contours || []).forEach((c) => flatten(c).forEach(grow));
      o.strokes.forEach((s) => s.pts.forEach((q) => {
        grow({ x: q.x - s.w / 2, y: q.y - s.w / 2 });
        grow({ x: q.x + s.w / 2, y: q.y + s.w / 2 });
      }));
    } else if (o.kind === 'region') {
      o.def.shapes.forEach((sh) => sh.forEach((poly) => poly.forEach(grow)));
    } else if (o.kind === 'blend') {
      o.sources.forEach((id) => {
        const s = bbox(objects[id]);
        if (s) {
          grow({ x: s.x0, y: s.y0 });
          grow({ x: s.x1, y: s.y1 });
        }
      });
    }
    return b;
  }

  // Resample a polyline to n points evenly by length.
  function resample(poly, n, closed) {
    const pts = closed ? [...poly, poly[0]] : poly;
    const acc = [0];
    for (let i = 1; i < pts.length; i += 1) {
      acc.push(acc[i - 1] + dist(pts[i - 1], pts[i]));
    }
    const total = acc[acc.length - 1] || 1;
    const out = [];
    let j = 1;
    const count = closed ? n : n - 1;
    for (let k = 0; k <= count; k += 1) {
      if (closed && k === n) break;
      const target = (k / count) * total;
      while (j < acc.length - 1 && acc[j] < target) j += 1;
      const seg = acc[j] - acc[j - 1] || 1;
      const u = Math.max(0, Math.min(1, (target - acc[j - 1]) / seg));
      out.push({ x: lerp(pts[j - 1].x, pts[j].x, u), y: lerp(pts[j - 1].y, pts[j].y, u) });
    }
    return out;
  }

  // ---------- Paint helpers ----------

  function hexRgb(h) {
    const v = parseInt(h.slice(1), 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }

  function mixColor(a, b, t) {
    if (!a || !b) {
      return t < 0.5 ? a : b;
    }
    const x = hexRgb(a);
    const y = hexRgb(b);
    return '#' + x.map((c, i) => Math.round(lerp(c, y[i], t)).toString(16).padStart(2, '0')).join('');
  }

  // ---------- Rendering ----------

  let uid = 0;

  function el(name, attrs, parent) {
    const node = document.createElementNS(SVGNS, name);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) {
        node.setAttribute(k, v);
      }
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  // A region: the area inside every source in `sig` and outside the rest.
  function drawRegion(def, sig, fill, parent, defs, attrs = {}) {
    let g = parent;
    def.shapes.forEach((sh, i) => {
      if (sig & (1 << i)) {
        const id = 'dc' + uid++;
        const clip = el('clipPath', { id }, defs);
        el('path', { d: sh.map((p) => polyD(p, true)).join(''), 'clip-rule': 'nonzero' }, clip);
        g = el('g', { 'clip-path': `url(#${id})` }, g);
      }
    });
    const others = def.shapes.filter((sh, i) => !(sig & (1 << i)));
    let target = g;
    if (others.length) {
      const id = 'dm' + uid++;
      const mask = el('mask', { id, maskUnits: 'userSpaceOnUse', x: -500, y: -500, width: 2000, height: 1600 }, defs);
      el('rect', { x: -500, y: -500, width: 2000, height: 1600, fill: '#fff' }, mask);
      others.forEach((sh) => el('path', { d: sh.map((p) => polyD(p, true)).join(''), fill: '#000' }, mask));
      target = el('g', { mask: `url(#${id})` }, g);
    }
    el('rect', { x: -500, y: -500, width: 2000, height: 1600, fill, ...attrs }, target);
  }

  function cutMask(o, defs) {
    if (!o.erases.length && !o.holes.length) {
      return null;
    }
    const id = 'dk' + uid++;
    const mask = el('mask', { id, maskUnits: 'userSpaceOnUse', x: -500, y: -500, width: 2000, height: 1600 }, defs);
    el('rect', { x: -500, y: -500, width: 2000, height: 1600, fill: '#fff' }, mask);
    for (const e of o.erases) {
      el('path', { d: polyD(e.pts), fill: 'none', stroke: '#000', 'stroke-width': Math.max(1.2, e.w), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, mask);
    }
    for (const h of o.holes) {
      h.sigs.forEach((sig) => drawRegion(h, sig, '#000', mask, defs));
    }
    return `url(#${id})`;
  }

  // Stroke Width: width at t (0..1 along the curve) for each side.
  function widthAt(o, t) {
    const base = o.sw / 2;
    const ks = [...o.widths].sort((a, b) => a.t - b.t);
    const pts = [{ t: 0, l: base, r: base }, ...ks, { t: 1, l: base, r: base }];
    for (let i = 1; i < pts.length; i += 1) {
      if (t <= pts[i].t) {
        const a = pts[i - 1];
        const b = pts[i];
        const u = b.t - a.t > 1e-6 ? (t - a.t) / (b.t - a.t) : 1;
        const s = u * u * (3 - 2 * u);
        return { l: lerp(a.l, b.l, s), r: lerp(a.r, b.r, s) };
      }
    }
    return { l: base, r: base };
  }

  function curveFrames(c, n = 160) {
    const poly = resample(flatten(c, 30), n, c.closed);
    return poly.map((q, i) => {
      const a = poly[Math.max(0, i - 1)] || q;
      const b = poly[Math.min(poly.length - 1, i + 1)] || q;
      const pa = c.closed ? poly[(i - 1 + poly.length) % poly.length] : a;
      const pb = c.closed ? poly[(i + 1) % poly.length] : b;
      const tx = pb.x - pa.x;
      const ty = pb.y - pa.y;
      const l = Math.hypot(tx, ty) || 1;
      return { x: q.x, y: q.y, nx: -ty / l, ny: tx / l, t: c.closed ? i / poly.length : i / (poly.length - 1) };
    });
  }

  function variableStrokeD(o, c) {
    const fr = curveFrames(c);
    const left = fr.map((f) => {
      const w = widthAt(o, f.t);
      return { x: f.x + f.nx * w.l, y: f.y + f.ny * w.l };
    });
    const right = fr.map((f) => {
      const w = widthAt(o, f.t);
      return { x: f.x - f.nx * w.r, y: f.y - f.ny * w.r };
    });
    return c.closed ? polyD(left, true) + polyD(right.reverse(), true) : polyD([...left, ...right.reverse()], true);
  }

  function drawObject(o, parent, defs, idAttr) {
    const mask = cutMask(o, defs);
    const g = el('g', { mask, 'data-id': idAttr || o.id, class: 'dd-obj' }, parent);
    if (o.kind === 'path') {
      const d = o.contours.map(contourD).join('');
      if (o.fill) {
        el('path', { d, fill: o.fill, 'fill-rule': 'nonzero' }, g);
      }
      if (o.stroke && o.sw > 0) {
        if (o.widths.length) {
          o.contours.forEach((c) => el('path', { d: variableStrokeD(o, c), fill: o.stroke, 'fill-rule': 'evenodd' }, g));
        } else {
          el('path', { d, fill: 'none', stroke: o.stroke, 'stroke-width': o.sw, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
        }
      }
      // A wide invisible stroke so thin curves are easy to pick.
      el('path', { d, fill: o.fill ? 'transparent' : 'none', stroke: 'transparent', 'stroke-width': 14, class: 'dd-hit' }, g);
    } else if (o.kind === 'blob') {
      (o.contours || []).forEach((c) => el('path', { d: contourD(c), fill: o.fill }, g));
      for (const s of o.strokes) {
        el('path', { d: polyD(s.pts.length > 1 ? s.pts : [s.pts[0], s.pts[0]]), fill: 'none', stroke: o.fill, 'stroke-width': s.w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      }
    } else if (o.kind === 'region') {
      o.def.sigs.forEach((sig) => drawRegion(o.def, sig, o.fill, g, defs));
    }
    return g;
  }

  function blendMembers(b) {
    const srcs = b.sources.map((id) => objects[id]).filter((o) => o && o.kind === 'path');
    const out = [];
    for (let k = 0; k < srcs.length - 1; k += 1) {
      const A = srcs[k];
      const B = srcs[k + 1];
      const ca = A.contours[0];
      const cb = B.contours[0];
      const closed = ca.closed && cb.closed;
      const N = 96;
      const pa = resample(flatten(ca, 24), N, closed);
      let pb = resample(flatten(cb, 24), N, closed);
      if (closed) {
        // Match the turning direction, then the start point.
        const area = (p) => p.reduce((s, q, i) => s + q.x * p[(i + 1) % p.length].y - p[(i + 1) % p.length].x * q.y, 0);
        if (Math.sign(area(pa)) !== Math.sign(area(pb))) pb = pb.reverse();
        const cA = centroid(pa);
        const cB = centroid(pb);
        let best = 0;
        let bestD = Infinity;
        for (let s = 0; s < N; s += 1) {
          let d = 0;
          for (let i = 0; i < N; i += 4) {
            const q = pb[(i + s) % N];
            d += (pa[i].x - cA.x - (q.x - cB.x)) ** 2 + (pa[i].y - cA.y - (q.y - cB.y)) ** 2;
          }
          if (d < bestD) {
            bestD = d;
            best = s;
          }
        }
        pb = pb.map((q, i) => pb[(i + best) % N]);
      }
      const gap = dist(centroid(pa), centroid(pb));
      let n = b.steps;
      if (b.spacing === 'distance') n = Math.max(0, Math.round(gap / Math.max(1, b.distance)) - 1);
      if (b.spacing === 'smooth') n = Math.min(160, Math.max(8, Math.round(gap / 2)));
      if (k === 0) out.push({ src: A });
      for (let i = 1; i <= n; i += 1) {
        const t = i / (n + 1);
        out.push({
          pts: pa.map((q, j) => ({ x: lerp(q.x, pb[j].x, t), y: lerp(q.y, pb[j].y, t) })),
          closed,
          fill: mixColor(A.fill, B.fill, t),
          stroke: mixColor(A.stroke, B.stroke, t),
          sw: lerp(A.stroke ? A.sw : 0, B.stroke ? B.sw : 0, t),
        });
      }
      out.push({ src: B });
    }
    return out;
  }

  function centroid(p) {
    const s = p.reduce((a, q) => ({ x: a.x + q.x, y: a.y + q.y }), { x: 0, y: 0 });
    return { x: s.x / p.length, y: s.y / p.length };
  }

  function renderCanvas() {
    uid = 0;
    svg.textContent = '';
    const defs = el('defs', {}, svg);
    el('rect', { x: 0, y: 0, width: W, height: H, class: 'fd-board' }, svg);
    const layer = el('g', {}, svg);
    for (const id of order) {
      const o = objects[id];
      if (o.kind === 'blend') {
        const g = el('g', { mask: cutMask(o, defs), 'data-blend': o.id }, layer);
        for (const m of blendMembers(o)) {
          if (m.src) {
            drawObject(m.src, g, defs);
          } else {
            const d = polyD(m.pts, m.closed);
            el('path', { d, fill: m.fill || 'none', stroke: m.stroke || 'none', 'stroke-width': m.sw, 'stroke-linejoin': 'round', 'data-id': o.id, class: 'dd-obj' }, g);
          }
        }
      } else {
        drawObject(o, layer, defs);
      }
    }
    renderOverlay(el('g', { class: 'dd-ov' }, svg), defs);
  }

  function scale() {
    const m = svg.getScreenCTM();
    return m ? m.a : 1;
  }

  function renderOverlay(ov, defs) {
    const s = scale();
    const px = (v) => v / s;
    // Selection boxes.
    if (['move', 'blob', 'knife', 'twirl', 'blend', 'builder'].includes(tool)) {
      for (const id of selection) {
        const o = objects[id];
        const b = o && bbox(o);
        if (b) {
          el('rect', { x: b.x0 - px(4), y: b.y0 - px(4), width: b.x1 - b.x0 + px(8), height: b.y1 - b.y0 + px(8), class: 'dd-selbox', 'stroke-width': px(1.5), 'stroke-dasharray': `${px(5)} ${px(4)}` }, ov);
        }
      }
    }
    // Anchors and handles for Pen and Node.
    if (tool === 'node' || tool === 'pen') {
      const ids = new Set(selection.filter((id) => objects[id] && objects[id].kind === 'path'));
      if (pen) ids.add(pen.id);
      for (const id of ids) {
        const o = objects[id];
        el('path', { d: o.contours.map(contourD).join(''), class: 'dd-outline', 'stroke-width': px(1.2) }, ov);
        o.contours.forEach((c, ci) => c.pts.forEach((q, i) => {
          const picked = pointSel.some((p) => p.id === id && p.ci === ci && p.i === i);
          if (tool === 'node' && (picked || pointSel.length === 0 || pointSel.some((p) => p.id === id))) {
            for (const h of ['hi', 'ho']) {
              if (q[h] && (picked || tool === 'node')) {
                el('line', { x1: q.x, y1: q.y, x2: q[h].x, y2: q[h].y, class: 'dd-hline', 'stroke-width': px(1) }, ov);
                el('circle', { cx: q[h].x, cy: q[h].y, r: px(4), class: 'dd-handle', 'stroke-width': px(1.2), 'data-handle': `${id}:${ci}:${i}:${h}` }, ov);
              }
            }
          }
          if (tool === 'pen' && pen && pen.id === id && pen.dragging && q[ 'ho' ] && i === c.pts.length - 1) {
            el('line', { x1: q.hi ? q.hi.x : q.x, y1: q.hi ? q.hi.y : q.y, x2: q.ho.x, y2: q.ho.y, class: 'dd-hline', 'stroke-width': px(1) }, ov);
          }
          el('rect', { x: q.x - px(4.5), y: q.y - px(4.5), width: px(9), height: px(9), class: 'dd-anchor' + (picked ? ' picked' : '') + (pen && pen.id === id && i === 0 ? ' first' : ''), 'stroke-width': px(1.2), 'data-anchor': `${id}:${ci}:${i}` }, ov);
        }));
      }
      if (pen && hover && pen.id && objects[pen.id]) {
        const c = objects[pen.id].contours[0];
        const last = c.pts[c.pts.length - 1];
        const target = penTarget(last, hover);
        el('line', { x1: last.x, y1: last.y, x2: target.x, y2: target.y, class: 'dd-rubber', 'stroke-width': px(1.2), 'stroke-dasharray': `${px(4)} ${px(3)}` }, ov);
      }
    }
    // Corner handles.
    if (tool === 'corner') {
      for (const id of selection) {
        const o = objects[id];
        if (!o || o.kind !== 'path') continue;
        o.contours.forEach((c, ci) => c.pts.forEach((q, i) => {
          const h = cornerHandle(c, i);
          if (h) {
            el('line', { x1: q.x, y1: q.y, x2: h.x, y2: h.y, class: 'dd-hline', 'stroke-width': px(1) }, ov);
            el('circle', { cx: h.x, cy: h.y, r: px(5), class: 'dd-corner', 'stroke-width': px(1.4), 'data-corner': `${id}:${ci}:${i}` }, ov);
          }
        }));
      }
    }
    // Stroke Width knots.
    if (tool === 'width') {
      for (const id of order) {
        const o = objects[id];
        if (o.kind !== 'path' || !o.stroke) continue;
        const c = o.contours[0];
        const fr = curveFrames(c);
        o.widths.forEach((k, ki) => {
          const f = fr[Math.min(fr.length - 1, Math.round(k.t * (c.closed ? fr.length : fr.length - 1)) % fr.length)];
          const a = { x: f.x + f.nx * k.l, y: f.y + f.ny * k.l };
          const b = { x: f.x - f.nx * k.r, y: f.y - f.ny * k.r };
          el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'dd-hline', 'stroke-width': px(1.2) }, ov);
          [a, b].forEach((q) => el('circle', { cx: q.x, cy: q.y, r: px(3.5), class: 'dd-handle', 'stroke-width': px(1.2) }, ov));
          const on = knotSel && knotSel.id === id && knotSel.k === ki;
          el('path', { d: `M${f.x} ${f.y - px(6)}L${f.x + px(6)} ${f.y}L${f.x} ${f.y + px(6)}L${f.x - px(6)} ${f.y}Z`, class: 'dd-knot' + (on ? ' picked' : ''), 'stroke-width': px(1.2) }, ov);
        });
      }
    }
    // Shape Builder regions.
    if (tool === 'builder' && builder) {
      builder.def.shapes.forEach((sh) => el('path', { d: sh.map((p) => polyD(p, true)).join(''), class: 'dd-source', 'stroke-width': px(1.5), 'stroke-dasharray': `${px(5)} ${px(3)}` }, ov));
      builder.painted.forEach((sig) => drawRegion(builder.def, sig, '#FF9A2E', ov, defs, { opacity: 0.55, class: 'dd-painted' }));
      if (builder.hover && !builder.painted.has(builder.hover)) {
        drawRegion(builder.def, builder.hover, '#FFE26A', ov, defs, { opacity: 0.45 });
      }
    }
    // Brush rings.
    if ((tool === 'blob' || tool === 'twirl') && hover) {
      const size = tool === 'blob' ? opts.blob.size : opts.twirl.size;
      const red = tool === 'blob' && gesture ? gesture.mode === 'erase' : hover.ctrl && tool === 'blob';
      el('circle', { cx: hover.x, cy: hover.y, r: size / 2, class: 'dd-ring' + (red ? ' erase' : '') + (hover.shift && tool === 'blob' ? ' smooth' : ''), 'stroke-width': px(1.4) }, ov);
    }
    // Live previews.
    if (gesture && gesture.preview) {
      const g = gesture;
      if (g.kind === 'pencil') {
        el('path', { d: polyD(g.drawn), fill: 'none', stroke: '#3B82F6', 'stroke-width': px(2), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, ov);
      } else if (g.kind === 'blob') {
        el('path', { d: polyD(g.pts.length > 1 ? g.pts : [g.pts[0], g.pts[0]]), fill: 'none', stroke: g.mode === 'erase' ? 'rgba(220,40,40,.45)' : opts.blob.color, 'stroke-width': opts.blob.size, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: g.mode === 'erase' ? 1 : 0.85 }, ov);
      } else if (g.kind === 'knife') {
        el('path', { d: polyD(g.pts), fill: 'none', class: 'dd-knife', 'stroke-width': px(1.6), 'stroke-dasharray': `${px(5)} ${px(3)}` }, ov);
      }
    }
    if (tool === 'blend' && blendPick) {
      const b = bbox(objects[blendPick]);
      if (b) el('rect', { x: b.x0 - px(6), y: b.y0 - px(6), width: b.x1 - b.x0 + px(12), height: b.y1 - b.y0 + px(12), class: 'dd-pickbox', 'stroke-width': px(2) }, ov);
    }
  }

  function cornerHandle(c, i) {
    const n = c.pts.length;
    const q = c.pts[i];
    if (q.hi || q.ho || n < 3 || (!c.closed && (i === 0 || i === n - 1))) return null;
    const prev = c.pts[(i - 1 + n) % n];
    const next = c.pts[(i + 1) % n];
    const ua = { x: (prev.x - q.x) / (dist(prev, q) || 1), y: (prev.y - q.y) / (dist(prev, q) || 1) };
    const ub = { x: (next.x - q.x) / (dist(next, q) || 1), y: (next.y - q.y) / (dist(next, q) || 1) };
    let u = { x: ua.x + ub.x, y: ua.y + ub.y };
    const l = Math.hypot(u.x, u.y);
    if (l < 1e-3) return null;
    u = { x: u.x / l, y: u.y / l };
    const off = 16 + q.r * 0.8;
    return { x: q.x + u.x * off, y: q.y + u.y * off, u, max: Math.min(dist(prev, q), dist(next, q)) / 2 };
  }

  function renderBar() {
    const t = TOOLS[tool];
    let html = `<span class="dd-bar-name">${t.name}</span>`;
    if (tool === 'pencil') {
      const o = opts.pencil;
      html += `<label class="dd-opt" data-opt="stab"><input type="checkbox" data-o="pencil.stab" ${o.stab ? 'checked' : ''}>Stabilizer</label>
        <select class="dd-sel" data-o="pencil.mode" data-opt="mode" aria-label="Stabilizer mode"><option value="rope" ${o.mode === 'rope' ? 'selected' : ''}>Rope</option><option value="window" ${o.mode === 'window' ? 'selected' : ''}>Window</option></select>
        <label class="dd-opt" data-opt="lazy">Lazy Radius<input type="number" min="0" max="60" data-o="pencil.lazy" value="${o.lazy}"><em>px</em></label>
        <label class="dd-opt" data-opt="smooth">Smoothness<input type="number" min="0" max="100" data-o="pencil.smooth" value="${o.smooth}"><em>%</em></label>
        <label class="dd-opt" data-opt="close"><input type="checkbox" data-o="pencil.close" ${o.close ? 'checked' : ''}>Close Path</label>`;
    } else if (tool === 'blob') {
      const o = opts.blob;
      html += `<label class="dd-opt" data-opt="size">Size<input type="number" min="2" max="120" data-o="blob.size" value="${o.size}"></label>
        <span class="dd-opt" data-opt="color">Color ${PALETTE.map((c) => `<button type="button" class="dd-swatch${c === o.color ? ' on' : ''}" data-color="${c}" style="background:${c}" aria-label="Brush color ${c}"></button>`).join('')}</span>
        <label class="dd-opt" data-opt="lock"><input type="checkbox" data-o="blob.lock" ${o.lock ? 'checked' : ''}>Lock to Selection</label>
        <label class="dd-opt" data-opt="pressure"><input type="checkbox" data-o="blob.pressure" ${o.pressure ? 'checked' : ''}>Pressure</label>`;
    } else if (tool === 'knife') {
      html += `<label class="dd-opt" data-opt="cut">Initial Cut Width<input type="number" min="0" max="60" data-o="knife.width" value="${opts.knife.width}"></label>`;
    } else if (tool === 'twirl') {
      html += `<label class="dd-opt" data-opt="tsize">Size<input type="number" min="10" max="300" data-o="twirl.size" value="${opts.twirl.size}"></label>
        <label class="dd-opt" data-opt="rate">Rate<input type="number" min="10" max="1440" data-o="twirl.rate" value="${opts.twirl.rate}"><em>°/s</em></label>`;
    } else if (tool === 'builder') {
      const modes = [['intersect', 'Intersect', 'Extract painted regions from the sources into one new shape'], ['create', 'Create', 'Keep the source curves and create one new shape from painted regions'], ['erase', 'Erase', 'Delete painted regions from the source curves']];
      html += modes.map(([k, n, tip]) => `<button type="button" class="dd-mode${opts.builder.mode === k ? ' on' : ''}" data-mode="${k}" title="${tip}">${n}</button>`).join('');
      const n = builder ? builder.sources.length : 0;
      html += `<span class="dd-summary">${n} source${n === 1 ? '' : 's'} · ${builder ? builder.painted.size : 0} painted</span>`;
    }
    html += '<span class="fd-spacer"></span><button type="button" class="dd-reset">Reset</button>';
    bar.innerHTML = html;
  }

  function renderStatus() {
    const t = TOOLS[tool];
    if (message) {
      status.innerHTML = `<span class="dd-msg"></span>`;
      status.firstChild.textContent = message;
      return;
    }
    status.innerHTML = `<b class="dd-status-name">${t.name}</b>` + t.hints.map(([k, v]) => `<span class="dd-hint"><kbd>${k}</kbd> ${v}</span>`).join('');
  }

  function flash(text) {
    message = text;
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => {
      message = '';
      renderStatus();
      applyHighlights();
    }, 3800);
    renderStatus();
  }

  const KIND_ICON = { path: 'pen', blob: 'blob', region: 'builder', blend: 'blend' };

  function renderTree() {
    const rows = [];
    const row = (o, depth) => {
      const icn = o.kind === 'path' && SHAPES[Object.keys(SHAPES).find((k) => SHAPES[k] === o.name)] ? Object.keys(SHAPES).find((k) => SHAPES[k] === o.name) : KIND_ICON[o.kind];
      const color = o.fill || o.stroke || '#888';
      rows.push(`<div class="fd-row${selection.includes(o.id) ? ' selected' : ''}" data-sel="${o.id}" style="padding-left:${10 + depth * 16}px" role="treeitem">${icon(icn)}<span class="dd-row-name"></span>${o.kind === 'blend' ? '' : `<span class="gd-swatch" style="background:${color}"></span>`}</div>`);
      if (o.kind === 'blend') {
        o.sources.forEach((id) => objects[id] && row(objects[id], depth + 1));
      }
    };
    [...order].reverse().forEach((id) => row(objects[id], 0));
    tree.innerHTML = rows.join('') || '<p class="fd-note">Nothing on the canvas.</p>';
    tree.querySelectorAll('[data-sel]').forEach((r) => {
      r.querySelector('.dd-row-name').textContent = objects[r.dataset.sel].name;
    });
  }

  function renderAttributes() {
    const o = selection.length === 1 ? objects[selection[0]] : null;
    if (!o) {
      attr.innerHTML = `<p class="fd-note">${selection.length ? selection.length + ' objects selected.' : 'Select an object to see its attributes.'}</p>`;
      return;
    }
    let html = `<div class="fd-attr-head"></div>`;
    const swatches = (role, current, none) => `<div class="dd-paint" data-role="${role}"><span>${role === 'fill' ? 'Fill' : 'Stroke'}</span>` +
      (none ? `<button type="button" class="dd-swatch dd-none${!current ? ' on' : ''}" data-paint="${role}:none" aria-label="No ${role}"></button>` : '') +
      PALETTE.map((c) => `<button type="button" class="dd-swatch${c === current ? ' on' : ''}" data-paint="${role}:${c}" style="background:${c}" aria-label="${role} ${c}"></button>`).join('') + '</div>';
    if (o.kind === 'path') {
      html += swatches('fill', o.fill, true) + swatches('stroke', o.stroke, true);
      const n = o.contours.reduce((s, c) => s + c.pts.length, 0);
      html += `<p class="fd-note">${o.contours.every((c) => c.closed) ? 'Closed' : 'Open'} path · ${n} point${n === 1 ? '' : 's'}${o.widths.length ? ` · ${o.widths.length} width point${o.widths.length === 1 ? '' : 's'}` : ''}</p>`;
    } else if (o.kind === 'blob' || o.kind === 'region') {
      html += swatches('fill', o.fill, false);
      html += '<p class="fd-note">A filled path.</p>';
    } else if (o.kind === 'blend') {
      html += `<div class="fd-group"><h4>Blend</h4>
        <label class="fd-select" data-opt="spacing"><span>Spacing</span><select data-blend="spacing">
          <option value="smooth" ${o.spacing === 'smooth' ? 'selected' : ''}>Smooth Blend</option>
          <option value="distance" ${o.spacing === 'distance' ? 'selected' : ''}>Specified Distance</option>
          <option value="steps" ${o.spacing === 'steps' ? 'selected' : ''}>Specified Steps</option></select></label>
        ${o.spacing === 'steps' ? `<label class="fd-select" data-opt="steps"><span>Specified Steps</span><input class="dd-num" type="number" min="0" max="60" data-blend="steps" value="${o.steps}"></label>` : ''}
        ${o.spacing === 'distance' ? `<label class="fd-select" data-opt="distance"><span>Specified Distance</span><input class="dd-num" type="number" min="2" max="300" data-blend="distance" value="${o.distance}"></label>` : ''}
        </div><p class="fd-note">The sources stay editable inside the Blend: select one in the Object Manager and move it.</p>`;
    }
    attr.innerHTML = html;
    attr.querySelector('.fd-attr-head').textContent = o.name;
  }

  function renderRail() {
    root.querySelectorAll('[data-tool]').forEach((b) => {
      const t = b.dataset.tool;
      b.classList.toggle('active', t === tool || (t === 'blobfly' && ['blob', 'knife', 'twirl'].includes(tool)));
    });
    const shapeBtn = $('[data-tool="shape"]');
    shapeBtn.innerHTML = icon(shapeKind);
    shapeBtn.title = `Shapes (U) · ${SHAPES[shapeKind]} · hover to choose another shape`;
    const fly = $('[data-tool="blobfly"]');
    fly.innerHTML = icon(blobPick);
    fly.title = `${TOOLS[blobPick].name}${TOOLS[blobPick].key ? ' (' + TOOLS[blobPick].key + ')' : ''} · hover for Blob Brush, Knife and Twirl`;
  }

  function render() {
    renderRail();
    renderBar();
    renderCanvas();
    renderTree();
    renderAttributes();
    renderStatus();
    applyHighlights();
  }

  function redrawCanvas() {
    renderCanvas();
    applyHighlights();
  }

  // ---------- Tools ----------

  function setTool(t) {
    if (pen) finishPen();
    if (tool === 'builder' && t !== 'builder') builder = null;
    tool = t;
    gesture = null;
    blendPick = null;
    pointSel = [];
    knotSel = null;
    if (['blob', 'knife', 'twirl'].includes(t)) blobPick = t;
    if (t === 'builder') startBuilder();
    if (t === 'blob') followSelectionColor();
    if (t === 'blend') {
      const picked = selection.filter((id) => objects[id] && objects[id].kind === 'path' && !objects[id].parent);
      if (picked.length >= 2) {
        makeBlend(picked);
        return;
      }
      flash('Blend tool active · click Source A, then Source B');
    }
    emit('tool', { tool: t });
    render();
  }

  function followSelectionColor() {
    const o = selection.length === 1 && objects[selection[0]];
    if (o && ((o.kind === 'path' && o.fill && !o.stroke) || o.kind === 'blob')) {
      opts.blob.color = o.fill;
    }
  }

  root.querySelectorAll('.dd-rail [data-tool]').forEach((b) => b.addEventListener('click', () => {
    const t = b.dataset.tool;
    setTool(t === 'blobfly' ? blobPick : t);
    root.focus({ preventScroll: true });
  }));
  root.querySelectorAll('[data-shape]').forEach((b) => b.addEventListener('click', () => {
    shapeKind = b.dataset.shape;
    b.closest('.dd-fly-host').classList.add('closed');
    setTool('shape');
    root.focus({ preventScroll: true });
  }));
  root.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => {
    b.closest('.dd-fly-host').classList.add('closed');
    setTool(b.dataset.pick);
    root.focus({ preventScroll: true });
  }));
  root.querySelectorAll('.dd-fly-host').forEach((h) => h.addEventListener('mouseleave', () => h.classList.remove('closed')));

  // ---------- Pointer input ----------

  function toWorld(event) {
    const p = svg.createSVGPoint();
    p.x = event.clientX;
    p.y = event.clientY;
    const q = p.matrixTransform(svg.getScreenCTM().inverse());
    return { x: q.x, y: q.y };
  }

  function hitObject(event) {
    const node = event.target.closest && event.target.closest('[data-id]');
    if (!node) return null;
    return node.dataset.id;
  }

  // The root object a click lands on (a Blend's sources stay pickable).
  function pickRoot(id) {
    return id && objects[id] ? id : null;
  }

  function capture(event) {
    try {
      svg.setPointerCapture(event.pointerId);
    } catch (error) {
      // Capture can fail for a released pointer; the gesture still works.
    }
  }

  svg.addEventListener('contextmenu', (e) => e.preventDefault());

  svg.addEventListener('pointerdown', (event) => {
    root.focus({ preventScroll: true });
    const p = toWorld(event);
    const m = { shift: event.shiftKey, alt: event.altKey, ctrl: event.ctrlKey || event.metaKey };
    if (event.button === 2) {
      if (tool === 'builder') confirmBuilder();
      if (tool === 'blend' && blendPick) {
        blendPick = null;
        flash('Blend cancelled');
        render();
      }
      return;
    }
    if (event.button !== 0) return;
    capture(event);
    const handlers = { move: downMove, node: downNode, corner: downCorner, pen: downPen, pencil: downPencil, width: downWidth, builder: downBuilder, shape: downShape, blend: downBlend, blob: downBlob, knife: downKnife, twirl: downTwirl };
    handlers[tool](p, m, event);
  });

  svg.addEventListener('pointermove', (event) => {
    const p = toWorld(event);
    hover = { ...p, shift: event.shiftKey, alt: event.altKey, ctrl: event.ctrlKey || event.metaKey };
    if (gesture && gesture.move) {
      gesture.move(p, hover, event);
      redrawCanvas();
      return;
    }
    if (tool === 'builder' && builder) {
      const sig = signature(p);
      if (sig !== builder.hover) {
        builder.hover = sig;
        redrawCanvas();
      }
      return;
    }
    if (['pen', 'blob', 'twirl'].includes(tool)) redrawCanvas();
  });

  function endGesture(event) {
    if (gesture && gesture.up) {
      const g = gesture;
      gesture = null;
      g.up(toWorld(event), { shift: event.shiftKey, alt: event.altKey, ctrl: event.ctrlKey || event.metaKey });
      render();
    } else {
      gesture = null;
    }
  }
  svg.addEventListener('pointerup', endGesture);
  svg.addEventListener('pointercancel', () => {
    gesture = null;
    render();
  });
  svg.addEventListener('pointerleave', () => {
    if (!gesture) {
      hover = null;
      if (builder) builder.hover = 0;
      redrawCanvas();
    }
  });

  // Move / Select
  function downMove(p, m, event) {
    const id = pickRoot(hitObject(event));
    if (!id) {
      selection = [];
      render();
      return;
    }
    if (m.shift) {
      selection = selection.includes(id) ? selection.filter((s) => s !== id) : [...selection, id];
    } else if (!selection.includes(id)) {
      selection = [id];
    }
    emit('select', { count: selection.length });
    let last = p;
    let moved = false;
    gesture = {
      move(q) {
        if (!moved) {
          if (dist(q, p) * scale() < 3) return;
          snapshot();
          moved = true;
        }
        selection.forEach((sid) => translate(objects[sid], q.x - last.x, q.y - last.y));
        last = q;
      },
      up() {
        if (moved) emit('move', {});
      },
    };
    render();
  }

  // Shapes
  function downShape(p) {
    snapshot();
    const fill = '#5B8DEF';
    let id = null;
    let used = {};
    gesture = {
      move(q, m) {
        used = m;
        let dx = q.x - p.x;
        let dy = q.y - p.y;
        if (m.shift) {
          const s = Math.max(Math.abs(dx), Math.abs(dy));
          dx = Math.sign(dx || 1) * s;
          dy = Math.sign(dy || 1) * s;
        }
        let b = { x: Math.min(p.x, p.x + dx), y: Math.min(p.y, p.y + dy), w: Math.abs(dx), h: Math.abs(dy) };
        if (m.alt) b = { x: p.x - Math.abs(dx), y: p.y - Math.abs(dy), w: Math.abs(dx) * 2, h: Math.abs(dy) * 2 };
        if (Math.hypot(dx, dy) * scale() < 4) {
          if (id) remove(id);
          id = null;
          return;
        }
        const props = shapeObject(shapeKind, b, fill);
        if (id) {
          objects[id].contours = props.contours;
        } else {
          id = add(props);
        }
      },
      up() {
        if (!id) {
          undoStack.pop();
          return;
        }
        selection = [id];
        tool = 'move';
        emit('shape', { kind: shapeKind, shift: Boolean(used.shift), alt: Boolean(used.alt) });
        flash(`${SHAPES[shapeKind]} drawn. The tool returns to Move.`);
      },
    };
  }

  // Pen
  function penTarget(last, q) {
    if (q.shift) {
      return Math.abs(q.x - last.x) > Math.abs(q.y - last.y) ? { x: q.x, y: last.y } : { x: last.x, y: q.y };
    }
    if (q.ctrl) {
      const a = Math.round(Math.atan2(q.y - last.y, q.x - last.x) / (Math.PI / 4)) * (Math.PI / 4);
      const l = dist(last, q);
      return { x: last.x + Math.cos(a) * l, y: last.y + Math.sin(a) * l };
    }
    return { x: q.x, y: q.y };
  }

  function anchorAt(p, ids) {
    const tol = 8 / scale();
    for (const id of ids) {
      const o = objects[id];
      if (!o || o.kind !== 'path') continue;
      for (let ci = 0; ci < o.contours.length; ci += 1) {
        const pts = o.contours[ci].pts;
        for (let i = pts.length - 1; i >= 0; i -= 1) {
          if (dist(pts[i], p) <= tol) return { id, ci, i };
        }
      }
    }
    return null;
  }

  function segmentAt(p, ids) {
    const tol = 8 / scale();
    let best = null;
    for (const id of ids) {
      const o = objects[id];
      if (!o || o.kind !== 'path') continue;
      o.contours.forEach((c, ci) => segments(c).forEach((s) => {
        for (let k = 0; k <= 40; k += 1) {
          const q = bez(s, k / 40);
          const d = dist(q, p);
          if (d <= tol && (!best || d < best.d)) best = { id, ci, i: s.i, t: k / 40, d, q };
        }
      }));
    }
    return best;
  }

  function finishPen() {
    if (!pen) return;
    const o = objects[pen.id];
    if (o) {
      const c = o.contours[0];
      if (c.pts.length < 2) {
        remove(pen.id);
      } else {
        selection = [pen.id];
        emit('pen', { count: c.pts.length, closed: c.closed });
      }
    }
    pen = null;
  }

  function downPen(p, m, event) {
    const ids = selection.filter((id) => objects[id] && objects[id].kind === 'path');
    if (pen) {
      const o = objects[pen.id];
      const c = o.contours[0];
      // Close on the first point.
      if (c.pts.length >= 2 && dist(c.pts[0], p) <= 8 / scale()) {
        snapshot();
        c.closed = true;
        finishPen();
        flash('Path closed.');
        render();
        return;
      }
      if (m.ctrl) {
        const a = anchorAt(p, [pen.id]);
        if (a) {
          snapshot();
          c.pts.splice(a.i, 1);
          render();
        }
        return;
      }
      snapshot();
      const target = penTarget(c.pts[c.pts.length - 1], { ...p, ...m });
      c.pts.push(pt(target.x, target.y));
      startHandleDrag(c, target);
      render();
      return;
    }
    // Ctrl-click deletes a point of the selected path.
    if (m.ctrl) {
      const a = anchorAt(p, ids);
      if (a) {
        snapshot();
        deletePoints([a]);
        render();
      }
      return;
    }
    // Continue an open path from one of its ends.
    for (const id of ids) {
      const c = objects[id].contours[0];
      if (!c.closed && c.pts.length > 1) {
        const tol = 8 / scale();
        if (dist(c.pts[c.pts.length - 1], p) <= tol || dist(c.pts[0], p) <= tol) {
          if (dist(c.pts[0], p) <= tol) {
            c.pts.reverse().forEach((q) => ([q.hi, q.ho] = [q.ho, q.hi]));
          }
          pen = { id };
          flash('Continuing the path.');
          render();
          return;
        }
      }
    }
    // Click a segment to insert a point, drag it to bend.
    const seg = segmentAt(p, ids);
    if (seg) {
      snapshot();
      let bent = false;
      const o = objects[seg.id];
      const c = o.contours[seg.ci];
      const s = segments(c)[seg.i];
      const start = { a: s.a.ho ? { ...s.a.ho } : null, b: s.b.hi ? { ...s.b.hi } : null };
      gesture = {
        move(q) {
          if (!bent && dist(q, p) * scale() < 3) return;
          bent = true;
          bendSegment(c, seg.i, seg.t, start, { x: q.x - p.x, y: q.y - p.y });
        },
        up() {
          if (bent) {
            emit('pen-bend', {});
          } else {
            insertPoint(c, seg.i, seg.t);
            emit('pen-insert', {});
            flash('Point inserted.');
          }
        },
      };
      return;
    }
    // Start a new path.
    snapshot();
    const id = add({ kind: 'path', name: 'Path', fill: null, stroke: INK, sw: 3, contours: [{ closed: false, pts: [pt(p.x, p.y)] }] });
    pen = { id };
    selection = [id];
    startHandleDrag(objects[id].contours[0], p);
    render();
  }

  function startHandleDrag(c, origin) {
    const q = c.pts[c.pts.length - 1];
    gesture = {
      move(m) {
        if (dist(m, origin) * scale() < 3) return;
        q.ho = { x: m.x, y: m.y };
        q.hi = { x: 2 * q.x - m.x, y: 2 * q.y - m.y };
        if (pen) pen.dragging = true;
      },
      up() {
        if (pen) pen.dragging = false;
      },
    };
  }

  function bendSegment(c, i, t, start, delta) {
    const n = c.pts.length;
    const a = c.pts[i];
    const b = c.pts[(i + 1) % n];
    const tt = Math.max(0.15, Math.min(0.85, t));
    const f = 3 * tt * (1 - tt) * ((1 - tt) ** 2 + tt ** 2);
    const a0 = start.a || { x: lerp(a.x, b.x, 1 / 3), y: lerp(a.y, b.y, 1 / 3) };
    const b0 = start.b || { x: lerp(a.x, b.x, 2 / 3), y: lerp(a.y, b.y, 2 / 3) };
    a.ho = { x: a0.x + (delta.x * (1 - tt)) / f, y: a0.y + (delta.y * (1 - tt)) / f };
    b.hi = { x: b0.x + (delta.x * tt) / f, y: b0.y + (delta.y * tt) / f };
  }

  function insertPoint(c, i, t) {
    const n = c.pts.length;
    const a = c.pts[i];
    const b = c.pts[(i + 1) % n];
    const p0 = a;
    const p1 = a.ho || a;
    const p2 = b.hi || b;
    const p3 = b;
    const L = (u, v) => ({ x: lerp(u.x, v.x, t), y: lerp(u.y, v.y, t) });
    const q0 = L(p0, p1);
    const q1 = L(p1, p2);
    const q2 = L(p2, p3);
    const r0 = L(q0, q1);
    const r1 = L(q1, q2);
    const s = L(r0, r1);
    const curved = a.ho || b.hi;
    const np = pt(s.x, s.y);
    if (curved) {
      a.ho = a.ho ? q0 : null;
      b.hi = b.hi ? q2 : null;
      np.hi = r0;
      np.ho = r1;
    }
    c.pts.splice(i + 1, 0, np);
  }

  function deletePoints(list) {
    const byObj = {};
    list.forEach((p) => (byObj[p.id] = byObj[p.id] || []).push(p));
    for (const [id, ps] of Object.entries(byObj)) {
      const o = objects[id];
      ps.sort((a, b) => b.i - a.i).forEach((p) => o.contours[p.ci].pts.splice(p.i, 1));
      o.contours = o.contours.filter((c) => c.pts.length >= 2);
      o.contours.forEach((c) => {
        if (c.pts.length < 3) c.closed = false;
      });
      if (!o.contours.length) remove(id);
    }
    pointSel = [];
  }

  // Node
  function downNode(p, m, event) {
    const ids = selection.filter((id) => objects[id] && objects[id].kind === 'path');
    const tol = 8 / scale();
    // Handles first.
    const hEl = event.target.dataset && event.target.dataset.handle;
    if (hEl) {
      const [id, ci, i, h] = hEl.split(':');
      const q = objects[id].contours[+ci].pts[+i];
      snapshot();
      gesture = {
        move(w, mm) {
          q[h] = { x: w.x, y: w.y };
          const other = h === 'hi' ? 'ho' : 'hi';
          if (!mm.alt && q[other]) {
            const l = dist(q, q[other]);
            const d = dist(q, w) || 1;
            q[other] = { x: q.x - ((w.x - q.x) / d) * l, y: q.y - ((w.y - q.y) / d) * l };
          }
        },
        up() {
          emit('node', { what: 'handle' });
        },
      };
      return;
    }
    const a = anchorAt(p, ids);
    if (a) {
      const picked = pointSel.some((s) => s.id === a.id && s.ci === a.ci && s.i === a.i);
      if (m.shift) {
        pointSel = picked ? pointSel.filter((s) => !(s.id === a.id && s.ci === a.ci && s.i === a.i)) : [...pointSel, a];
      } else if (!picked) {
        pointSel = [a];
      }
      let last = p;
      let moved = false;
      gesture = {
        move(w) {
          if (!moved) {
            if (dist(w, p) * scale() < 2) return;
            snapshot();
            moved = true;
          }
          pointSel.forEach((s) => {
            const q = objects[s.id].contours[s.ci].pts[s.i];
            const dx = w.x - last.x;
            const dy = w.y - last.y;
            q.x += dx;
            q.y += dy;
            if (q.hi) { q.hi.x += dx; q.hi.y += dy; }
            if (q.ho) { q.ho.x += dx; q.ho.y += dy; }
          });
          last = w;
        },
        up() {
          if (moved) emit('node', { what: 'point' });
        },
      };
      render();
      return;
    }
    const seg = segmentAt(p, ids);
    if (seg) {
      const c = objects[seg.id].contours[seg.ci];
      const s = segments(c)[seg.i];
      const start = { a: s.a.ho ? { ...s.a.ho } : null, b: s.b.hi ? { ...s.b.hi } : null };
      let bent = false;
      gesture = {
        move(w) {
          if (!bent) {
            if (dist(w, p) * scale() < 3) return;
            snapshot();
            bent = true;
          }
          bendSegment(c, seg.i, seg.t, start, { x: w.x - p.x, y: w.y - p.y });
        },
        up() {
          if (bent) emit('node', { what: 'segment' });
        },
      };
      return;
    }
    const id = pickRoot(hitObject(event));
    if (id && objects[id].kind === 'path') {
      selection = m.shift ? [...new Set([...selection, id])] : [id];
      pointSel = [];
    } else if (id) {
      selection = [id];
      flash('Node edits paths. Blob Brush shapes and Shape Builder results are edited with their own tools here.');
    } else {
      pointSel = [];
      if (!m.shift) selection = [];
    }
    render();
    void tol;
  }

  // Corner
  function downCorner(p, m, event) {
    const c0 = event.target.dataset && event.target.dataset.corner;
    if (c0) {
      const [id, ci, i] = c0.split(':');
      const c = objects[id].contours[+ci];
      const q = c.pts[+i];
      snapshot();
      gesture = {
        move(w) {
          const h = cornerHandle(c, +i);
          if (!h) return;
          const along = (w.x - q.x) * h.u.x + (w.y - q.y) * h.u.y;
          q.r = Math.max(0, Math.min(h.max, (along - 16) / 0.8));
        },
        up() {
          if (q.r > 0) emit('corner', { r: q.r });
        },
      };
      return;
    }
    const id = pickRoot(hitObject(event));
    selection = id ? [id] : [];
    if (id && objects[id].kind === 'path' && !objects[id].contours.some((c) => c.pts.some((q, i) => cornerHandle(c, i)))) {
      flash('This path has no sharp corners to round.');
    }
    render();
  }

  // Pencil
  function downPencil(p) {
    const o = opts.pencil;
    const g = { kind: 'pencil', preview: true, raw: [p], drawn: [p] };
    g.move = (q) => {
      g.raw.push(q);
      if (!o.stab) {
        g.drawn.push(q);
      } else if (o.mode === 'rope') {
        const last = g.drawn[g.drawn.length - 1];
        const d = dist(last, q);
        if (d > o.lazy) {
          const k = (d - o.lazy) / d;
          g.drawn.push({ x: last.x + (q.x - last.x) * k, y: last.y + (q.y - last.y) * k });
        }
      } else {
        const n = Math.max(2, Math.round(o.lazy / 2));
        const w = g.raw.slice(-n);
        g.drawn.push(centroid(w));
      }
    };
    g.up = (q) => {
      if (!o.stab || o.mode === 'window') g.drawn.push(q);
      const pts = g.drawn;
      let len = 0;
      for (let i = 1; i < pts.length; i += 1) len += dist(pts[i - 1], pts[i]);
      if (pts.length < 2 || len < 6) return;
      snapshot();
      const id = add({ kind: 'path', name: 'Pencil', fill: null, stroke: INK, sw: 4, contours: [fitCurve(pts, 0.6 + (o.smooth / 100) * 6, o.close)] });
      selection = [id];
      emit('pencil', { closed: o.close });
    };
    gesture = g;
  }

  function simplify(pts, tol) {
    if (pts.length < 3) return pts;
    const keep = new Array(pts.length).fill(false);
    keep[0] = keep[pts.length - 1] = true;
    const stack = [[0, pts.length - 1]];
    while (stack.length) {
      const [a, b] = stack.pop();
      let md = 0;
      let mi = -1;
      for (let i = a + 1; i < b; i += 1) {
        const d = nearestOnPoly([pts[a], pts[b]], pts[i], false).d;
        if (d > md) {
          md = d;
          mi = i;
        }
      }
      if (md > tol && mi > 0) {
        keep[mi] = true;
        stack.push([a, mi], [mi, b]);
      }
    }
    return pts.filter((q, i) => keep[i]);
  }

  function fitCurve(raw, tol, closed) {
    let p = simplify(raw, tol);
    if (closed && p.length > 2 && dist(p[0], p[p.length - 1]) < tol * 3) p = p.slice(0, -1);
    const n = p.length;
    return {
      closed: closed && n > 2,
      pts: p.map((q, i) => {
        const prev = p[i - 1] || (closed ? p[n - 1] : null);
        const next = p[i + 1] || (closed ? p[0] : null);
        const a = pt(q.x, q.y);
        if (prev && next) {
          const tx = (next.x - prev.x) / 6;
          const ty = (next.y - prev.y) / 6;
          a.hi = { x: q.x - tx, y: q.y - ty };
          a.ho = { x: q.x + tx, y: q.y + ty };
        }
        return a;
      }),
    };
  }

  // Stroke Width
  function downWidth(p, m, event) {
    const tol = 10 / scale();
    const cands = order.map((id) => objects[id]).filter((o) => o.kind === 'path' && o.stroke && o.sw > 0);
    let best = null;
    for (const o of cands) {
      const c = o.contours[0];
      const fr = curveFrames(c);
      // Grab an existing width point first.
      o.widths.forEach((k, ki) => {
        const f = fr[Math.round(k.t * (c.closed ? fr.length : fr.length - 1)) % fr.length];
        const d = dist(f, p);
        if (d <= Math.max(tol, Math.max(k.l, k.r) + 2) && (!best || d < best.d)) best = { o, c, ki, d };
      });
      fr.forEach((f) => {
        const d = dist(f, p);
        if (d <= Math.max(tol, o.sw / 2 + 4) && (!best || (best.ki === undefined && d < best.d))) {
          if (!best || best.ki === undefined) best = { o, c, t: f.t, d };
        }
      });
    }
    if (!best) {
      knotSel = null;
      render();
      return;
    }
    snapshot();
    const o = best.o;
    let ki = best.ki;
    if (ki === undefined) {
      o.widths.push({ t: best.t, l: o.sw / 2, r: o.sw / 2 });
      ki = o.widths.length - 1;
    }
    knotSel = { id: o.id, k: ki };
    selection = [o.id];
    const k = o.widths[ki];
    let changed = false;
    gesture = {
      move(q, mm) {
        const fr = curveFrames(best.c);
        if (!mm.shift) {
          let bi = 0;
          let bd = Infinity;
          fr.forEach((f, i) => {
            const d = dist(f, q);
            if (d < bd) {
              bd = d;
              bi = i;
            }
          });
          k.t = fr[bi].t;
        }
        const f = fr[Math.round(k.t * (best.c.closed ? fr.length : fr.length - 1)) % fr.length];
        const d = Math.max(0.5, dist(f, q));
        const side = (q.x - f.x) * f.nx + (q.y - f.y) * f.ny;
        if (mm.alt) {
          if (side >= 0) k.l = d;
          else k.r = d;
        } else {
          k.l = d;
          k.r = d;
        }
        changed = true;
      },
      up() {
        if (changed) emit('width', {});
      },
    };
    render();
  }

  // Shape Builder
  function startBuilder() {
    const sources = selection.filter((id) => objects[id] && objects[id].kind === 'path' && objects[id].contours.some((c) => c.closed));
    builder = { sources, painted: new Set(), hover: 0, def: { shapes: sources.map((id) => pathPolys(objects[id])) } };
    if (!sources.length) {
      flash('Shape Builder uses the selected shapes. Select overlapping shapes first, or Shift-click shapes to add them.');
    }
  }

  function signature(p) {
    let sig = 0;
    builder.def.shapes.forEach((sh, i) => {
      if (inside(sh, p)) sig |= 1 << i;
    });
    return sig;
  }

  function downBuilder(p, m, event) {
    if (!builder) startBuilder();
    if (m.shift) {
      const id = pickRoot(hitObject(event));
      if (id && objects[id].kind === 'path' && !builder.sources.includes(id) && builder.sources.length < 8) {
        builder.sources.push(id);
        builder.def.shapes.push(pathPolys(objects[id]));
        selection = [...builder.sources];
        render();
      }
      return;
    }
    const sig = signature(p);
    if (!sig) {
      confirmBuilder();
      return;
    }
    const paint = (s) => {
      if (!s) return;
      if (m.alt) builder.painted.delete(s);
      else builder.painted.add(s);
    };
    paint(sig);
    gesture = {
      move(q) {
        paint(signature(q));
        builder.hover = signature(q);
        renderBar();
      },
      up() {},
    };
    render();
  }

  function confirmBuilder() {
    if (!builder || !builder.painted.size) {
      return;
    }
    snapshot();
    const def = { shapes: builder.def.shapes.map((sh) => sh.map((poly) => poly.map((q) => ({ x: q.x, y: q.y })))), sigs: [...builder.painted] };
    const mode = opts.builder.mode;
    const primary = objects[builder.sources[0]];
    let result = null;
    if (mode !== 'erase') {
      const top = Math.max(...builder.sources.map((id) => order.indexOf(id)));
      result = add({ kind: 'region', name: 'Shape', fill: primary.fill || '#5B8DEF', def }, top + 1);
    }
    if (mode !== 'create') {
      builder.sources.forEach((id) => objects[id].holes.push(JSON.parse(JSON.stringify(def))));
    }
    emit('builder', { mode, regions: def.sigs.length });
    flash(mode === 'erase' ? 'Painted regions deleted from the sources.' : 'New shape made from the painted regions.');
    selection = result ? [result] : [...builder.sources];
    startBuilder();
    message = mode === 'erase' ? 'Painted regions deleted from the sources.' : 'New shape made from the painted regions.';
    render();
  }

  // Blend
  function downBlend(p, m, event) {
    const id = pickRoot(hitObject(event));
    if (!id || objects[id].kind !== 'path' || objects[id].parent) {
      if (!id) {
        blendPick = null;
        render();
      } else {
        flash('Pick shapes or curves drawn with the Pen, Pencil or Shapes.');
      }
      return;
    }
    if (!blendPick) {
      blendPick = id;
      flash('Source A picked · now click Source B');
      render();
      return;
    }
    if (id === blendPick) return;
    makeBlend([blendPick, id]);
  }

  function makeBlend(ids) {
    snapshot();
    const top = Math.max(...ids.map((id) => order.indexOf(id)));
    const sorted = [...ids];
    const at = top - ids.filter((id) => order.indexOf(id) < top).length;
    ids.forEach((id) => order.splice(order.indexOf(id), 1));
    const bid = add({ kind: 'blend', name: 'Blend', sources: sorted, spacing: 'steps', steps: 3, distance: 20 }, Math.max(0, at));
    sorted.forEach((id) => (objects[id].parent = bid));
    blendPick = null;
    selection = [bid];
    emit('blend', { count: ids.length });
    flash('Blend created between ' + ids.map((id) => objects[id].name).join(' and ') + '.');
    render();
  }

  // Blob Brush
  function blobTargets(filter) {
    const lock = opts.blob.lock && selection.length;
    return order.map((id) => objects[id]).filter((o) => (!lock || selection.includes(o.id)) && filter(o));
  }

  function touches(o, pts, w) {
    if (o.kind === 'blob') {
      const hitStroke = o.strokes.some((s) => s.pts.some((q) => pts.some((r) => dist(q, r) <= (s.w + w) / 2)));
      if (hitStroke) return true;
    }
    const polys = o.kind === 'path' ? pathPolys(o) : o.kind === 'blob' ? (o.contours || []).map((c) => flatten(c)) : o.kind === 'region' ? o.def.shapes.flat() : [];
    if (!polys.length) return false;
    if (o.kind === 'region') {
      return pts.some((r) => o.def.sigs.some((sig) => o.def.shapes.every((sh, i) => Boolean(sig & (1 << i)) === inside(sh, r))));
    }
    return pts.some((r) => inside(polys, r) || polys.some((poly) => nearestOnPoly(poly, r, true).d <= w / 2));
  }

  function downBlob(p, m) {
    const o = opts.blob;
    if (m.alt) {
      const start = o.size;
      gesture = {
        kind: 'resize',
        move(q) {
          o.size = Math.max(2, Math.min(120, Math.round(dist(p, q) * 2)));
          hover = { ...p };
        },
        up() {
          renderBar();
        },
        cancel() {
          o.size = start;
        },
      };
      return;
    }
    if (m.shift) {
      let touched = false;
      snapshot();
      gesture = {
        move(q) {
          touched = smoothAt(q) || touched;
        },
        up() {
          if (touched) emit('blob-smooth', {});
        },
      };
      return;
    }
    const g = { kind: 'blob', preview: true, mode: m.ctrl ? 'erase' : 'paint', pts: [p] };
    g.move = (q) => {
      if (dist(g.pts[g.pts.length - 1], q) >= 1.5) g.pts.push(q);
    };
    g.up = () => {
      const w = o.size;
      snapshot();
      if (g.mode === 'erase') {
        const hit = blobTargets((t) => t.kind !== 'blend' && (t.fill || t.kind === 'blob') && touches(t, g.pts, w));
        hit.forEach((t) => t.erases.push({ pts: g.pts, w }));
        if (!hit.length) undoStack.pop();
        else emit('blob-erase', {});
        return;
      }
      const hit = blobTargets((t) => ((t.kind === 'path' && t.fill === o.color && !t.stroke && !t.erases.length && !t.holes.length && !t.widths.length) ||
        (t.kind === 'blob' && t.fill === o.color && !t.erases.length)) && touches(t, g.pts, w));
      const stroke = { pts: g.pts, w };
      if (!hit.length) {
        const id = add({ kind: 'blob', name: 'Blob', fill: o.color, contours: [], strokes: [stroke] });
        selection = [id];
        emit('blob', { merged: 0 });
        return;
      }
      const top = hit[hit.length - 1];
      if (top.kind === 'path') {
        top.kind = 'blob';
        top.strokes = [];
      }
      top.strokes.push(stroke);
      hit.slice(0, -1).forEach((t) => {
        top.contours.push(...(t.contours || []));
        top.strokes.push(...(t.strokes || []));
        remove(t.id);
      });
      selection = [top.id];
      emit('blob', { merged: hit.length });
      flash(hit.length > 1 ? `Merged ${hit.length} shapes into ${top.name}.` : `Merged into ${top.name}.`);
    };
    gesture = g;
  }

  function smoothAt(c) {
    const R = opts.blob.size / 2;
    let any = false;
    blobTargets((t) => t.kind === 'blob').forEach((t) => t.strokes.forEach((s) => {
      const pts = s.pts;
      for (let i = 1; i < pts.length - 1; i += 1) {
        const d = dist(pts[i], c);
        if (d < R) {
          const k = 0.35 * (1 - d / R);
          const ax = (pts[i - 1].x + pts[i + 1].x) / 2;
          const ay = (pts[i - 1].y + pts[i + 1].y) / 2;
          pts[i] = { x: lerp(pts[i].x, ax, k), y: lerp(pts[i].y, ay, k) };
          any = true;
        }
      }
    }));
    return any;
  }

  // Knife
  function downKnife(p) {
    if (!selection.length) {
      flash('Select artwork first, then drag across it to cut.');
      return;
    }
    const g = { kind: 'knife', preview: true, pts: [p] };
    g.move = (q) => {
      if (dist(g.pts[g.pts.length - 1], q) >= 2) g.pts.push(q);
    };
    g.up = () => {
      if (g.pts.length < 2) return;
      const lb = g.pts.reduce((b, q) => ({ x0: Math.min(b.x0, q.x), y0: Math.min(b.y0, q.y), x1: Math.max(b.x1, q.x), y1: Math.max(b.y1, q.y) }), { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
      const hit = selection.map((id) => objects[id]).filter((o) => {
        const b = o && bbox(o);
        return b && !(lb.x1 < b.x0 || lb.x0 > b.x1 || lb.y1 < b.y0 || lb.y0 > b.y1);
      });
      if (!hit.length) {
        flash('The cut missed the selected artwork.');
        return;
      }
      snapshot();
      hit.forEach((o) => o.erases.push({ pts: g.pts, w: opts.knife.width }));
      emit('knife', { width: opts.knife.width });
      flash(`Cut ${hit.map((o) => o.name).join(', ')}.`);
    };
    gesture = g;
  }

  // Twirl
  function downTwirl(p, m) {
    if (m.alt) {
      gesture = {
        move(q) {
          opts.twirl.size = Math.max(10, Math.min(300, Math.round(dist(p, q) * 2)));
          hover = { ...p };
        },
        up() {
          renderBar();
        },
      };
      return;
    }
    snapshot();
    let center = p;
    let reverse = m.ctrl;
    let last = performance.now();
    let moved = false;
    const g = {
      move(q, mm) {
        center = q;
        reverse = mm.ctrl;
      },
      up() {
        if (moved) emit('twirl', {});
        else undoStack.pop();
      },
    };
    gesture = g;
    const step = (now) => {
      if (gesture !== g) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      moved = twirlAt(center, ((reverse ? -1 : 1) * opts.twirl.rate * dt * Math.PI) / 180) || moved;
      hover = { ...center, ctrl: reverse };
      redrawCanvas();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function twirlAt(c, angle) {
    const R = opts.twirl.size / 2;
    let any = false;
    const rot = (q) => {
      const d = dist(q, c);
      if (d >= R) return false;
      const a = angle * (1 - d / R) ** 2;
      const x = q.x - c.x;
      const y = q.y - c.y;
      q.x = c.x + x * Math.cos(a) - y * Math.sin(a);
      q.y = c.y + x * Math.sin(a) + y * Math.cos(a);
      return true;
    };
    const all = [];
    order.forEach((id) => {
      const o = objects[id];
      if (o.kind === 'blend') o.sources.forEach((s) => all.push(objects[s]));
      else all.push(o);
    });
    for (const o of all) {
      if (o.kind === 'path') {
        const b = bbox(o);
        if (!b || b.x1 < c.x - R || b.x0 > c.x + R || b.y1 < c.y - R || b.y0 > c.y + R) continue;
        // Twirl needs enough points: turn the curve into short straight pieces once.
        if (!o.dense) {
          o.contours = o.contours.map((ct) => ({ closed: ct.closed, pts: resample(flatten(ct, 24), Math.max(24, Math.round(flatten(ct, 24).reduce((s, q, i, arr) => s + (i ? dist(arr[i - 1], q) : 0), 0) / 4)), ct.closed).map((q) => pt(q.x, q.y)) }));
          o.dense = true;
        }
        o.contours.forEach((ct) => ct.pts.forEach((q) => {
          any = rot(q) || any;
        }));
      } else if (o.kind === 'blob') {
        o.strokes.forEach((s) => s.pts.forEach((q) => {
          any = rot(q) || any;
        }));
      }
    }
    return any;
  }

  // ---------- Panels ----------

  bar.addEventListener('change', (event) => {
    const t = event.target;
    if (!t.dataset.o) return;
    const [group, key] = t.dataset.o.split('.');
    opts[group][key] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? Math.max(+t.min, Math.min(+t.max, +t.value || 0)) : t.value;
    emit('option', { tool: group, key, value: opts[group][key] });
    render();
  });
  bar.addEventListener('click', (event) => {
    const sw = event.target.closest('[data-color]');
    if (sw) {
      opts.blob.color = sw.dataset.color;
      emit('option', { tool: 'blob', key: 'color', value: sw.dataset.color });
      render();
      return;
    }
    const mode = event.target.closest('[data-mode]');
    if (mode) {
      opts.builder.mode = mode.dataset.mode;
      emit('option', { tool: 'builder', key: 'mode', value: opts.builder.mode });
      render();
      return;
    }
    if (event.target.closest('.dd-reset')) {
      snapshot();
      reset();
      if (tool === 'builder') startBuilder();
      emit('reset', {});
      render();
    }
  });

  tree.addEventListener('click', (event) => {
    const row = event.target.closest('[data-sel]');
    if (!row) return;
    const id = row.dataset.sel;
    if (event.shiftKey || event.ctrlKey || event.metaKey) {
      selection = selection.includes(id) ? selection.filter((s) => s !== id) : [...selection, id];
    } else {
      selection = [id];
    }
    pointSel = [];
    if (tool === 'builder') startBuilder();
    if (tool === 'blob') followSelectionColor();
    emit('select', { count: selection.length });
    render();
  });

  attr.addEventListener('click', (event) => {
    const b = event.target.closest('[data-paint]');
    if (!b) return;
    const [role, value] = b.dataset.paint.split(':');
    const o = objects[selection[0]];
    snapshot();
    o[role] = value === 'none' ? null : value;
    if (role === 'stroke' && o.stroke && !o.sw) o.sw = 4;
    if (o.kind === 'path' && !o.fill && !o.stroke) o.stroke = INK;
    if (tool === 'blob') followSelectionColor();
    emit('paint', { role, value });
    render();
  });

  attr.addEventListener('change', (event) => {
    const t = event.target;
    if (!t.dataset.blend) return;
    const o = objects[selection[0]];
    snapshot();
    o[t.dataset.blend] = t.type === 'number' ? Math.max(+t.min, Math.min(+t.max, +t.value || 0)) : t.value;
    emit('blend-setting', { key: t.dataset.blend, value: o[t.dataset.blend] });
    render();
  });

  // ---------- Keyboard ----------

  root.addEventListener('keydown', (event) => {
    if (event.target.matches('input, select')) return;
    const key = event.key;
    const ctrl = event.ctrlKey || event.metaKey;
    if (ctrl && key.toLowerCase() === 'z') {
      event.preventDefault();
      undo();
      return;
    }
    if (key === 'Escape') {
      event.preventDefault();
      onEscape();
      return;
    }
    if (key === 'Backspace' && tool === 'pen' && pen) {
      event.preventDefault();
      const c = objects[pen.id].contours[0];
      snapshot();
      c.pts.pop();
      if (!c.pts.length) {
        remove(pen.id);
        pen = null;
      }
      render();
      return;
    }
    if (key === 'Delete' || key === 'Backspace') {
      event.preventDefault();
      onDelete();
      return;
    }
    if (key.startsWith('Arrow') && tool === 'node' && pointSel.length) {
      event.preventDefault();
      const n = event.shiftKey ? 10 : 1;
      const dx = key === 'ArrowLeft' ? -n : key === 'ArrowRight' ? n : 0;
      const dy = key === 'ArrowUp' ? -n : key === 'ArrowDown' ? n : 0;
      snapshot();
      pointSel.forEach((s) => {
        const q = objects[s.id].contours[s.ci].pts[s.i];
        [q, q.hi, q.ho].forEach((r) => {
          if (r) {
            r.x += dx;
            r.y += dy;
          }
        });
      });
      emit('node', { what: 'nudge' });
      render();
      return;
    }
    if (ctrl || event.altKey) return;
    const k = key.toLowerCase();
    const map = event.shiftKey ? { b: 'blob', k: 'knife', w: 'width', m: 'builder' } : { v: 'move', a: 'node', p: 'pen', n: 'pencil', u: 'shape', w: 'blend' };
    if (map[k]) {
      event.preventDefault();
      setTool(map[k]);
      emit('hotkey', { tool: map[k] });
    }
  });

  function onEscape() {
    if (gesture) {
      if (gesture.cancel) gesture.cancel();
      gesture = null;
      render();
      return;
    }
    if (tool === 'pen' && pen) {
      finishPen();
      render();
      return;
    }
    if (tool === 'builder') {
      if (builder && builder.painted.size) {
        builder.painted.clear();
        flash('Shape Builder cancelled');
        render();
        return;
      }
      setTool('move');
      return;
    }
    if (tool === 'blend' && blendPick) {
      blendPick = null;
      flash('Blend cancelled');
      render();
      return;
    }
    if (tool === 'node' && pointSel.length) {
      pointSel = [];
      render();
      return;
    }
    if (tool !== 'move') setTool('move');
  }

  function onDelete() {
    if (tool === 'node' && pointSel.length) {
      snapshot();
      deletePoints(pointSel);
      emit('node', { what: 'delete' });
      render();
      return;
    }
    if (tool === 'corner') {
      const ps = selection.map((id) => objects[id]).filter((o) => o && o.kind === 'path');
      if (ps.length) {
        snapshot();
        ps.forEach((o) => o.contours.forEach((c) => c.pts.forEach((q) => (q.r = 0))));
        flash('Rounding removed.');
        render();
      }
      return;
    }
    if (tool === 'width' && knotSel) {
      snapshot();
      objects[knotSel.id].widths.splice(knotSel.k, 1);
      knotSel = null;
      render();
      return;
    }
    if (tool === 'move' && selection.length) {
      snapshot();
      selection.slice().forEach((id) => {
        const o = objects[id];
        if (!o) return;
        if (o.kind === 'blend') o.sources.forEach((s) => delete objects[s]);
        if (o.parent && objects[o.parent]) {
          const b = objects[o.parent];
          b.sources = b.sources.filter((s) => s !== id);
          delete objects[id];
        } else {
          remove(id);
        }
      });
      selection = [];
      render();
    }
  }

  // ---------- Lesson highlights ----------

  let highlights = [];

  function applyHighlights() {
    root.querySelectorAll('.hl').forEach((n) => n.classList.remove('hl'));
    for (const sel of highlights) {
      root.querySelectorAll(sel).forEach((n) => n.classList.add('hl'));
    }
  }

  function setHighlight(selectors) {
    highlights = selectors || [];
    applyHighlights();
  }

  window.addEventListener('resize', redrawCanvas);

  reset();
  render();
  return { render, setHighlight, setTool };
};

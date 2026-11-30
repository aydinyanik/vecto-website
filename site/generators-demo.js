// Generators demo: a small Vecto-like editor for the Generators tutorial.
//
// createGeneratorsDemo(root, { onEvent }) holds a Circle and a Rectangle, a Star
// and a Dot, plus Live Boolean, Repeat and Cloner generators, a Transform
// modifier and Plain, Random and Step Effectors. It mirrors Vecto's rules:
// generators only use the objects nested inside them, a plain click wraps the
// selection and Shift adds inside it (an Effector clicked with a Cloner selected
// goes inside and is assigned), switching a generator off shows its
// children again, Difference cuts the rest from the first child, Repeat runs the
// modifiers directly under it once per iteration, and Effectors assigned to a
// Cloner change every copy, limited by the Fields in their Fields tab.

window.createGeneratorsDemo = function createGeneratorsDemo(root, options = {}) {
  const emit = options.onEvent || (() => {});
  const SVGNS = 'http://www.w3.org/2000/svg';

  // ---------- Matrices (SVG order: a b c d e f) ----------

  const I = [1, 0, 0, 1, 0, 0];
  const mul = (m, n) => [
    m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
  ];
  const T = (x, y) => [1, 0, 0, 1, x, y];
  const R = (deg) => {
    const r = (deg * Math.PI) / 180;
    return [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0];
  };
  const S = (s) => [s, 0, 0, s, 0, 0];
  const apply = (m, p) => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
  // Rotate and scale about a point, then move.
  const about = (c, deg, scale, dx, dy) => mul(T(c[0] + dx, c[1] + dy), mul(R(deg), mul(S(scale), T(-c[0], -c[1]))));

  // ---------- Scene ----------

  const KINDS = {
    rect: { name: 'Rectangle', icon: 'rect' },
    circle: { name: 'Circle', icon: 'circle' },
    star: { name: 'Star', icon: 'star' },
    polygon: { name: 'Polygon', icon: 'polygon' },
    boolean: { name: 'Live Boolean', icon: 'boolean', generator: true },
    repeat: { name: 'Repeat', icon: 'repeat', generator: true },
    cloner: { name: 'Cloner', icon: 'cloner', generator: true },
    transform: { name: 'Transform', icon: 'transform', modifier: true },
    plain: { name: 'Plain Effector', icon: 'effector', effector: true },
    random: { name: 'Random Effector', icon: 'effector', effector: true },
    step: { name: 'Step Effector', icon: 'effector', effector: true },
    field: { name: 'Linear Field', icon: 'field' },
  };

  const DEFAULTS = {
    boolean: { mode: 'union' },
    repeat: { iterations: 5, start: 'accumulate', keep: 'all', includeSource: false },
    cloner: { distribution: 'grid', countX: 5, countY: 0, spacingX: 50, spacingY: 50, radialCount: 8, radius: 100, effectors: [] },
    transform: { dx: 80, dy: 0, rot: 30, scale: 85 },
    plain: { px: 0, py: -50, rot: 0, scale: 0, hue: 0, sat: 0, light: 0, opacity: 0, fields: false },
    random: { seed: 1, speed: 1, px: 50, py: 50, rot: 30, scale: 20, hue: 0, sat: 0, light: 0, opacity: 0, fields: false },
    step: { start: 0, end: 100, px: 0, py: -50, rot: 0, scale: 80, hue: 140, sat: 0, light: 0, opacity: 0, fields: false },
    field: { x: 480, width: 300 },
  };

  let nodes;
  let roots;
  let nextId;
  let selection;
  let tabs;
  let animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let clock = 0;

  function reset() {
    nodes = {};
    roots = [];
    nextId = 1;
    selection = [];
    tabs = {};
    add('circle', null, { x: 180, y: 170, w: 170, h: 170, color: '#FF4A1C' });
    add('rect', null, { x: 290, y: 170, w: 190, h: 120, color: '#5B8DEF' });
    add('star', null, { x: 640, y: 150, w: 110, h: 110, color: '#FFB23E' });
    add('polygon', null, { x: 480, y: 390, w: 44, h: 44, color: '#2FBF71', name: 'Pentagon' });
  }

  function add(kind, parent, props = {}, index) {
    const id = 'n' + nextId++;
    const base = { x: 0, y: 0, w: 0, h: 0, rot: 0, color: '#5B8DEF' };
    nodes[id] = { id, kind, name: props.name || KINDS[kind].name, on: true, parent, children: [], ...base, ...structuredClone(DEFAULTS[kind] || {}), ...props };
    const list = parent ? nodes[parent].children : roots;
    list.splice(index === undefined ? list.length : index, 0, id);
    return id;
  }

  const siblings = (id) => (nodes[id].parent ? nodes[nodes[id].parent].children : roots);

  function detach(id) {
    const list = siblings(id);
    list.splice(list.indexOf(id), 1);
  }

  function field() {
    return Object.values(nodes).find((n) => n.kind === 'field') || null;
  }

  // ---------- Evaluation ----------

  // Shape outline as points in its own space, centred on 0, 0.
  function outline(n) {
    const pts = [];
    if (n.kind === 'rect') {
      return [[-n.w / 2, -n.h / 2], [n.w / 2, -n.h / 2], [n.w / 2, n.h / 2], [-n.w / 2, n.h / 2]];
    }
    if (n.kind === 'circle') {
      for (let i = 0; i < 48; i += 1) {
        const a = (i / 48) * Math.PI * 2;
        pts.push([(Math.cos(a) * n.w) / 2, (Math.sin(a) * n.h) / 2]);
      }
      return pts;
    }
    if (n.kind === 'polygon') {
      for (let i = 0; i < 5; i += 1) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        pts.push([(Math.cos(a) * n.w) / 2, (Math.sin(a) * n.h) / 2]);
      }
      return pts;
    }
    for (let i = 0; i < 10; i += 1) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? 0.5 : 0.21;
      pts.push([Math.cos(a) * r * n.w, Math.sin(a) * r * n.h]);
    }
    return pts;
  }

  // A drawable is a world-space outline, or a Boolean group of operands.
  function shapeDrawable(n, m, path) {
    const local = mul(m, mul(T(n.x, n.y), R(n.rot)));
    const pts = outline(n).map((p) => apply(local, p));
    return { kind: 'shape', color: n.color, opacity: 1, d: 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z', pts, path };
  }

  function bounds(drawables) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    const visit = (d) => {
      if (d.kind === 'bool') {
        d.parts.flat().forEach(visit);
        return;
      }
      for (const [x, y] of d.pts) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    };
    drawables.forEach(visit);
    return minX === Infinity ? null : { x: minX, y: minY, w: maxX - minX, h: maxY - minY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
  }

  const sources = (n) => n.children.filter((c) => {
    const k = KINDS[nodes[c].kind];
    return !k.effector && nodes[c].kind !== 'field';
  });

  function evaluate(id, m, path) {
    const n = nodes[id];
    const here = [...path, id];
    if (n.kind === 'field' || KINDS[n.kind].effector) {
      return [];
    }
    if (KINDS[n.kind].modifier || (KINDS[n.kind].generator && !n.on)) {
      // A modifier changes its children; a switched-off generator shows them.
      let inner = m;
      if (n.kind === 'transform' && n.on) {
        const b = bounds(sources(n).flatMap((c) => evaluate(c, m, here)));
        if (b) {
          inner = mul(about([b.cx, b.cy], n.rot, n.scale / 100, n.dx, n.dy), m);
        }
      }
      return sources(n).flatMap((c) => evaluate(c, inner, here));
    }
    if (n.kind === 'boolean') {
      const parts = sources(n).map((c) => evaluate(c, m, here)).filter((p) => p.length);
      return parts.length ? [{ kind: 'bool', mode: n.mode, parts, path: here }] : [];
    }
    if (n.kind === 'repeat') {
      return evaluateRepeat(n, m, here);
    }
    if (n.kind === 'cloner') {
      return evaluateCloner(n, m, here);
    }
    return [shapeDrawable(n, m, here)];
  }

  // Repeat: the modifiers directly under it run once per iteration on the
  // other children (the sources).
  function evaluateRepeat(n, m, path) {
    // Only modifiers with nothing inside them loop. A modifier that holds
    // objects belongs to the source and runs once.
    const isBody = (c) => nodes[c].kind === 'transform' && sources(nodes[c]).length === 0;
    const body = n.children.filter((c) => isBody(c) && nodes[c].on);
    const srcIds = n.children.filter((c) => !isBody(c) && !KINDS[nodes[c].kind].effector);
    const base = srcIds.flatMap((c) => evaluate(c, m, path));
    const b = bounds(base);
    if (!b) {
      return [];
    }
    let step = I;
    for (const t of body) {
      const node = nodes[t];
      step = mul(about([b.cx, b.cy], node.rot, node.scale / 100, node.dx, node.dy), step);
    }
    const out = [];
    let acc = I;
    const first = n.includeSource ? 0 : 1;
    for (let k = 1; k <= n.iterations; k += 1) {
      acc = n.start === 'accumulate' ? mul(step, acc) : step;
      if (n.keep === 'all' || k === n.iterations) {
        out.push(srcIds.flatMap((c) => evaluate(c, mul(acc, m), path)));
      }
    }
    if (first === 0) {
      out.unshift(base);
    }
    // Last Behind: later iterations are drawn first.
    return out.reverse().flat();
  }

  function hash(seed, i, k) {
    let h = (seed * 374761393 + i * 668265263 + k * 2246822519) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return ((h >>> 0) / 4294967295) * 2 - 1;
  }

  // A Random Effector's value for copy i and channel k. With Speed above 0 the
  // phase moves over time, and each value glides to the next random value.
  function randomAt(eff, i, k) {
    const phase = animate ? clock * eff.speed : 0;
    const step = Math.floor(phase);
    const f = phase - step;
    const smooth = f * f * (3 - 2 * f);
    const a = hash(eff.seed, i, k + step * 31);
    const b = hash(eff.seed, i, k + (step + 1) * 31);
    return a + (b - a) * smooth;
  }

  function fieldX() {
    const f = field();
    return f.x + (animate ? 220 * Math.sin(clock * 0.8) : 0);
  }

  function fieldAt(x) {
    const f = field();
    if (!f) {
      return 1;
    }
    return Math.min(1, Math.max(0, (x - (fieldX() - f.width / 2)) / f.width));
  }

  function hexToHsl(hex) {
    const v = parseInt(hex.slice(1), 16);
    const r = ((v >> 16) & 255) / 255;
    const g = ((v >> 8) & 255) / 255;
    const b = (v & 255) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    let h = 0;
    let sat = 0;
    if (max !== min) {
      const d = max - min;
      sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return [h, sat, l];
  }

  function hslToHex([h, sat, l]) {
    const k = (n) => (n + h / 30) % 12;
    const a = sat * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return '#' + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
  }

  // Applies an Effector's Hue, Saturation, Lightness and Opacity to a copy.
  function recolor(d, c) {
    if (d.kind === 'bool') {
      return { ...d, parts: d.parts.map((part) => part.map((x) => recolor(x, c))) };
    }
    const [h, sat, l] = hexToHsl(d.color);
    const clamp = (v) => Math.min(1, Math.max(0, v));
    return {
      ...d,
      color: hslToHex([(((h + c.hue) % 360) + 360) % 360, clamp(sat + c.sat / 100), clamp(l + c.light / 100)]),
      opacity: clamp((d.opacity === undefined ? 1 : d.opacity) + c.opacity / 100),
    };
  }

  // Cloner: copies of its children on a grid or around a circle, each changed
  // by the Effectors assigned to it.
  function evaluateCloner(n, m, path) {
    const src = sources(n);
    if (!src.length) {
      return [];
    }
    const offsets = [];
    if (n.distribution === 'grid') {
      const cx = Math.max(1, n.countX);
      const cy = Math.max(1, n.countY);
      for (let j = 0; j < cy; j += 1) {
        for (let i = 0; i < cx; i += 1) {
          offsets.push([(i - (cx - 1) / 2) * n.spacingX, (j - (cy - 1) / 2) * n.spacingY]);
        }
      }
    } else {
      for (let i = 0; i < n.radialCount; i += 1) {
        const a = -Math.PI / 2 + (i / n.radialCount) * Math.PI * 2;
        offsets.push([Math.cos(a) * n.radius, Math.sin(a) * n.radius]);
      }
    }
    const count = offsets.length;
    const effectors = n.effectors.map((e) => ({ ...e, node: nodes[e.id] })).filter((e) => e.node && e.node.on);
    const out = [];
    offsets.forEach((off, i) => {
      const child = src[i % src.length];
      const placed = mul(T(off[0], off[1]), m);
      const b = bounds(evaluate(child, placed, path));
      if (!b) {
        return;
      }
      let px = 0;
      let py = 0;
      let rot = 0;
      let scale = 0;
      const color = { hue: 0, sat: 0, light: 0, opacity: 0 };
      for (const e of effectors) {
        const eff = e.node;
        let w = (e.strength / 100) * (eff.fields ? fieldAt(b.cx) : 1);
        if (eff.kind === 'step') {
          const t = count > 1 ? i / (count - 1) : 0;
          // Animating plays End like a keyframed value: from Start up to End and back.
          const swing = animate ? 0.5 - 0.5 * Math.cos(clock * 1.3) : 1;
          const end = eff.start + (eff.end - eff.start) * swing;
          w *= (eff.start + (end - eff.start) * t) / 100;
        }
        if (eff.kind === 'random') {
          px += randomAt(eff, i, 1) * eff.px * w;
          py += randomAt(eff, i, 2) * eff.py * w;
          rot += randomAt(eff, i, 3) * eff.rot * w;
          scale += randomAt(eff, i, 4) * eff.scale * w;
          ['hue', 'sat', 'light', 'opacity'].forEach((key, k) => {
            color[key] += randomAt(eff, i, 5 + k) * eff[key] * w;
          });
        } else {
          px += eff.px * w;
          py += eff.py * w;
          rot += eff.rot * w;
          scale += eff.scale * w;
          ['hue', 'sat', 'light', 'opacity'].forEach((key) => {
            color[key] += eff[key] * w;
          });
        }
      }
      const changed = mul(about([b.cx, b.cy], rot, Math.max(0.05, 1 + scale / 100), px, py), placed);
      out.push(...evaluate(child, changed, path).map((d) => recolor(d, color)));
    });
    return out;
  }

  // ---------- Layout ----------

  root.classList.add('fd', 'gd');
  root.tabIndex = 0;
  root.setAttribute('role', 'application');
  root.setAttribute('aria-label', 'Generators demo');
  root.innerHTML = `
    <div class="fd-main">
      <div class="fd-toolbar gd-toolbar">
        <span class="fd-toolbar-label">Generators</span>
        <button type="button" data-add="boolean">${icon('boolean')}Live Boolean</button>
        <button type="button" data-add="repeat">${icon('repeat')}Repeat</button>
        <button type="button" data-add="cloner">${icon('cloner')}Cloner</button>
        <span class="fd-toolbar-label">Modifier</span>
        <button type="button" data-add="transform">${icon('transform')}Transform</button>
        <span class="fd-toolbar-label">Effectors</span>
        <button type="button" data-add="plain">${icon('effector')}Plain</button>
        <button type="button" data-add="random">${icon('effector')}Random</button>
        <button type="button" data-add="step">${icon('effector')}Step</button>
        <span class="fd-spacer"></span>
        <button type="button" class="fd-animate" aria-pressed="true">Animate</button>
        <button type="button" class="fd-reset">Start over</button>
      </div>
      <svg class="fd-svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid meet"></svg>
      <div class="fd-status"></div>
    </div>
    <div class="fd-side">
      <div class="fd-title">Object Manager</div>
      <div class="fd-tree gd-tree"></div>
      <div class="fd-title">Attributes</div>
      <div class="fd-attr"></div>
    </div>`;

  const $ = (selector) => root.querySelector(selector);
  const svg = $('.fd-svg');
  const tree = $('.fd-tree');
  const attr = $('.fd-attr');
  const status = $('.fd-status');
  let drag = null;
  let message = '';
  let messageTimer = 0;

  function icon(name) {
    const paths = {
      rect: '<rect x="3" y="5" width="14" height="10" rx="1" fill="none" stroke="currentColor" stroke-width="1.6"/>',
      circle: '<circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/>',
      polygon: '<path d="M10 3l7 5-2.7 8.5H5.7L3 8z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
      star: '<path d="M10 3l2.1 4.4 4.8.6-3.5 3.3.9 4.8L10 13.8 5.7 16.1l.9-4.8L3.1 8l4.8-.6z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
      boolean: '<circle cx="8" cy="10" r="5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12.5" cy="10" r="5" fill="currentColor" opacity=".5"/>',
      repeat: '<path d="M4 9a6 6 0 0 1 11-3M16 11a6 6 0 0 1-11 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M15 3v3h-3M5 17v-3h3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
      cloner: '<rect x="3" y="7" width="4" height="6" rx="1" fill="currentColor"/><rect x="8" y="7" width="4" height="6" rx="1" fill="currentColor" opacity=".7"/><rect x="13" y="7" width="4" height="6" rx="1" fill="currentColor" opacity=".45"/>',
      transform: '<path d="M10 3v14M3 10h14M10 3l-2 2M10 3l2 2M17 10l-2-2M17 10l-2 2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
      effector: '<circle cx="10" cy="10" r="2.5" fill="currentColor"/><path d="M10 2v3M10 15v3M2 10h3M15 10h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
      field: '<rect x="3" y="4" width="14" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5 14 15 6" stroke="currentColor" stroke-width="1.4"/>',
    };
    return '<svg class="fd-icon" viewBox="0 0 20 20" aria-hidden="true">' + paths[name] + '</svg>';
  }

  // ---------- Rendering ----------

  function el(name, attrs, parent) {
    const node = document.createElementNS(SVGNS, name);
    for (const [key, value] of Object.entries(attrs)) {
      node.setAttribute(key, value);
    }
    if (parent) {
      parent.appendChild(node);
    }
    return node;
  }

  let defId = 0;

  function drawShapes(parent, list, fill, attrs = {}) {
    for (const d of list) {
      if (d.kind === 'bool') {
        drawBoolean(parent, d, fill);
      } else {
        el('path', { d: d.d, fill: fill || d.color, 'fill-opacity': d.opacity === undefined ? 1 : d.opacity, 'data-path': d.path.join(' '), class: 'gd-shape', ...attrs }, parent);
      }
    }
  }

  // Booleans draw with SVG masks and clip paths; the fill comes from the first child.
  function drawBoolean(parent, b, fill) {
    const defs = svg.querySelector('defs');
    const color = fill || firstColor(b.parts[0]);
    const pathAttr = b.path.join(' ');
    const flatShapes = (list) => list.flatMap((d) => (d.kind === 'bool' ? flatShapes(d.parts.flat()) : [d]));
    if (b.mode === 'union' || b.parts.length < 2) {
      drawShapes(parent, b.parts.flat(), color, { 'data-path': pathAttr });
    } else if (b.mode === 'difference') {
      const id = 'gd-m' + defId++;
      const mask = el('mask', { id, maskUnits: 'userSpaceOnUse', x: -2000, y: -2000, width: 5000, height: 5000 }, defs);
      el('rect', { x: -2000, y: -2000, width: 5000, height: 5000, fill: '#fff' }, mask);
      flatShapes(b.parts.slice(1).flat()).forEach((d) => el('path', { d: d.d, fill: '#000' }, mask));
      const g = el('g', { mask: `url(#${id})` }, parent);
      drawShapes(g, b.parts[0], color, { 'data-path': pathAttr });
    } else if (b.mode === 'intersection') {
      let g = parent;
      for (const part of b.parts.slice(1)) {
        const id = 'gd-c' + defId++;
        const clip = el('clipPath', { id }, defs);
        flatShapes(part).forEach((d) => el('path', { d: d.d }, clip));
        g = el('g', { 'clip-path': `url(#${id})` }, g);
      }
      drawShapes(g, b.parts[0], color, { 'data-path': pathAttr });
    } else {
      const d = flatShapes(b.parts.flat()).map((s) => s.d).join('');
      el('path', { d, fill: color, 'fill-rule': 'evenodd', 'data-path': pathAttr, class: 'gd-shape' }, parent);
    }
  }

  function firstColor(list) {
    const d = list[0];
    return d.kind === 'bool' ? firstColor(d.parts[0]) : d.color;
  }

  function renderCanvas() {
    svg.innerHTML = '<defs></defs>';
    defId = 0;
    el('rect', { x: 0, y: 0, width: 960, height: 540, class: 'fd-board' }, svg);
    const scene = el('g', {}, svg);
    const all = roots.slice().reverse().flatMap((id) => evaluate(id, I, []));
    drawShapes(scene, all);

    // Outline what is selected.
    const selected = new Set(selection);
    const outlineGroup = el('g', { class: 'gd-sel' }, svg);
    const outlines = (list) => list.forEach((d) => {
      if (d.kind === 'bool') {
        outlines(d.parts.flat());
      } else if (d.path.some((p) => selected.has(p))) {
        el('path', { d: d.d }, outlineGroup);
      }
    });
    outlines(all);

    const f = field();
    if (f) {
      const fx = fieldX();
      const g = el('g', { class: 'fd-gizmo' }, svg);
      for (const x of [fx - f.width / 2, fx + f.width / 2]) {
        el('line', { x1: x, x2: x, y1: 0, y2: 540, 'stroke-width': 1.2, 'stroke-dasharray': '6 4' }, g);
      }
      el('circle', { cx: fx, cy: 522, r: 8, class: 'fd-handle', 'data-drag': 'field' }, g);
    }
  }

  function renderTree() {
    const rows = [];
    const walk = (ids, depth) => {
      for (const id of ids) {
        rows.push({ id, depth });
        walk(nodes[id].children, depth + 1);
      }
    };
    walk(roots, 0);
    const selected = new Set(selection);
    tree.innerHTML = rows.map(({ id, depth }) => {
      const n = nodes[id];
      const k = KINDS[n.kind];
      const parent = n.parent ? nodes[n.parent] : null;
      const check = k.generator || k.modifier || k.effector
        ? `<input type="checkbox" class="md-on" data-on="${id}" aria-label="${n.name} on"${n.on ? ' checked' : ''}>`
        : '';
      let arrows = '';
      if (parent && parent.kind === 'boolean') {
        const list = parent.children;
        const i = list.indexOf(id);
        arrows = `<span class="md-move"><button type="button" data-move="${id}" data-dir="-1" aria-label="Move up"${i > 0 ? '' : ' disabled'}>▲</button>` +
          `<button type="button" data-move="${id}" data-dir="1" aria-label="Move down"${i < list.length - 1 ? '' : ' disabled'}>▼</button></span>`;
      }
      const swatch = ['rect', 'circle', 'star', 'polygon'].includes(n.kind) ? `<i class="gd-swatch" style="background:${n.color}"></i>` : '';
      return `<div class="fd-row md-row${selected.has(id) ? ' selected' : ''}${n.on ? '' : ' off'}${n.kind === 'field' ? ' fd-row-field' : ''}"` +
        ` data-sel="${id}" data-kind="${n.kind}" style="padding-left:${8 + depth * 14}px">` +
        `${check}${icon(k.icon)}${swatch}<span>${n.name}</span>${arrows}</div>`;
    }).join('');
  }

  function num(id, key, label, value, min, max, unit) {
    return `<div class="fd-num nofield" data-node="${id}" data-key="${key}" data-min="${min}" data-max="${max}">` +
      `<span class="fd-num-label">${label}</span><span class="fd-num-value">${Math.round(value)}${unit ? ' ' + unit : ''}</span></div>`;
  }

  function choice(id, key, label, value, options) {
    return `<label class="fd-select"><span>${label}</span><select data-node="${id}" data-key="${key}">` +
      options.map(([v, text]) => `<option value="${v}"${v === value ? ' selected' : ''}>${text}</option>`).join('') + '</select></label>';
  }

  function tabsFor(n) {
    if (n.kind === 'cloner') {
      return [['object', 'Object'], ['effectors', 'Effectors']];
    }
    if (KINDS[n.kind].effector) {
      return [['object', 'Object'], ['fields', 'Fields']];
    }
    return [['object', 'Object']];
  }

  function objectTab(n) {
    const id = n.id;
    switch (n.kind) {
      case 'rect':
      case 'circle':
      case 'star':
      case 'polygon':
        return num(id, 'x', 'Position X', n.x, 0, 960, 'px') + num(id, 'y', 'Position Y', n.y, 0, 540, 'px') +
          num(id, 'w', 'Size', n.w, 10, 300, 'px') + num(id, 'rot', 'Rotation', n.rot, -180, 180, '°');
      case 'boolean':
        return choice(id, 'mode', 'Boolean Mode', n.mode, [['union', 'Union'], ['difference', 'Difference · first minus union of rest'],
          ['intersection', 'Intersection'], ['exclude', 'Exclude']]) +
          '<p class="fd-note">The first child is the base for Difference. Change the order with the arrows.</p>';
      case 'repeat':
        return num(id, 'iterations', 'Iterations', n.iterations, 1, 64, '') +
          choice(id, 'start', 'Each Iteration Starts From', n.start, [['source', 'From Source'], ['accumulate', 'Accumulate']]) +
          choice(id, 'keep', 'Keep', n.keep, [['all', 'All Iterations'], ['last', 'Last Only']]) +
          `<label class="fd-check"><input type="checkbox" data-node="${id}" data-key="includeSource"${n.includeSource ? ' checked' : ''}> Include Source</label>`;
      case 'cloner':
        return choice(id, 'distribution', 'Distribution', n.distribution, [['grid', 'Grid'], ['radial', 'Radial']]) +
          (n.distribution === 'grid'
            ? num(id, 'countX', 'Count X', n.countX, 1, 20, '') + num(id, 'countY', 'Count Y', n.countY, 0, 10, '') +
              num(id, 'spacingX', 'Spacing X', n.spacingX, 10, 200, 'px') + num(id, 'spacingY', 'Spacing Y', n.spacingY, 10, 200, 'px')
            : num(id, 'radialCount', 'Count', n.radialCount, 1, 32, '') + num(id, 'radius', 'Radius', n.radius, 10, 260, 'px'));
      case 'transform':
        return num(id, 'dx', 'Position X', n.dx, -100, 100, 'px') + num(id, 'dy', 'Position Y', n.dy, -100, 100, 'px') +
          num(id, 'rot', 'Rotation', n.rot, -180, 180, '°') + num(id, 'scale', 'Scale', n.scale, 50, 150, '%');
      case 'field':
        return num(id, 'width', 'Width', n.width, 40, 900, 'px');
      default: {
        let html = '';
        if (n.kind === 'random') {
          html += num(id, 'seed', 'Seed', n.seed, 0, 99, '') + num(id, 'speed', 'Speed', n.speed, 0, 5, '');
        }
        if (n.kind === 'step') {
          html += num(id, 'start', 'Start', n.start, 0, 100, '%') + num(id, 'end', 'End', n.end, 0, 100, '%');
        }
        html += '<p class="fd-note">Output Transform</p>' +
          num(id, 'px', n.kind === 'random' ? 'Position X range' : 'Position Offset X', n.px, -150, 150, 'px') +
          num(id, 'py', n.kind === 'random' ? 'Position Y range' : 'Position Offset Y', n.py, -150, 150, 'px') +
          num(id, 'rot', n.kind === 'random' ? 'Rotation range' : 'Rotation Offset', n.rot, -180, 180, '°') +
          num(id, 'scale', n.kind === 'random' ? 'Scale range' : 'Scale Offset', n.scale, -90, 150, '%') +
          '<p class="fd-note">Color</p>' +
          num(id, 'hue', 'Hue', n.hue, -180, 180, '°') +
          num(id, 'sat', 'Saturation', n.sat, -100, 100, '%') +
          num(id, 'light', 'Lightness', n.light, -100, 100, '%') +
          num(id, 'opacity', 'Opacity', n.opacity, -100, 0, '%');
        return html;
      }
    }
  }

  function effectorsTab(n) {
    let html = n.effectors.length ? '' : '<p class="fd-note">No Effectors yet.</p>';
    html += n.effectors.map((e) => `<div class="fd-layer gd-assign"><p>${nodes[e.id].name}</p>` +
      `<div class="fd-num nofield" data-assign="${n.id}:${e.id}" data-min="0" data-max="100"><span class="fd-num-label">Strength</span>` +
      `<span class="fd-num-value">${Math.round(e.strength)} %</span></div></div>`).join('');
    html += `<div class="gd-create"><select data-create-type="${n.id}"><option value="plain">Plain Effector</option>` +
      '<option value="random">Random Effector</option><option value="step">Step Effector</option></select>' +
      `<button type="button" data-create-assign="${n.id}">Create &amp; Assign</button></div>`;
    return html;
  }

  function fieldsTab(n) {
    if (n.fields) {
      return '<div class="fd-layer"><p><span class="fd-mask">Mask</span>Linear Field</p></div>' +
        '<p class="fd-note">The Effector acts only where the Field is strong.</p>';
    }
    return '<p class="fd-note">No Fields yet. The Effector acts on every copy.</p>' +
      `<div class="gd-create"><select disabled><option>Linear Field</option></select>` +
      `<button type="button" data-field-assign="${n.id}">Create &amp; Assign</button></div>`;
  }

  function renderAttributes() {
    const id = selection[selection.length - 1];
    if (!id || !nodes[id]) {
      attr.innerHTML = '<p class="fd-note">Select an object in the Object Manager or on the canvas.</p>';
      return;
    }
    const n = nodes[id];
    const list = tabsFor(n);
    let tab = tabs[id] || 'object';
    if (!list.some(([t]) => t === tab)) {
      tab = 'object';
    }
    const title = selection.length > 1 ? selection.length + ' objects · ' + n.name : n.name;
    let html = `<div class="fd-attr-head"><span>${title}</span></div><div class="fd-tabs" role="tablist">` +
      list.map(([t, label]) => `<button type="button" role="tab" class="fd-tab" data-tab="${t}" aria-selected="${t === tab}">${label}</button>`).join('') +
      '</div><div class="fd-tab-body">';
    html += tab === 'effectors' ? effectorsTab(n) : tab === 'fields' ? fieldsTab(n) : objectTab(n);
    attr.innerHTML = html + '</div>';
  }

  function renderStatus() {
    const current = nodes[selection[selection.length - 1]];
    let text = 'Click: wrap the selection · Shift-click: add inside the selected object · Shift-click in the Object Manager to select several.';
    if (current && current.kind === 'repeat') {
      text = 'Repeat is selected: Shift-click Transform to put it inside Repeat, where it runs once per iteration.';
    }
    status.textContent = message || text;
  }

  function flash(text) {
    message = text;
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => {
      message = '';
      renderStatus();
    }, 3200);
    renderStatus();
  }

  function render() {
    renderCanvas();
    renderTree();
    renderAttributes();
    renderStatus();
    $('.fd-animate').setAttribute('aria-pressed', String(animate));
    applyHighlights();
    startMotion();
  }

  // ---------- Creating ----------

  function selectedRoots() {
    const set = new Set(selection);
    return selection.filter((id) => {
      let p = nodes[id] && nodes[id].parent;
      while (p) {
        if (set.has(p)) {
          return false;
        }
        p = nodes[p].parent;
      }
      return Boolean(nodes[id]);
    });
  }

  function create(kind, shift) {
    const k = KINDS[kind];
    const picked = selectedRoots();
    const target = picked[picked.length - 1];
    let id;
    if (k.effector) {
      const host = target && nodes[target].kind === 'cloner' ? nodes[target] : null;
      // A click with a Cloner selected puts the Effector inside it and assigns it.
      if (host) {
        id = add(kind, host.id);
        host.effectors.push({ id, strength: 100 });
        flash(`${k.name} sits inside the ${host.name} and is assigned to it.`);
      } else {
        id = add(kind, null);
        flash(`${k.name} added on its own. Select a Cloner first and click it again, or assign it in a Cloner’s Effectors tab.`);
      }
    } else if (shift && target) {
      id = add(kind, target);
      flash(`${k.name} sits inside ${nodes[target].name}.`);
    } else if (picked.length) {
      // Wrap the selection where the first selected object sits.
      const first = picked[0];
      const parent = nodes[first].parent;
      const index = siblings(first).indexOf(first);
      picked.forEach(detach);
      const list = parent ? nodes[parent].children : roots;
      id = add(kind, parent, {}, Math.min(index, list.length));
      for (const p of picked) {
        nodes[p].parent = id;
        nodes[id].children.push(p);
      }
      flash(`${k.name} wraps the selection.`);
      if (kind === 'transform') {
        // Explain why a wrapping Transform does not loop.
        if (picked.some((p) => nodes[p].kind === 'repeat')) {
          flash('Transform now wraps Repeat, so it runs once, after the loop. To loop it, select Repeat and Shift-click Transform.');
        } else if (parent && nodes[parent].kind === 'repeat') {
          flash('Transform holds the Star, so it is part of the source and runs once. To loop it, select Repeat and Shift-click Transform.');
        }
      }
    } else {
      id = add(kind, null);
      flash(`${k.name} is empty: generators only use the objects inside them.`);
    }
    selection = [id];
    emit('create', { kind, shift: Boolean(shift), wrapped: picked.length, parentKind: nodes[id].parent ? nodes[nodes[id].parent].kind : null });
    render();
  }

  root.querySelectorAll('[data-add]').forEach((button) => {
    button.title = KINDS[button.dataset.add].effector
      ? 'Click with a Cloner selected: add it inside and assign it'
      : 'Click: wrap the selection · Shift-click: add inside the selected object';
    button.addEventListener('click', (event) => create(button.dataset.add, event.shiftKey));
  });

  // ---------- Selecting and editing ----------

  tree.addEventListener('click', (event) => {
    const move = event.target.closest('[data-move]');
    if (move) {
      const id = move.dataset.move;
      const list = siblings(id);
      const i = list.indexOf(id);
      const j = i + Number(move.dataset.dir);
      [list[i], list[j]] = [list[j], list[i]];
      emit('reorder', {});
      render();
      return;
    }
    if (event.target.matches('[data-on]')) {
      const n = nodes[event.target.dataset.on];
      n.on = event.target.checked;
      emit('toggle', { kind: n.kind, on: n.on });
      render();
      return;
    }
    const row = event.target.closest('.fd-row');
    if (!row) {
      return;
    }
    const id = row.dataset.sel;
    if (event.shiftKey || event.ctrlKey || event.metaKey) {
      selection = selection.includes(id) ? selection.filter((s) => s !== id) : [...selection, id];
    } else {
      selection = [id];
    }
    emit('select', { count: selection.length });
    render();
  });

  svg.addEventListener('pointerdown', (event) => {
    root.focus({ preventScroll: true });
    if (event.target.dataset && event.target.dataset.drag === 'field') {
      const f = field();
      drag = { kind: 'field', start: toWorld(event).x, x: f.x };
      try {
        svg.setPointerCapture(event.pointerId);
      } catch (error) {
        // Capture can fail for an already released pointer; the drag still works.
      }
      return;
    }
    const path = event.target.dataset && event.target.dataset.path;
    if (!path) {
      selection = [];
      render();
      return;
    }
    // A click picks the outermost object, as on Vecto's canvas.
    const id = path.split(' ')[0];
    selection = event.shiftKey ? [...new Set([...selection, id])] : [id];
    emit('select', { count: selection.length });
    render();
  });

  function toWorld(event) {
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(svg.getScreenCTM().inverse());
  }

  svg.addEventListener('pointermove', (event) => {
    if (drag && drag.kind === 'field') {
      field().x = drag.x + toWorld(event).x - drag.start;
      renderCanvas();
    }
  });
  svg.addEventListener('pointerup', () => {
    if (drag && drag.kind === 'field') {
      drag = null;
      emit('field-move', {});
    }
  });

  attr.addEventListener('click', (event) => {
    const tab = event.target.closest('.fd-tab');
    if (tab) {
      tabs[selection[selection.length - 1]] = tab.dataset.tab;
      emit('tab', { tab: tab.dataset.tab });
      render();
      return;
    }
    const assign = event.target.closest('[data-create-assign]');
    if (assign) {
      const host = nodes[assign.dataset.createAssign];
      const kind = attr.querySelector(`[data-create-type="${host.id}"]`).value;
      const id = add(kind, host.id);
      host.effectors.push({ id, strength: 100 });
      emit('create', { kind, shift: true, wrapped: 0, parentKind: 'cloner' });
      flash(`${KINDS[kind].name} created and assigned to the ${host.name}.`);
      render();
      return;
    }
    const fieldAssign = event.target.closest('[data-field-assign]');
    if (fieldAssign) {
      if (!field()) {
        add('field', null, { ...DEFAULTS.field });
      }
      nodes[fieldAssign.dataset.fieldAssign].fields = true;
      emit('field', {});
      flash('The Effector now acts only where the Linear Field is strong.');
      render();
    }
  });

  attr.addEventListener('change', (event) => {
    const t = event.target;
    if (!t.dataset.node) {
      return;
    }
    const n = nodes[t.dataset.node];
    n[t.dataset.key] = t.type === 'checkbox' ? t.checked : t.value;
    emit('setting', { kind: n.kind, key: t.dataset.key, value: n[t.dataset.key] });
    render();
  });

  // Scrub numbers sideways.
  attr.addEventListener('pointerdown', (event) => {
    const box = event.target.closest('.fd-num');
    if (!box) {
      return;
    }
    event.preventDefault();
    root.focus({ preventScroll: true });
    let get;
    let set;
    if (box.dataset.assign) {
      const [host, eff] = box.dataset.assign.split(':');
      const entry = nodes[host].effectors.find((e) => e.id === eff);
      get = () => entry.strength;
      set = (v) => (entry.strength = v);
    } else {
      const n = nodes[box.dataset.node];
      const key = box.dataset.key;
      get = () => n[key];
      set = (v) => {
        // Size keeps the proportions.
        if (key === 'w') {
          n.h = Math.round(v * (n.h / n.w));
        }
        n[key] = Math.round(v);
      };
    }
    drag = { kind: 'scrub', box, get, set, startX: event.clientX, start: get(), min: +box.dataset.min, max: +box.dataset.max };
    box.setPointerCapture(event.pointerId);
  });
  attr.addEventListener('pointermove', (event) => {
    if (!drag || drag.kind !== 'scrub') {
      return;
    }
    const step = (drag.max - drag.min) / 300;
    drag.set(Math.min(drag.max, Math.max(drag.min, drag.start + (event.clientX - drag.startX) * step)));
    drag.moved = true;
    renderCanvas();
    drag.box.querySelector('.fd-num-value').textContent = Math.round(drag.get()) + drag.box.querySelector('.fd-num-value').textContent.replace(/^-?[\d.]+/, '');
  });
  attr.addEventListener('pointerup', () => {
    if (drag && drag.kind === 'scrub') {
      if (drag.moved) {
        const n = nodes[drag.box.dataset.node];
        emit('setting', { kind: n ? n.kind : 'assign', key: drag.box.dataset.key || 'strength' });
      }
      drag = null;
      render();
    }
  });

  $('.fd-animate').addEventListener('click', () => {
    animate = !animate;
    render();
  });
  $('.fd-reset').addEventListener('click', () => {
    reset();
    render();
  });

  // ---------- Motion ----------

  let visible = true;
  let running = false;
  let last = null;

  function tick(now) {
    if (last !== null && !drag) {
      clock += Math.min(0.05, (now - last) / 1000);
    }
    last = now;
    const assigned = new Set(Object.values(nodes).flatMap((n) => (n.kind === 'cloner' && n.on ? n.effectors.map((e) => e.id) : [])));
    const moving = Object.values(nodes).some((n) => n.on && assigned.has(n.id) &&
      ((n.fields && field()) || (n.kind === 'random' && n.speed > 0) || n.kind === 'step'));
    if (animate && moving && visible) {
      renderCanvas();
      applyHighlights();
      requestAnimationFrame(tick);
    } else {
      running = false;
      last = null;
    }
  }

  function startMotion() {
    if (!running && animate && visible) {
      running = true;
      requestAnimationFrame(tick);
    }
  }

  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    startMotion();
  }).observe(root);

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

  reset();
  render();
  return { render, setHighlight };
};

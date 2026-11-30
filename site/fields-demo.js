// Fields demo: a small Vecto-like editor for the Fields tutorial.
//
// createFieldsDemo(root, { onEvent }) shows a Rectangle whose numbers can be
// driven by one Field. It mirrors Vecto's behaviour: the Field button inside a
// number creates and assigns a Field, dragging the Field from the Object Manager
// onto another number reuses it, a new layer is a Mask that scales the authored
// value, Points switches between Whole Object and Per Point, and inside a Cloner
// the layer's Clones setting decides whether every copy reads the Field at its
// own position.

window.createFieldsDemo = function createFieldsDemo(root, options = {}) {
  const emit = options.onEvent || (() => {});
  const SVGNS = 'http://www.w3.org/2000/svg';
  const BOARD = { w: 960, h: 540 };
  const CENTER = { x: 480, y: 270 };

  const state = {
    rect: { width: 64, height: 300 },
    cloner: null,
    rounding: null,
    glow: null,
    field: null,
    layers: {},
    // The object shown in Attributes, and the tab open for each object.
    selected: 'rect',
    tabs: {},
    heat: false,
    animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  };

  // Seconds of Field motion; it pauses while the reader drags a Field handle.
  let clock = 0;
  const SWEEP = 260;

  // Settings that can be driven, with the object that owns them.
  const TARGETS = {
    'rect.width': { owner: 'Rectangle', label: 'Width', get: () => state.rect.width, set: (v) => (state.rect.width = v), min: 4, max: 300, unit: 'px' },
    'rect.height': { owner: 'Rectangle', label: 'Height', get: () => state.rect.height, set: (v) => (state.rect.height = v), min: 4, max: 520, unit: 'px' },
    'cloner.count': { owner: 'Cloner', label: 'Count', get: () => state.cloner.count, set: (v) => (state.cloner.count = Math.round(v)), min: 1, max: 20, unit: '', noField: true },
    'cloner.spacing': { owner: 'Cloner', label: 'Spacing', get: () => state.cloner.spacing, set: (v) => (state.cloner.spacing = v), min: 10, max: 200, unit: 'px', noField: true },
    'rounding.radius': { owner: 'Rounding', label: 'Radius', get: () => state.rounding.radius, set: (v) => (state.rounding.radius = v), min: 0, max: 60, unit: 'px' },
    'glow.radius': { owner: 'Outer Glow', label: 'Radius', get: () => state.glow.radius, set: (v) => (state.glow.radius = v), min: 0, max: 60, unit: 'px' },
    'field.width': { owner: 'Field', label: 'Width', get: () => state.field.width, set: (v) => (state.field.width = v), min: 20, max: 960, unit: 'px', noField: true },
    'field.seed': { owner: 'Field', label: 'Seed', get: () => state.field.seed, set: (v) => (state.field.seed = Math.round(v)), min: 0, max: 999, unit: '', noField: true },
  };

  // A target, or a Value layer's From / To ("layer:<target>:from").
  function targetInfo(key) {
    if (TARGETS[key]) {
      return TARGETS[key];
    }
    const [, target, end] = key.split(':');
    const layer = state.layers[target];
    const factor = layer.blend === 'multiply' || layer.blend === 'divide';
    return {
      label: end === 'from' ? 'From' : 'To',
      get: () => layer[end],
      set: (v) => (layer[end] = v),
      min: factor ? 0 : -500,
      max: factor ? 4 : 500,
      unit: factor ? '\u00d7' : 'px',
      noField: true,
      decimals: factor,
    };
  }

  root.classList.add('fd');
  root.tabIndex = 0;
  root.setAttribute('role', 'application');
  root.setAttribute('aria-label', 'Fields demo. Click inside to use the keyboard shortcuts.');
  root.innerHTML = `
    <div class="fd-main">
      <div class="fd-toolbar">
        <span class="fd-toolbar-label">Add</span>
        <button type="button" data-add="cloner">${icon('cloner')}Cloner</button>
        <button type="button" data-add="rounding">${icon('rounding')}Rounding</button>
        <button type="button" data-add="glow">${icon('glow')}Outer Glow</button>
        <span class="fd-spacer"></span>
        <button type="button" class="fd-animate" aria-pressed="true">Animate</button>
        <button type="button" class="fd-heat" aria-pressed="false">Heat Map <kbd>Q</kbd></button>
        <button type="button" class="fd-reset">Start over</button>
      </div>
      <svg class="fd-svg"></svg>
      <div class="fd-status"></div>
    </div>
    <div class="fd-side">
      <div class="fd-title">Object Manager</div>
      <div class="fd-tree"></div>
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
  let view = { x: 0, y: 0, scale: 1 };

  function icon(name) {
    const paths = {
      rect: '<rect x="6" y="3" width="8" height="14" rx="1" fill="none" stroke="currentColor" stroke-width="1.6"/>',
      cloner: '<rect x="3" y="7" width="4" height="6" rx="1" fill="currentColor"/><rect x="8" y="7" width="4" height="6" rx="1" fill="currentColor" opacity=".7"/><rect x="13" y="7" width="4" height="6" rx="1" fill="currentColor" opacity=".45"/>',
      rounding: '<path d="M4 16V9a5 5 0 0 1 5-5h7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
      glow: '<circle cx="10" cy="10" r="3.5" fill="currentColor"/><circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".5"/>',
      field: '<rect x="3" y="4" width="14" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5 14 15 6" stroke="currentColor" stroke-width="1.4"/>',
      // The Shapes icon Vecto shows inside numbers that a Field can drive.
      shapes: '<path d="M7.2 2.8 3 10h8.4z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><rect x="11" y="11" width="6" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="6" cy="14" r="3" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    };
    return '<svg class="fd-icon" viewBox="0 0 20 20" aria-hidden="true">' + paths[name] + '</svg>';
  }

  // ---------- Field values ----------

  function hash(seed, index) {
    let h = (seed * 374761393 + index * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967295;
  }

  // Where the Linear Field is now: its set position plus the automatic sweep.
  function fieldX() {
    return state.field.x + (state.animate ? SWEEP * Math.sin(clock * 0.9) : 0);
  }

  // A Random Field's value for an item. While animating it glides from one
  // random value to the next, so the bars keep changing.
  function randomValue(index) {
    const seed = state.field.seed + 1;
    if (!state.animate) {
      return hash(seed, index);
    }
    const t = clock * 0.6;
    const step = Math.floor(t);
    const f = t - step;
    const smooth = f * f * (3 - 2 * f);
    const a = hash(seed, index * 7919 + step);
    const b = hash(seed, index * 7919 + step + 1);
    return a + (b - a) * smooth;
  }

  // The Field's 0..1 value at x for the item with this index.
  function fieldValue(x, index) {
    const field = state.field;
    if (!field) {
      return 1;
    }
    let value;
    if (field.kind === 'random') {
      value = randomValue(index);
    } else {
      value = Math.min(1, Math.max(0, (x - (fieldX() - field.width / 2)) / field.width));
    }
    return field.invert ? 1 - value : value;
  }

  // A Mask layer scales the value you set by the Field. A Value layer turns the
  // Field into a number between From and To and combines it with that value.
  function driven(target, x, index) {
    const base = TARGETS[target].get();
    const layer = state.layers[target];
    if (!layer) {
      return base;
    }
    const v = fieldValue(x, index);
    if (layer.mode === 'mask') {
      return base * v;
    }
    const value = layer.from + (layer.to - layer.from) * v;
    const result = {
      add: base + value,
      subtract: base - value,
      multiply: base * value,
      divide: value === 0 ? base : base / value,
      replace: value,
      min: Math.min(base, value),
      max: Math.max(base, value),
    }[layer.blend];
    return Math.min(TARGETS[target].max, Math.max(0, result));
  }

  // Starting From / To when a layer becomes a Value or changes its Blend.
  function valueDefaults(layer, target) {
    const base = TARGETS[target].get();
    if (layer.blend === 'multiply' || layer.blend === 'divide') {
      Object.assign(layer, { from: 1, to: 2 });
    } else if (layer.blend === 'add' || layer.blend === 'subtract') {
      Object.assign(layer, { from: 0, to: Math.round(base * 0.6) });
    } else {
      Object.assign(layer, { from: 0, to: Math.round(base) });
    }
  }

  // Where each copy sits, and where (and as which item) it reads a layer.
  function copies() {
    if (!state.cloner) {
      return [{ x: CENTER.x, index: 0 }];
    }
    const { count, spacing } = state.cloner;
    return Array.from({ length: count }, (_, i) => ({ x: CENTER.x + (i - (count - 1) / 2) * spacing, index: i }));
  }

  function readPoint(layer, copy, target) {
    // Same for All: every clone reads where the original sits. An FX works on
    // the Cloner's finished result, so it always reads where each copy is.
    if (state.cloner && layer.clones === 'same' && target !== 'glow.radius') {
      return { x: CENTER.x, index: 0, offset: copy.x - CENTER.x };
    }
    return { x: copy.x, index: copy.index, offset: 0 };
  }

  function layerValue(target, copy, xInObject) {
    const layer = state.layers[target];
    if (!layer) {
      return TARGETS[target].get();
    }
    const read = readPoint(layer, copy, target);
    const perPoint = layer.points === 'per-point' || (layer.points === 'default' && target === 'rounding.radius');
    const x = perPoint ? xInObject - read.offset : read.x;
    return driven(target, x, read.index);
  }

  // ---------- Geometry ----------

  function roundedPath(points, radii) {
    let d = '';
    const n = points.length;
    for (let i = 0; i < n; i += 1) {
      const p = points[i];
      const prev = points[(i + n - 1) % n];
      const next = points[(i + 1) % n];
      const toPrev = [prev[0] - p[0], prev[1] - p[1]];
      const toNext = [next[0] - p[0], next[1] - p[1]];
      const lenPrev = Math.hypot(...toPrev) || 1;
      const lenNext = Math.hypot(...toNext) || 1;
      const r = Math.max(0, Math.min(radii[i], lenPrev / 2, lenNext / 2));
      const a = [p[0] + (toPrev[0] / lenPrev) * r, p[1] + (toPrev[1] / lenPrev) * r];
      const b = [p[0] + (toNext[0] / lenNext) * r, p[1] + (toNext[1] / lenNext) * r];
      d += (i === 0 ? 'M' : 'L') + a[0].toFixed(1) + ' ' + a[1].toFixed(1);
      d += 'Q' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1);
    }
    return d + 'Z';
  }

  function barShape(copy) {
    const width = layerValue('rect.width', copy, copy.x);
    const left = copy.x - width / 2;
    const right = copy.x + width / 2;
    // Rectangle Height is read at the left and right corners in Per Point.
    const hLeft = layerValue('rect.height', copy, left);
    const hRight = layerValue('rect.height', copy, right);
    const points = [
      [left, CENTER.y - hLeft / 2],
      [right, CENTER.y - hRight / 2],
      [right, CENTER.y + hRight / 2],
      [left, CENTER.y + hLeft / 2],
    ];
    let radii = [0, 0, 0, 0];
    if (state.rounding) {
      radii = points.map((p) => layerValue('rounding.radius', copy, p[0]));
    }
    return { d: roundedPath(points, radii), height: Math.max(hLeft, hRight) };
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

  function fit() {
    const rect = svg.getBoundingClientRect();
    const w = rect.width || 1;
    const h = rect.height || 1;
    const scale = Math.min((w - 40) / BOARD.w, (h - 40) / BOARD.h);
    view = { scale, x: BOARD.w / 2 - w / 2 / scale, y: BOARD.h / 2 - h / 2 / scale };
  }

  function toWorld(event) {
    const rect = svg.getBoundingClientRect();
    return { x: view.x + (event.clientX - rect.left) / view.scale, y: view.y + (event.clientY - rect.top) / view.scale };
  }

  function renderCanvas() {
    const rect = svg.getBoundingClientRect();
    svg.setAttribute('viewBox', `${view.x} ${view.y} ${rect.width / view.scale} ${rect.height / view.scale}`);
    svg.innerHTML = '';
    const defs = el('defs', {}, svg);
    el('rect', { x: 0, y: 0, width: BOARD.w, height: BOARD.h, class: 'fd-board' }, svg);
    const px = 1 / view.scale;

    // Heat map: transparent at 0, translucent red at full influence.
    const field = state.field;
    const fx = field ? fieldX() : 0;
    if (state.heat && field && field.kind === 'linear') {
      const gradient = el('linearGradient', { id: 'fd-heat', x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
      el('stop', { offset: 0, 'stop-color': '#ff2a2a', 'stop-opacity': field.invert ? 0.55 : 0 }, gradient);
      el('stop', { offset: 1, 'stop-color': '#ff2a2a', 'stop-opacity': field.invert ? 0 : 0.55 }, gradient);
      const x0 = fx - field.width / 2;
      el('rect', { x: Math.max(0, x0), y: 0, width: Math.max(0, Math.min(BOARD.w, fx + field.width / 2) - Math.max(0, x0)), height: BOARD.h, fill: 'url(#fd-heat)' }, svg);
      const solidX = field.invert ? 0 : fx + field.width / 2;
      const solidW = field.invert ? Math.max(0, x0) : Math.max(0, BOARD.w - solidX);
      if (solidW > 0) {
        el('rect', { x: solidX, y: 0, width: solidW, height: BOARD.h, fill: '#ff2a2a', 'fill-opacity': 0.55 }, svg);
      }
    }

    const scene = el('g', {}, svg);
    copies().forEach((copy, i) => {
      const shape = barShape(copy);
      if (state.glow) {
        const radius = layerValue('glow.radius', copy, copy.x);
        if (radius > 0.5) {
          const filter = el('filter', { id: 'fd-glow-' + i, x: '-100%', y: '-100%', width: '300%', height: '300%' }, defs);
          el('feGaussianBlur', { stdDeviation: (radius / 2).toFixed(2) }, filter);
          el('path', { d: shape.d, fill: '#16C25A', opacity: 1, filter: `url(#fd-glow-${i})` }, scene);
        }
      }
      el('path', { d: shape.d, fill: '#5B8DEF', class: 'fd-bar' }, scene);
    });

    // The Linear Field's band and handles.
    if (field && field.kind === 'linear') {
      const x0 = fx - field.width / 2;
      const x1 = fx + field.width / 2;
      const g = el('g', { class: 'fd-gizmo' }, svg);
      for (const x of [x0, x1]) {
        el('line', { x1: x, x2: x, y1: -20, y2: BOARD.h + 20, 'stroke-width': 1.5 * px, 'stroke-dasharray': `${6 * px} ${4 * px}` }, g);
      }
      el('line', { x1: x0, x2: x1, y1: BOARD.h + 14, y2: BOARD.h + 14, 'stroke-width': 2 * px, class: 'fd-arrow' }, g);
      el('text', { x: field.invert ? x1 : x0, y: BOARD.h + 34, 'font-size': 13 * px, 'text-anchor': 'middle' }, g).textContent = '0%';
      el('text', { x: field.invert ? x0 : x1, y: BOARD.h + 34, 'font-size': 13 * px, 'text-anchor': 'middle' }, g).textContent = '100%';
      el('circle', { cx: fx, cy: BOARD.h + 14, r: 8 * px, class: 'fd-handle', 'data-drag': 'move' }, g);
      for (const [x, side] of [[x0, 'left'], [x1, 'right']]) {
        el('rect', { x: x - 6 * px, y: BOARD.h / 2 - 6 * px, width: 12 * px, height: 12 * px, class: 'fd-handle', 'data-drag': side }, g);
      }
    }

  }

  // Redraws everything: canvas and panels.
  function render() {
    renderCanvas();
    renderTree();
    renderAttributes();
    renderStatus();
    $('.fd-heat').setAttribute('aria-pressed', String(state.heat));
    $('.fd-animate').setAttribute('aria-pressed', String(state.animate));
    applyHighlights();
    startMotion();
    root.querySelectorAll('[data-add]').forEach((button) => {
      button.disabled = Boolean(state[button.dataset.add]);
    });
  }

  function renderTree() {
    const rows = [];
    let depth = 0;
    if (state.cloner) {
      rows.push({ id: 'cloner', name: 'Cloner', icon: 'cloner', depth: depth++ });
    }
    if (state.rounding) {
      rows.push({ id: 'rounding', name: 'Rounding', icon: 'rounding', depth: depth++ });
    }
    rows.push({ id: 'rect', name: 'Rectangle', icon: 'rect', depth });
    if (state.glow) {
      rows.push({ id: 'glow', name: 'Outer Glow', icon: 'glow', depth: (state.cloner ? 0 : depth) + 1, fx: true });
    }
    if (state.field) {
      rows.push({ id: 'field', name: fieldName(), icon: 'field', depth: 0, field: true });
    }
    tree.innerHTML = rows.map((row) =>
      `<div class="fd-row${row.field ? ' fd-row-field' : ''}${row.fx ? ' fd-row-fx' : ''}${state.selected === row.id ? ' selected' : ''}"` +
      ` data-sel="${row.id}" style="padding-left:${8 + row.depth * 16}px"` +
      (row.field ? ' draggable="true" title="Click to select. Drag onto a number to drive it with this Field."' : '') +
      `>${icon(row.icon)}<span>${row.name}</span>${row.field ? '<em>drag me</em>' : ''}</div>`).join('');
    const fieldRow = tree.querySelector('.fd-row-field');
    if (fieldRow) {
      fieldRow.addEventListener('dragstart', (event) => {
        event.dataTransfer.setData('text/plain', 'vecto-field');
        event.dataTransfer.effectAllowed = 'link';
        root.classList.add('fd-dragging');
      });
      fieldRow.addEventListener('dragend', () => root.classList.remove('fd-dragging'));
    }
  }

  function fieldName() {
    return state.field.kind === 'random' ? 'Random Field' : 'Linear Field';
  }

  function numberInput(target) {
    const t = targetInfo(target);
    const value = t.get();
    const bound = Boolean(state.layers[target]);
    const number = t.decimals ? value.toFixed(2) : Math.round(value);
    const shown = t.unit ? number + ' ' + t.unit : number;
    const button = t.noField ? '' :
      `<button type="button" class="fd-fieldbtn${bound ? ' bound' : ''}" data-fieldbtn="${target}" aria-label="${bound ? 'Driven by ' + fieldName() : 'Drive ' + t.label + ' with a Field'}" title="${bound ? 'Driven by ' + fieldName() : 'Create and assign a Field'}">${icon('shapes')}</button>`;
    return `<div class="fd-num${t.noField ? ' nofield' : ''}" data-target="${target}"><span class="fd-num-label">${t.label}</span><span class="fd-num-value">${shown}</span>${button}</div>`;
  }

  function select(name, value, choices, label) {
    return `<label class="fd-select"><span>${label}</span><select data-select="${name}">` +
      choices.map(([v, text]) => `<option value="${v}"${v === value ? ' selected' : ''}>${text}</option>`).join('') +
      '</select></label>';
  }

  const OWNER = {
    rect: { name: 'Rectangle', numbers: ['rect.width', 'rect.height'], tabs: [['object', 'Object'], ['fields', 'Fields']] },
    cloner: { name: 'Cloner', numbers: ['cloner.count', 'cloner.spacing'], tabs: [['object', 'Object']] },
    rounding: { name: 'Rounding', numbers: ['rounding.radius'], tabs: [['object', 'Object'], ['fields', 'Fields']] },
    glow: { name: 'Outer Glow', numbers: ['glow.radius'], tabs: [['object', 'Object'], ['fields', 'Fields']] },
    field: { name: 'Field', numbers: [], tabs: [['object', 'Object'], ['remap', 'Remap']] },
  };

  const LAYER_NAMES = {
    'rect.width': 'Width', 'rect.height': 'Height', 'rounding.radius': 'Radius', 'glow.radius': 'Radius',
  };

  function layerRow(target, layer) {
    const value = layer.mode === 'value';
    let controls = select('mode:' + target, layer.mode, [['mask', 'Mask'], ['value', 'Value']], 'Mode');
    if (value) {
      controls += select('blend:' + target, layer.blend, [['add', 'Add'], ['subtract', 'Subtract'], ['multiply', 'Multiply'],
        ['divide', 'Divide'], ['replace', 'Replace'], ['min', 'Min'], ['max', 'Max']], 'Blend');
      controls += numberInput('layer:' + target + ':from') + numberInput('layer:' + target + ':to');
    }
    if (target !== 'glow.radius') {
      controls += select('points:' + target, layer.points, [['default', 'Default'], ['whole', 'Whole Object'], ['per-point', 'Per Point']], 'Points');
    }
    if (state.cloner && target !== 'glow.radius') {
      controls += select('clones:' + target, layer.clones, [['same', 'Same for All'], ['individual', 'Individual'], ['all', 'Individual (All Cloners)']], 'Clones');
    }
    const shared = state.cloner && layer.clones === 'same' && target !== 'glow.radius' && state.field.kind === 'linear';
    const hint = shared ? '<p class="fd-hint">Same for All: every copy reads where the original sits. Pick Individual to vary the copies.</p>' : '';
    return `<div class="fd-layer"><p><span class="fd-mask">${value ? 'Value' : 'Mask'}</span>${fieldName()} → ${LAYER_NAMES[target]}</p>${controls}${hint}</div>`;
  }

  function renderAttributes() {
    let selected = state.selected;
    if ((selected !== 'rect' && !state[selected]) || (selected === 'field' && !state.field)) {
      selected = state.selected = 'rect';
    }
    const owner = OWNER[selected];
    let tab = state.tabs[selected] || 'object';
    if (!owner.tabs.some(([id]) => id === tab)) {
      tab = 'object';
    }
    const title = selected === 'field' ? fieldName() : owner.name;
    let html = `<div class="fd-attr-head"><span>${title}</span></div><div class="fd-tabs" role="tablist">` +
      owner.tabs.map(([id, label]) => `<button type="button" role="tab" class="fd-tab" data-tab="${id}" aria-selected="${id === tab}">${label}</button>`).join('') +
      '</div><div class="fd-tab-body">';

    if (tab === 'object' && selected === 'field') {
      html += select('kind', state.field.kind, [['linear', 'Linear Field'], ['random', 'Random Field']], 'Field');
      html += state.field.kind === 'linear' ? numberInput('field.width') : numberInput('field.seed');
    } else if (tab === 'object') {
      html += owner.numbers.map(numberInput).join('');
    } else if (tab === 'remap') {
      html += `<label class="fd-check"><input type="checkbox" data-invert${state.field.invert ? ' checked' : ''}> Invert</label>` +
        '<p class="fd-note">Swaps the Field\u2019s 0% and 100% sides.</p>';
    } else {
      const layers = owner.numbers.filter((target) => state.layers[target]);
      html += layers.length
        ? layers.map((target) => layerRow(target, state.layers[target])).join('')
        : '<p class="fd-note">No Field drives this object yet. Use the Field button inside one of its numbers, or drag a Field onto it.</p>';
    }
    attr.innerHTML = html + '</div>';
  }

  function renderStatus() {
    let text = message;
    if (!text) {
      if (!state.field) {
        text = 'Click the Field button inside Height to drive it with a Field.';
      } else if (state.field.kind === 'linear') {
        text = 'Drag the Field’s round handle to move it, or a square handle to change its Width.';
      } else {
        text = 'Random Field: every item gets its own value. Change the Seed for another pattern.';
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
    }, 2600);
    renderStatus();
  }

  // ---------- Editing ----------

  function bind(target) {
    if (!state.field) {
      // Centred on the Rectangle, so it starts at half strength.
      state.field = { kind: 'linear', x: CENTER.x, width: 400, seed: 1, invert: false };
    }
    state.layers[target] = { mode: 'mask', blend: 'add', from: 0, to: 0, points: 'default', clones: 'same' };
    emit('bind', { target });
    flash(fieldName() + ' now drives ' + TARGETS[target].owner + ' ' + TARGETS[target].label + '.');
    render();
  }

  attr.addEventListener('click', (event) => {
    const button = event.target.closest('[data-fieldbtn]');
    if (!button) {
      return;
    }
    const target = button.dataset.fieldbtn;
    if (state.layers[target]) {
      flash(TARGETS[target].label + ' is driven by ' + fieldName() + '.');
      return;
    }
    if (state.field) {
      // Vecto would create another Field here; reuse is a drag.
      flash('This button creates a new Field. To reuse ' + fieldName() + ', drag it from the Object Manager onto ' + TARGETS[target].label + '.');
      return;
    }
    bind(target);
  });

  attr.addEventListener('change', (event) => {
    const select = event.target.dataset.select;
    if (event.target.matches('[data-invert]')) {
      state.field.invert = event.target.checked;
      emit('field-shape', { what: 'invert' });
    } else if (select === 'kind') {
      state.field.kind = event.target.value;
      if (state.field.kind === 'random') {
        // Random Fields follow the item order, so they have no heat map.
        state.heat = false;
      }
      emit('kind', { kind: state.field.kind, cloner: Boolean(state.cloner) });
    } else if (select && select.startsWith('mode:')) {
      const target = select.slice(5);
      const layer = state.layers[target];
      layer.mode = event.target.value;
      if (layer.mode === 'value') {
        valueDefaults(layer, target);
      }
      emit('mode', { mode: layer.mode, target });
    } else if (select && select.startsWith('blend:')) {
      const target = select.slice(6);
      const layer = state.layers[target];
      layer.blend = event.target.value;
      valueDefaults(layer, target);
      emit('blend', { blend: layer.blend, target });
    } else if (select && select.startsWith('points:')) {
      state.layers[select.slice(7)].points = event.target.value;
      emit('points', { mode: event.target.value, target: select.slice(7) });
    } else if (select && select.startsWith('clones:')) {
      state.layers[select.slice(7)].clones = event.target.value;
      emit('clones', { mode: event.target.value });
    }
    render();
  });

  attr.addEventListener('click', (event) => {
    const tab = event.target.closest('.fd-tab');
    if (tab) {
      state.tabs[state.selected] = tab.dataset.tab;
      emit('tab', { owner: state.selected, tab: tab.dataset.tab });
      render();
    }
  });

  tree.addEventListener('click', (event) => {
    const row = event.target.closest('.fd-row');
    if (row) {
      state.selected = row.dataset.sel;
      emit('select', { owner: state.selected });
      render();
    }
  });

  // Dropping the Field onto a number reuses it.
  attr.addEventListener('dragover', (event) => {
    const num = event.target.closest('.fd-num:not(.nofield)');
    if (num) {
      event.preventDefault();
      num.classList.add('drop');
    }
  });
  attr.addEventListener('dragleave', (event) => {
    const num = event.target.closest('.fd-num');
    if (num) {
      num.classList.remove('drop');
    }
  });
  attr.addEventListener('drop', (event) => {
    const num = event.target.closest('.fd-num:not(.nofield)');
    root.classList.remove('fd-dragging');
    if (!num || !state.field) {
      return;
    }
    event.preventDefault();
    const target = num.dataset.target;
    if (!state.layers[target]) {
      bind(target);
    }
  });

  // Scrubbing numbers: drag sideways on a value.
  attr.addEventListener('pointerdown', (event) => {
    const num = event.target.closest('.fd-num');
    if (!num || event.target.closest('[data-fieldbtn]')) {
      return;
    }
    event.preventDefault();
    root.focus({ preventScroll: true });
    const target = num.dataset.target;
    drag = { kind: 'scrub', target, startX: event.clientX, start: targetInfo(target).get() };
    num.setPointerCapture(event.pointerId);
  });
  attr.addEventListener('pointermove', (event) => {
    if (!drag || drag.kind !== 'scrub') {
      return;
    }
    const t = targetInfo(drag.target);
    const step = (t.max - t.min) / 300;
    t.set(Math.min(t.max, Math.max(t.min, drag.start + (event.clientX - drag.startX) * step)));
    if (drag.target === 'field.width') {
      emit('field-shape', { what: 'width' });
    }
    render();
  });
  attr.addEventListener('pointerup', () => {
    if (drag && drag.kind === 'scrub') {
      emit('scrub', { target: drag.target });
      drag = null;
    }
  });

  // Field handles on the canvas.
  svg.addEventListener('pointerdown', (event) => {
    root.focus({ preventScroll: true });
    const handle = event.target.dataset && event.target.dataset.drag;
    if (!handle || !state.field) {
      return;
    }
    event.preventDefault();
    drag = { kind: handle, start: toWorld(event), field: { ...state.field } };
    try {
      svg.setPointerCapture(event.pointerId);
    } catch (error) {
      // Capture can fail for an already released pointer; the drag still works.
    }
  });
  svg.addEventListener('pointermove', (event) => {
    if (!drag || drag.kind === 'scrub') {
      return;
    }
    const point = toWorld(event);
    const dx = point.x - drag.start.x;
    const f = drag.field;
    if (drag.kind === 'move') {
      state.field.x = Math.min(BOARD.w + 200, Math.max(-200, f.x + dx));
    } else if (drag.kind === 'right') {
      state.field.width = Math.max(20, f.width + dx * 2);
    } else {
      state.field.width = Math.max(20, f.width - dx * 2);
    }
    drag.moved = true;
    render();
  });
  svg.addEventListener('pointerup', () => {
    if (drag && drag.kind !== 'scrub' && drag.moved) {
      emit(drag.kind === 'move' ? 'field-move' : 'field-shape', { what: 'width' });
    }
    drag = null;
  });

  root.querySelectorAll('[data-add]').forEach((button) => {
    button.addEventListener('click', () => {
      const kind = button.dataset.add;
      if (kind === 'cloner') {
        state.cloner = { count: 10, spacing: 84 };
        flash('The Cloner wraps the Rectangle and repeats it.');
      } else if (kind === 'rounding') {
        state.rounding = { radius: 30 };
        flash('Rounding wraps the Rectangle and rounds its corners.');
      } else {
        state.glow = { radius: 30 };
        flash('Outer Glow adds a glow around the result.');
      }
      state.selected = kind;
      emit('add', { kind });
      render();
    });
  });

  function toggleHeat() {
    if (!state.field || state.field.kind !== 'linear') {
      flash(state.field ? 'Random Fields have no heat map: their values follow the item order, not the canvas.' : 'Create a Field first.');
      return;
    }
    state.heat = !state.heat;
    emit('heat', { on: state.heat });
    render();
  }

  $('.fd-heat').addEventListener('click', toggleHeat);
  root.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() === 'q' && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      toggleHeat();
    }
  });
  $('.fd-reset').addEventListener('click', () => {
    Object.assign(state, { rect: { width: 64, height: 300 }, cloner: null, rounding: null, glow: null, field: null, layers: {}, heat: false, selected: 'rect', tabs: {} });
    render();
  });

  let visible = true;
  let running = false;
  let last = null;

  function tick(now) {
    if (last !== null && (!drag || drag.kind === 'scrub')) {
      clock += Math.min(0.05, (now - last) / 1000);
    }
    last = now;
    if (state.animate && state.field && visible) {
      renderCanvas();
      applyHighlights();
      requestAnimationFrame(tick);
    } else {
      running = false;
      last = null;
    }
  }

  function startMotion() {
    if (!running && state.animate && state.field && visible) {
      running = true;
      requestAnimationFrame(tick);
    }
  }

  $('.fd-animate').addEventListener('click', () => {
    state.animate = !state.animate;
    if (state.field && state.field.kind === 'linear') {
      // Keep the Field where it is when the motion stops or starts.
      const offset = SWEEP * Math.sin(clock * 0.9);
      state.field.x += state.animate ? -offset : offset;
    }
    render();
  });

  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    startMotion();
  }).observe(root);

  new ResizeObserver(() => {
    fit();
    render();
  }).observe(svg);


  // ---------- Lesson highlights ----------

  // CSS selectors of the controls the current lesson talks about. They are
  // outlined after every redraw, because the panels are rebuilt often.
  let highlights = [];

  function applyHighlights() {
    root.querySelectorAll('.hl').forEach((node) => node.classList.remove('hl'));
    for (const selector of highlights) {
      root.querySelectorAll(selector).forEach((node) => node.classList.add('hl'));
    }
  }

  // Scrolls a panel so its first outlined control is visible.
  function revealHighlight() {
    const first = root.querySelector('.hl');
    const panel = first && first.closest('.fd-attr');
    if (!panel) {
      return;
    }
    const top = first.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop;
    if (top < panel.scrollTop || top > panel.scrollTop + panel.clientHeight - 40) {
      panel.scrollTop = Math.max(0, top - 40);
    }
  }

  function setHighlight(selectors) {
    highlights = selectors || [];
    applyHighlights();
    revealHighlight();
  }

  return { render, setHighlight };
};

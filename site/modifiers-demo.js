// Modifiers demo: a small Vecto-like editor for the Modifiers tutorial.
//
// createModifiersDemo(root, { onEvent }) deforms the Vecto wordmark with a stack
// of Wave, Bend, Twist and Taper modifiers. As in Vecto, a plain click on a
// modifier wraps the selection (Shift puts it inside the object instead), the
// stack works from the inside out, a check mark switches a modifier off without
// touching the shape, and a Field in a modifier's Fields tab limits where it
// deforms, read at every point. The deformation maths comes from the home page
// demo (index.html).

window.createModifiersDemo = function createModifiersDemo(root, options = {}) {
  const emit = options.onEvent || (() => {});
  const SVGNS = 'http://www.w3.org/2000/svg';
  const POLYS = window.VECTO_WORDMARK_POLYS;
  const WIDTH = 430;
  const MID = 40;

  const KINDS = {
    wave: {
      name: 'Wave',
      params: { amplitude: 18, frequency: 2, phase: 0 },
      numbers: [
        ['amplitude', 'Amplitude', 0, 60, 'px'],
        ['frequency', 'Frequency', 0, 8, '', 1],
        ['phase', 'Phase', 0, 360, '°'],
      ],
    },
    bend: { name: 'Bend', params: { strength: 70 }, numbers: [['strength', 'Strength', -180, 180, '°']] },
    twist: { name: 'Twist', params: { strength: 180 }, numbers: [['strength', 'Strength', -360, 360, '°']] },
    taper: { name: 'Taper', params: { amount: 50 }, numbers: [['amount', 'Amount', 0, 100, '%']] },
  };

  const state = {
    // Modifiers in the order they apply: those inside the text first, then the
    // wrappers from the innermost outwards.
    mods: [],
    selected: 'text',
    tabs: {},
    field: null,
    animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
  let nextId = 1;
  let clock = 0;

  root.classList.add('fd', 'md');
  root.tabIndex = 0;
  root.setAttribute('role', 'application');
  root.setAttribute('aria-label', 'Modifiers demo');
  root.innerHTML = `
    <div class="fd-main">
      <div class="fd-toolbar">
        <span class="fd-toolbar-label">Add</span>
        ${Object.entries(KINDS).map(([kind, k]) => `<button type="button" data-add="${kind}">${icon(kind)}${k.name}</button>`).join('')}
        <span class="fd-spacer"></span>
        <button type="button" class="fd-animate" aria-pressed="true">Animate</button>
        <button type="button" class="fd-reset">Start over</button>
      </div>
      <svg class="fd-svg" viewBox="-70 -150 570 380" preserveAspectRatio="xMidYMid meet"></svg>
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

  function icon(name) {
    const paths = {
      text: '<path d="M4 5h12M10 5v11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
      wave: '<path d="M2 10c2-4 4-4 6 0s4 4 6 0 4-4 4-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
      bend: '<path d="M3 14c3-8 11-8 14 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
      twist: '<path d="M3 6c5 0 9 8 14 8M3 14c5 0 9-8 14-8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
      taper: '<path d="M3 5l14 3v4L3 15z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
      field: '<rect x="3" y="4" width="14" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5 14 15 6" stroke="currentColor" stroke-width="1.4"/>',
      shapes: '<path d="M7.2 2.8 3 10h8.4z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><rect x="11" y="11" width="6" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="6" cy="14" r="3" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    };
    return '<svg class="fd-icon" viewBox="0 0 20 20" aria-hidden="true">' + paths[name] + '</svg>';
  }

  // ---------- Deformation ----------

  function fieldX() {
    return state.field.x + (state.animate ? 170 * Math.sin(clock * 0.8) : 0);
  }

  // The Field's 0..1 value at x (Linear: 0 on the left of its band, 1 on the right).
  function fieldAt(x) {
    const f = state.field;
    return Math.min(1, Math.max(0, (x - (fieldX() - f.width / 2)) / f.width));
  }

  const DEFORM = {
    wave(p, m) {
      const phase = ((m.params.phase + (state.animate ? clock * 90 : 0)) * Math.PI) / 180;
      return [p[0], p[1] + m.params.amplitude * Math.sin((p[0] / WIDTH) * Math.PI * 2 * m.params.frequency + phase)];
    },
    bend(p, m) {
      const angle = (m.params.strength * Math.PI) / 180;
      if (Math.abs(angle) < 0.001) {
        return p;
      }
      const radius = WIDTH / angle;
      const theta = (p[0] - WIDTH / 2) / radius;
      const r = radius - (p[1] - MID);
      return [WIDTH / 2 + r * Math.sin(theta), MID + radius - r * Math.cos(theta)];
    },
    twist(p, m) {
      const angle = (m.params.strength * Math.PI) / 180;
      return [p[0], MID + (p[1] - MID) * Math.cos((angle * (p[0] - WIDTH / 2)) / WIDTH)];
    },
    taper(p, m) {
      return [p[0], MID + (p[1] - MID) * (1 - (m.params.amount / 100) * (p[0] / WIDTH))];
    },
  };

  // Every point runs through the switched-on modifiers in order. A modifier with
  // a Field deforms each point as strongly as the Field is where that point
  // started.
  function deform(point) {
    let p = point;
    for (const m of state.mods) {
      if (!m.on) {
        continue;
      }
      const moved = DEFORM[m.kind](p, m);
      const amount = m.field && state.field ? fieldAt(point[0]) : 1;
      p = [p[0] + (moved[0] - p[0]) * amount, p[1] + (moved[1] - p[1]) * amount];
    }
    return p;
  }

  // ---------- Hierarchy ----------

  const wraps = () => state.mods.filter((m) => m.place === 'wrap');
  const inside = () => state.mods.filter((m) => m.place === 'child');
  const find = (id) => state.mods.find((m) => m.id === id);

  // Object Manager rows: wrappers outermost first, then the text and the
  // modifiers inside it.
  function rows() {
    const out = [];
    const outer = wraps().slice().reverse();
    outer.forEach((m, depth) => out.push({ id: m.id, mod: m, depth }));
    out.push({ id: 'text', depth: outer.length });
    inside().forEach((m) => out.push({ id: m.id, mod: m, depth: outer.length + 1 }));
    if (state.field) {
      out.push({ id: 'field', depth: 0 });
    }
    return out;
  }

  function add(kind, shift) {
    const k = KINDS[kind];
    const mod = { id: 'm' + nextId++, kind, on: true, place: shift ? 'child' : 'wrap', params: { ...k.params }, field: false };
    const selected = find(state.selected);
    if (shift) {
      // Inside the text: after the modifiers already there.
      state.mods.splice(inside().length, 0, mod);
    } else if (selected && selected.place === 'wrap') {
      // Wraps the selected modifier: right outside it.
      state.mods.splice(state.mods.indexOf(selected) + 1, 0, mod);
    } else {
      // Wraps the text: the innermost wrapper.
      state.mods.splice(inside().length, 0, mod);
    }
    state.selected = mod.id;
    emit('add', { kind, place: mod.place });
    flash(shift ? `${k.name} sits inside the text and changes it.` : `${k.name} wraps the selection.`);
    render();
  }

  // Moves a modifier one step outwards (later) or inwards (earlier) in its group.
  function move(id, outwards) {
    const mod = find(id);
    const group = state.mods.filter((m) => m.place === mod.place);
    const i = group.indexOf(mod);
    const j = i + (outwards ? 1 : -1);
    if (j < 0 || j >= group.length) {
      return;
    }
    const a = state.mods.indexOf(group[i]);
    const b = state.mods.indexOf(group[j]);
    [state.mods[a], state.mods[b]] = [state.mods[b], state.mods[a]];
    emit('reorder', {});
    render();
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

  const toPath = (polys) => polys.map((pl) => 'M' + pl.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z').join('');

  function renderCanvas() {
    svg.innerHTML = '';
    el('rect', { x: -60, y: -140, width: 550, height: 360, rx: 4, class: 'fd-board' }, svg);
    el('path', { d: toPath(POLYS), class: 'md-source' }, svg);
    el('path', { d: toPath(POLYS.map((pl) => pl.map(deform))), class: 'md-result', 'fill-rule': 'evenodd' }, svg);

    if (state.field) {
      const fx = fieldX();
      const x0 = fx - state.field.width / 2;
      const x1 = fx + state.field.width / 2;
      const g = el('g', { class: 'fd-gizmo' }, svg);
      for (const x of [x0, x1]) {
        el('line', { x1: x, x2: x, y1: -140, y2: 220, 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }, g);
      }
      el('line', { x1: x0, x2: x1, y1: 205, y2: 205, 'stroke-width': 1.6 }, g);
      el('text', { x: x0, y: 196, 'font-size': 11, 'text-anchor': 'middle' }, g).textContent = '0%';
      el('text', { x: x1, y: 196, 'font-size': 11, 'text-anchor': 'middle' }, g).textContent = '100%';
      el('circle', { cx: fx, cy: 205, r: 7, class: 'fd-handle', 'data-drag': 'move' }, g);
    }
  }

  function renderTree() {
    tree.innerHTML = rows().map((row) => {
      const pad = `padding-left:${8 + row.depth * 16}px`;
      const selected = state.selected === row.id ? ' selected' : '';
      if (row.id === 'text') {
        return `<div class="fd-row${selected}" data-sel="text" style="${pad}">${icon('text')}<span>Vecto</span></div>`;
      }
      if (row.id === 'field') {
        return `<div class="fd-row fd-row-field${selected}" data-sel="field" style="${pad}" draggable="true" ` +
          `title="Click to select. Drag onto Deformation to reuse it.">${icon('field')}<span>Linear Field</span><em>drag me</em></div>`;
      }
      const m = row.mod;
      const group = state.mods.filter((x) => x.place === m.place);
      const canOut = group.indexOf(m) < group.length - 1;
      const canIn = group.indexOf(m) > 0;
      // In the Object Manager "up" is outwards for wrappers and earlier for modifiers inside the text.
      const upOut = m.place === 'wrap';
      return `<div class="fd-row md-row${selected}${m.on ? '' : ' off'}" data-sel="${m.id}" style="${pad}">` +
        `<input type="checkbox" class="md-on" data-on="${m.id}" aria-label="${KINDS[m.kind].name} on"${m.on ? ' checked' : ''}>` +
        `${icon(m.kind)}<span>${KINDS[m.kind].name}</span>` +
        `<span class="md-move">` +
        `<button type="button" data-move="${m.id}" data-dir="${upOut ? 'out' : 'in'}" aria-label="Move up" ${(upOut ? canOut : canIn) ? '' : 'disabled'}>▲</button>` +
        `<button type="button" data-move="${m.id}" data-dir="${upOut ? 'in' : 'out'}" aria-label="Move down" ${(upOut ? canIn : canOut) ? '' : 'disabled'}>▼</button>` +
        `</span></div>`;
    }).join('');
    const fieldRow = tree.querySelector('.fd-row-field');
    if (fieldRow) {
      fieldRow.addEventListener('dragstart', (event) => {
        event.dataTransfer.setData('text/plain', 'vecto-field');
        root.classList.add('fd-dragging');
      });
      fieldRow.addEventListener('dragend', () => root.classList.remove('fd-dragging'));
    }
  }

  function number(key, label, value, min, max, unit, decimals, fieldButton) {
    const shown = (decimals ? value.toFixed(decimals) : Math.round(value)) + (unit ? ' ' + unit : '');
    const button = fieldButton
      ? `<button type="button" class="fd-fieldbtn${fieldButton.bound ? ' bound' : ''}" data-fieldbtn="${fieldButton.id}" aria-label="Drive Deformation with a Field">${icon('shapes')}</button>`
      : '';
    return `<div class="fd-num${fieldButton ? '' : ' nofield'}" data-target="${key}" data-min="${min}" data-max="${max}">` +
      `<span class="fd-num-label">${label}</span><span class="fd-num-value">${shown}</span>${button}</div>`;
  }

  function renderAttributes() {
    let sel = state.selected;
    if (sel !== 'text' && sel !== 'field' && !find(sel)) {
      sel = state.selected = 'text';
    }
    if (sel === 'field' && !state.field) {
      sel = state.selected = 'text';
    }
    const mod = find(sel);
    const tabs = mod ? [['object', 'Object'], ['fields', 'Fields']] : [['object', 'Object']];
    let tab = state.tabs[sel] || 'object';
    if (!tabs.some(([id]) => id === tab)) {
      tab = 'object';
    }
    const title = mod ? KINDS[mod.kind].name : sel === 'field' ? 'Linear Field' : 'Vecto';
    let html = `<div class="fd-attr-head"><span>${title}</span></div><div class="fd-tabs" role="tablist">` +
      tabs.map(([id, label]) => `<button type="button" role="tab" class="fd-tab" data-tab="${id}" aria-selected="${id === tab}">${label}</button>`).join('') +
      '</div><div class="fd-tab-body">';
    if (sel === 'text') {
      html += '<p class="fd-note">The text itself. Modifiers never change it: switch them off and it is back.</p>';
    } else if (sel === 'field') {
      html += number('field.width', 'Width', state.field.width, 40, 430, 'px');
    } else if (tab === 'object') {
      html += KINDS[mod.kind].numbers.map(([key, label, min, max, unit, decimals]) =>
        number(mod.id + '.' + key, label, mod.params[key], min, max, unit, decimals)).join('');
    } else {
      html += '<p class="fd-note">Deformers read their Fields at every point.</p>' +
        number(mod.id + '.deformation', 'Deformation', 100, 0, 100, '%', 0, { id: mod.id, bound: mod.field });
      if (mod.field) {
        html += '<div class="fd-layer"><p><span class="fd-mask">Mask</span>Linear Field → Deformation</p></div>';
      }
    }
    attr.innerHTML = html + '</div>';
  }

  function renderStatus() {
    let text = message;
    if (!text) {
      text = state.mods.length
        ? 'Dashed: the text as you made it. Filled: the result after the modifiers.'
        : 'Select the text and click a modifier to wrap it.';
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

  function render() {
    renderCanvas();
    renderTree();
    renderAttributes();
    renderStatus();
    root.querySelectorAll('[data-add]').forEach((button) => {
      button.title = 'Click: wrap the selection · Shift-click: add inside the text';
    });
    $('.fd-animate').setAttribute('aria-pressed', String(state.animate));
    applyHighlights();
    startMotion();
  }

  // ---------- Events ----------

  root.querySelectorAll('[data-add]').forEach((button) => {
    button.addEventListener('click', (event) => add(button.dataset.add, event.shiftKey));
  });

  tree.addEventListener('click', (event) => {
    const moveButton = event.target.closest('[data-move]');
    if (moveButton) {
      move(moveButton.dataset.move, moveButton.dataset.dir === 'out');
      return;
    }
    if (event.target.matches('[data-on]')) {
      const mod = find(event.target.dataset.on);
      mod.on = event.target.checked;
      emit('toggle', { on: mod.on });
      render();
      return;
    }
    const row = event.target.closest('.fd-row');
    if (row) {
      state.selected = row.dataset.sel;
      emit('select', { id: state.selected });
      render();
    }
  });

  function bindField(mod) {
    if (!state.field) {
      state.field = { x: 215, width: 260 };
    }
    mod.field = true;
    emit('bind', { kind: mod.kind });
    flash(`${KINDS[mod.kind].name} now deforms only where the Field is strong.`);
    render();
  }

  attr.addEventListener('click', (event) => {
    const tab = event.target.closest('.fd-tab');
    if (tab) {
      state.tabs[state.selected] = tab.dataset.tab;
      emit('tab', { tab: tab.dataset.tab });
      render();
      return;
    }
    const button = event.target.closest('[data-fieldbtn]');
    if (button) {
      const mod = find(button.dataset.fieldbtn);
      if (mod.field) {
        flash('Deformation is driven by the Linear Field.');
      } else if (state.field) {
        flash('This button creates a new Field. To reuse the Linear Field, drag it onto Deformation.');
      } else {
        bindField(mod);
      }
    }
  });

  attr.addEventListener('dragover', (event) => {
    if (event.target.closest('.fd-num:not(.nofield)')) {
      event.preventDefault();
    }
  });
  attr.addEventListener('drop', (event) => {
    const num = event.target.closest('.fd-num:not(.nofield)');
    root.classList.remove('fd-dragging');
    if (num && state.field) {
      event.preventDefault();
      const mod = find(state.selected);
      if (mod && !mod.field) {
        bindField(mod);
      }
    }
  });

  // Scrub numbers sideways.
  function setNumber(key, value) {
    if (key === 'field.width') {
      state.field.width = value;
      return;
    }
    const [id, param] = key.split('.');
    if (param === 'deformation') {
      return;
    }
    find(id).params[param] = value;
  }

  function getNumber(key) {
    if (key === 'field.width') {
      return state.field.width;
    }
    const [id, param] = key.split('.');
    return param === 'deformation' ? 100 : find(id).params[param];
  }

  attr.addEventListener('pointerdown', (event) => {
    const num = event.target.closest('.fd-num');
    if (!num || event.target.closest('[data-fieldbtn]')) {
      return;
    }
    event.preventDefault();
    root.focus({ preventScroll: true });
    drag = {
      kind: 'scrub', key: num.dataset.target, startX: event.clientX, start: getNumber(num.dataset.target),
      min: +num.dataset.min, max: +num.dataset.max,
    };
    num.setPointerCapture(event.pointerId);
  });
  attr.addEventListener('pointermove', (event) => {
    if (!drag || drag.kind !== 'scrub') {
      return;
    }
    const step = (drag.max - drag.min) / 300;
    setNumber(drag.key, Math.min(drag.max, Math.max(drag.min, drag.start + (event.clientX - drag.startX) * step)));
    drag.moved = true;
    renderCanvas();
    renderAttributes();
    applyHighlights();
  });
  attr.addEventListener('pointerup', () => {
    if (drag && drag.kind === 'scrub') {
      if (drag.moved) {
        const [id, param] = drag.key.split('.');
        const mod = find(id);
        emit('param', { kind: mod ? mod.kind : 'field', param });
      }
      drag = null;
      render();
    }
  });

  // Dragging the Field's handle.
  function toWorld(event) {
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(svg.getScreenCTM().inverse());
  }

  svg.addEventListener('pointerdown', (event) => {
    root.focus({ preventScroll: true });
    if (!(event.target.dataset && event.target.dataset.drag) || !state.field) {
      return;
    }
    event.preventDefault();
    drag = { kind: 'field', start: toWorld(event).x, x: state.field.x };
    try {
      svg.setPointerCapture(event.pointerId);
    } catch (error) {
      // Capture can fail for an already released pointer; the drag still works.
    }
  });
  svg.addEventListener('pointermove', (event) => {
    if (drag && drag.kind === 'field') {
      state.field.x = drag.x + toWorld(event).x - drag.start;
      renderCanvas();
      applyHighlights();
    }
  });
  svg.addEventListener('pointerup', () => {
    if (drag && drag.kind === 'field') {
      drag = null;
      emit('field-move', {});
    }
  });

  $('.fd-animate').addEventListener('click', () => {
    state.animate = !state.animate;
    render();
  });
  $('.fd-reset').addEventListener('click', () => {
    Object.assign(state, { mods: [], selected: 'text', tabs: {}, field: null });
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
    const moving = state.mods.some((m) => m.on && (m.kind === 'wave' || m.field));
    if (state.animate && moving && visible) {
      renderCanvas();
      applyHighlights();
      requestAnimationFrame(tick);
    } else {
      running = false;
      last = null;
    }
  }

  function startMotion() {
    if (!running && state.animate && visible) {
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

  render();
  return { render, setHighlight };
};

// Practice canvas: a small, Vecto-like editor for the Basics tutorial.
//
// createPracticeCanvas(root, { onEvent }) builds the editor inside `root` and
// reports what the reader does through onEvent(name, details), so lessons can
// tick themselves off. The behaviour mirrors Vecto's: hover flyouts on the rail,
// drag to draw, Shift/Ctrl selection, direction-aware box select, Alt-drag copies,
// sticky V/R/S/Z keys, the Shape/Handles switch (tap V in Move to toggle it),
// Shift/Alt/Ctrl creation in the hierarchy and Hold-C color. Like Vecto, finishing
// a shape returns to the Move tool with the new shape's Handles showing.

window.createPracticeCanvas = function createPracticeCanvas(root, options = {}) {
  const emit = options.onEvent || (() => {});
  const model = new window.PracticeModel();
  const ARTBOARD = { w: 960, h: 540 };
  const SVGNS = 'http://www.w3.org/2000/svg';
  const PALETTE = [
    '#F4F4F4', '#17131F', '#FF4A1C', '#FFB23E', '#FFE26A', '#A8F0CF',
    '#2FBF71', '#5B8DEF', '#7C5CFF', '#CDBDFF', '#FF7AB6', '#8B5A3C',
  ];
  const SHAPE_LABELS = { rect: 'Rectangle', circle: 'Circle', star: 'Star' };

  // ---------- Layout ----------

  root.classList.add('pc');
  root.tabIndex = 0;
  root.setAttribute('role', 'application');
  root.setAttribute('aria-label', 'Practice canvas. Click inside to use the keyboard shortcuts.');
  root.innerHTML = `
    <div class="pc-rail">
      <button type="button" class="pc-tool" data-tool="move" title="Move (V)">${icon('move')}</button>
      <div class="pc-flyout-host">
        <button type="button" class="pc-tool pc-has-flyout" data-tool="shape" title="Shapes (U)">${icon('rect')}</button>
        <div class="pc-flyout" role="menu">
          <button type="button" data-shape="rect">${icon('rect')}<span>Rectangle</span></button>
          <button type="button" data-shape="circle">${icon('circle')}<span>Circle</span></button>
          <button type="button" data-shape="star">${icon('star')}<span>Star</span></button>
        </div>
      </div>
      <div class="pc-rail-space"></div>
      <div class="pc-flyout-host pc-swatch-host">
        <button type="button" class="pc-tool pc-has-flyout" title="Swatches">${icon('swatch')}</button>
        <div class="pc-flyout pc-swatch-flyout"></div>
      </div>
    </div>
    <div class="pc-main">
      <div class="pc-context">
        <span class="pc-paint" data-role="fill">
          <input type="checkbox" aria-label="Fill on">
          <button type="button" class="pc-chip" aria-label="Fill color"></button>
          <span class="pc-paint-label">FILL<b>None</b></span>
        </span>
        <span class="pc-paint" data-role="stroke">
          <input type="checkbox" aria-label="Stroke on">
          <button type="button" class="pc-chip" aria-label="Stroke color"></button>
          <span class="pc-paint-label">STROKE<b>None</b></span>
        </span>
        <div class="pc-popover" hidden></div>
        <span class="pc-context-spacer"></span>
        <button type="button" class="pc-reset">Clear canvas</button>
      </div>
      <svg class="pc-svg"></svg>
      <div class="pc-actions">
        <div class="pc-mode" role="group" aria-label="Canvas mode. Tap V in the Move tool to toggle.">
          <button type="button" data-mode="box" title="Shape box: resize the shape's own size (V toggles)">Shape</button>
          <button type="button" data-mode="handles" title="Handles: edit the shape's own settings (V toggles)">Handles</button>
        </div>
      </div>
      <div class="pc-status"></div>
    </div>
    <div class="pc-side">
      <div class="pc-panel-title">Object Manager</div>
      <div class="pc-tree" role="tree"></div>
      <div class="pc-create">
        <div class="pc-create-row">
          <button type="button" data-create="rect">${icon('rect')}Rectangle</button>
          <button type="button" data-create="circle">${icon('circle')}Circle</button>
          <button type="button" data-create="group">${icon('group')}Group</button>
          <button type="button" data-create="cloner">${icon('cloner')}Cloner</button>
        </div>
        <p class="pc-create-hint"><kbd>Shift</kbd> child · <kbd>Alt</kbd> parent · <kbd>Ctrl</kbd> sibling</p>
      </div>
      <div class="pc-panel-title">Attributes</div>
      <div class="pc-attr"></div>
    </div>`;

  const $ = (selector) => root.querySelector(selector);
  const svg = $('.pc-svg');
  const tree = $('.pc-tree');
  const status = $('.pc-status');
  const attr = $('.pc-attr');
  const popover = $('.pc-popover');

  // ---------- State ----------

  let tool = 'move';
  let shapeKind = 'rect';
  // 'box' shows the Shape box with corner handles; 'handles' shows each shape's
  // parameter Handles (corner radius, star depth, ellipse radii) instead.
  let widgetMode = 'box';
  let view = { x: 0, y: 0, scale: 1 };
  let drag = null;
  let lastDown = null;
  const held = { v: null, r: null, s: null, z: null, c: null };
  const mods = { shift: false, alt: false, ctrl: false };
  let colorChannel = 0;
  let message = '';
  let messageTimer = 0;

  // ---------- Icons ----------

  function icon(name) {
    const paths = {
      move: '<path d="M5 3l12 6-5 1.6L10 16z" fill="currentColor"/>',
      rect: '<rect x="3.5" y="5.5" width="13" height="9" rx="1" fill="none" stroke="currentColor" stroke-width="1.6"/>',
      circle: '<circle cx="10" cy="10" r="6.2" fill="none" stroke="currentColor" stroke-width="1.6"/>',
      star: '<path d="M10 3l2.1 4.4 4.8.6-3.5 3.3.9 4.8L10 13.8 5.7 16.1l.9-4.8L3.1 8l4.8-.6z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
      group: '<rect x="3" y="4" width="14" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2.5 2"/>',
      cloner: '<rect x="3" y="7" width="4" height="6" rx="1" fill="currentColor"/><rect x="8" y="7" width="4" height="6" rx="1" fill="currentColor" opacity=".7"/><rect x="13" y="7" width="4" height="6" rx="1" fill="currentColor" opacity=".45"/>',
      swatch: '<rect x="3" y="3" width="6" height="6" rx="1.5" fill="#FF4A1C"/><rect x="11" y="3" width="6" height="6" rx="1.5" fill="#5B8DEF"/><rect x="3" y="11" width="6" height="6" rx="1.5" fill="#FFE26A"/><rect x="11" y="11" width="6" height="6" rx="1.5" fill="#2FBF71"/>',
    };
    return '<svg class="pc-icon" viewBox="0 0 20 20" aria-hidden="true">' + paths[name] + '</svg>';
  }

  // ---------- Coordinates ----------

  function svgSize() {
    const rect = svg.getBoundingClientRect();
    return { w: rect.width || 1, h: rect.height || 1, left: rect.left, top: rect.top };
  }

  function toWorld(event) {
    const size = svgSize();
    return {
      x: view.x + (event.clientX - size.left) / view.scale,
      y: view.y + (event.clientY - size.top) / view.scale,
    };
  }

  function fitTo(box, padding = 40, maxScale = 4) {
    const size = svgSize();
    const scale = Math.min(maxScale, (size.w - padding * 2) / box.w, (size.h - padding * 2) / box.h);
    view = {
      scale,
      x: box.x + box.w / 2 - size.w / 2 / scale,
      y: box.y + box.h / 2 - size.h / 2 / scale,
    };
  }

  function fitArtboard() {
    const content = model.bounds(model.roots);
    let box = { x: 0, y: 0, w: ARTBOARD.w, h: ARTBOARD.h };
    if (content) {
      const x = Math.min(box.x, content.x);
      const y = Math.min(box.y, content.y);
      box = {
        x,
        y,
        w: Math.max(box.x + box.w, content.x + content.w) - x,
        h: Math.max(box.y + box.h, content.y + content.h) - y,
      };
    }
    fitTo(box, 28, 2);
  }

  function zoomAround(point, factor) {
    const scale = Math.min(16, Math.max(0.1, view.scale * factor));
    view = {
      scale,
      x: point.x - (point.x - view.x) * (view.scale / scale),
      y: point.y - (point.y - view.y) * (view.scale / scale),
    };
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

  const STAR_INNER = 0.42;
  const RECT_RADIUS = 6;

  function starPoints(w, h, inner = STAR_INNER) {
    const points = [];
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? 0.5 : 0.5 * inner;
      points.push((Math.cos(angle) * r * w).toFixed(2) + ',' + (Math.sin(angle) * r * h).toFixed(2));
    }
    return points.join(' ');
  }

  function drawShape(group, node, offset) {
    const attrs = {
      fill: node.fillOn ? node.fill : 'none',
      stroke: node.strokeOn ? node.stroke : 'none',
      'stroke-width': 4,
      transform: `translate(${node.x + offset} ${node.y}) rotate(${node.rot})`,
      'data-id': node.id,
      'data-offset': offset,
      class: 'pc-shape',
    };
    if (node.type === 'rect') {
      el('rect', { ...attrs, x: -node.w / 2, y: -node.h / 2, width: node.w, height: node.h, rx: rectRadius(node) }, group);
    } else if (node.type === 'circle') {
      el('ellipse', { ...attrs, cx: 0, cy: 0, rx: node.w / 2, ry: node.h / 2 }, group);
    } else {
      el('polygon', { ...attrs, points: starPoints(node.w, node.h, node.inner), 'stroke-linejoin': 'round' }, group);
    }
  }

  function rectRadius(node) {
    const r = node.radius === undefined ? RECT_RADIUS : node.radius;
    return Math.min(r, node.w / 2, node.h / 2);
  }

  // A point in a shape's own (unrotated, centred) space, in world space.
  function localToWorld(node, lx, ly) {
    const rad = (node.rot * Math.PI) / 180;
    return {
      x: node.x + lx * Math.cos(rad) - ly * Math.sin(rad),
      y: node.y + lx * Math.sin(rad) + ly * Math.cos(rad),
    };
  }

  function worldToLocal(node, point) {
    const rad = (-node.rot * Math.PI) / 180;
    const x = point.x - node.x;
    const y = point.y - node.y;
    return { x: x * Math.cos(rad) - y * Math.sin(rad), y: x * Math.sin(rad) + y * Math.cos(rad) };
  }

  // Handle glyphs, drawn in screen pixels around the handle's centre.
  const PARAM_ICONS = {
    height: 'M0 -6V6M-3 -3.5L0 -6.5L3 -3.5M-3 3.5L0 6.5L3 3.5',
    width: 'M-6 0H6M-3.5 -3L-6.5 0L-3.5 3M3.5 -3L6.5 0L3.5 3',
    size: 'M-5 5L5 -5M0.5 -5H5V-0.5M-5 0.5V5H-0.5',
    outer: 'M-5 5L5 -5M0.5 -5H5V-0.5M-5 0.5V5H-0.5',
    radius: 'M-4 4C-4 -1 -1 -4 4 -4M-4 4m-1.3 0a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0M4 -4m-1.3 0a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0',
    inner: 'M-4 4L4 -4M-4 -4L4 4',
  };

  // The parameter Handles a shape shows in Handles mode, in its local space.
  function paramHandles(node) {
    // Placed as in Vecto: Height on the top edge, Width on the right edge, and
    // the extra handle (Rounding, Size) at the top-right corner.
    const sizeHandles = [
      { param: 'height', x: 0, y: -node.h / 2, label: 'Height' },
      { param: 'width', x: node.w / 2, y: 0, label: 'Width' },
    ];
    if (node.type === 'rect') {
      // Rounding sits on the rounded corner, so it starts at the corner itself.
      const inset = rectRadius(node) * (1 - Math.SQRT1_2);
      return [...sizeHandles, { param: 'radius', x: node.w / 2 - inset, y: -node.h / 2 + inset, label: 'Rounding' }];
    }
    if (node.type === 'star') {
      const inner = node.inner === undefined ? STAR_INNER : node.inner;
      const angle = -Math.PI / 2 + Math.PI / 5;
      return [
        { param: 'outer', x: 0, y: -node.h / 2, label: 'Outer Radius' },
        {
          param: 'inner', label: 'Inner Radius',
          x: Math.cos(angle) * 0.5 * inner * node.w, y: Math.sin(angle) * 0.5 * inner * node.h,
        },
      ];
    }
    return [...sizeHandles, { param: 'size', x: node.w / 2, y: -node.h / 2, label: 'Size' }];
  }

  function applyParam(node, param, point, event) {
    const local = worldToLocal(node, point);
    if (param === 'radius') {
      // Distance in from the top-right corner, measured along the diagonal.
      const inset = Math.max(0, ((node.w / 2 - local.x) + (local.y + node.h / 2)) / 2);
      node.radius = Math.round(Math.min(inset / (1 - Math.SQRT1_2), node.w / 2, node.h / 2));
    } else if (param === 'inner') {
      const nx = local.x / (node.w / 2 || 1);
      const ny = local.y / (node.h / 2 || 1);
      node.inner = Math.max(0.1, Math.min(1, Math.hypot(nx, ny)));
    } else if (param === 'outer' || param === 'size') {
      // Uniform: both dimensions scale together, keeping the proportions.
      // Project the pointer onto the line from the centre through the handle.
      const hx = param === 'outer' ? 0 : node.w / 2;
      const hy = -node.h / 2;
      const factor = Math.max(0.05, (local.x * hx + local.y * hy) / (hx * hx + hy * hy || 1));
      node.w = Math.max(4, node.w * factor);
      node.h = Math.max(4, node.h * factor);
    } else {
      // Width and Height grow around the centre. Shift keeps the proportions.
      const size = Math.max(4, Math.abs(param === 'width' ? local.x : local.y) * 2);
      if (event.shiftKey) {
        const factor = size / ((param === 'width' ? node.w : node.h) || 1);
        node.w *= factor;
        node.h *= factor;
      } else if (param === 'width') {
        node.w = size;
      } else {
        node.h = size;
      }
    }
  }

  function render() {
    const size = svgSize();
    svg.setAttribute('viewBox', `${view.x} ${view.y} ${size.w / view.scale} ${size.h / view.scale}`);
    svg.innerHTML = '';
    const px = 1 / view.scale;

    el('rect', { x: 0, y: 0, width: ARTBOARD.w, height: ARTBOARD.h, class: 'pc-artboard' }, svg);
    const scene = el('g', {}, svg);
    // Draw bottom-up: later objects in the list sit underneath, as in the Object Manager.
    const order = model.ordered().map((item) => item.id).reverse();
    for (const id of order) {
      if (!model.isShape(id)) {
        continue;
      }
      const node = model.get(id);
      for (const offset of model.copies(id)) {
        drawShape(scene, node, offset);
      }
    }

    // Selection box and corner handles, or each shape's Handles.
    const box = model.bounds(model.selectionRoots());
    if (box && widgetMode === 'handles') {
      for (const id of model.shapesOf(model.selectionRoots())) {
        const node = model.get(id);
        const local = el('g', { transform: `translate(${node.x} ${node.y}) rotate(${node.rot})` }, svg);
        el('rect', {
          x: -node.w / 2, y: -node.h / 2, width: node.w, height: node.h,
          class: 'pc-outline', 'stroke-width': 1.2 * px,
        }, local);
        const handles = paramHandles(node);
        // Thin guides from the centre to each handle, as Vecto draws them.
        for (const handle of handles) {
          el('line', { x1: 0, y1: 0, x2: handle.x, y2: handle.y, class: 'pc-param-guide', 'stroke-width': px }, local);
        }
        for (const handle of handles) {
          const marker = el('g', {
            transform: `translate(${handle.x} ${handle.y}) scale(${px})`,
          }, local);
          const dot = el('circle', {
            cx: 0, cy: 0, r: 11,
            class: 'pc-param', 'data-param': handle.param, 'data-id': id, 'stroke-width': 2,
          }, marker);
          el('title', {}, dot).textContent = handle.label;
          el('path', { d: PARAM_ICONS[handle.param], class: 'pc-param-icon' }, marker);
        }
      }
    } else if (box) {
      el('rect', {
        x: box.x, y: box.y, width: box.w, height: box.h,
        class: 'pc-selbox', 'stroke-width': 1.5 * px,
      }, svg);
      const handle = 9 * px;
      for (const [hx, hy, name] of [[0, 0, 'nw'], [1, 0, 'ne'], [1, 1, 'se'], [0, 1, 'sw']]) {
        el('rect', {
          x: box.x + hx * box.w - handle / 2,
          y: box.y + hy * box.h - handle / 2,
          width: handle,
          height: handle,
          class: 'pc-handle pc-handle-' + name,
          'data-handle': name,
          'stroke-width': 1.5 * px,
        }, svg);
      }
    }

    // Live preview of the current gesture.
    if (drag && drag.kind === 'box' && drag.moved) {
      const crossing = drag.current.x < drag.start.x;
      el('rect', {
        x: Math.min(drag.start.x, drag.current.x),
        y: Math.min(drag.start.y, drag.current.y),
        width: Math.abs(drag.current.x - drag.start.x),
        height: Math.abs(drag.current.y - drag.start.y),
        class: crossing ? 'pc-box pc-box-crossing' : 'pc-box',
        'stroke-width': 1.2 * px,
      }, svg);
    }
    if (drag && drag.kind === 'draw' && drag.rect) {
      const preview = el('g', { opacity: 0.85 }, svg);
      drawShape(preview, {
        id: 'preview', type: shapeKind, x: drag.rect.x, y: drag.rect.y, w: drag.rect.w, h: drag.rect.h,
        rot: 0, fill: '#5B8DEF', fillOn: true, stroke: '#fff', strokeOn: false,
      }, 0);
    }

    renderTree();
    renderContext();
    root.querySelectorAll('.pc-mode button').forEach((button) => {
      button.classList.toggle('active', button.dataset.mode === widgetMode);
    });
    // As in Vecto, the switch shows in the bottom bar while the Move tool has a selection.
    $('.pc-mode').classList.toggle('pc-mode-off', tool !== 'move' || !model.selection.length);
    renderAttributes();
    renderStatus();
    root.querySelectorAll('.pc-tool[data-tool]').forEach((button) => {
      button.classList.toggle('active', button.dataset.tool === tool);
    });
    const shapeButton = $('.pc-tool[data-tool="shape"]');
    shapeButton.innerHTML = icon(shapeKind);
    applyHighlights();
  }

  function renderTree() {
    const selected = new Set(model.selection);
    tree.innerHTML = '';
    const items = model.ordered();
    if (!items.length) {
      tree.innerHTML = '<p class="pc-empty">Nothing here yet. Draw a shape or use the buttons below.</p>';
      return;
    }
    for (const { id, depth } of items) {
      const node = model.get(id);
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'pc-row' + (selected.has(id) ? ' selected' : '') + (model.entered === id ? ' entered' : '');
      row.style.paddingLeft = 8 + depth * 16 + 'px';
      row.setAttribute('role', 'treeitem');
      row.dataset.id = id;
      const swatch = model.isShape(id) && node.fillOn ? `<i style="background:${node.fill}"></i>` : '';
      row.innerHTML = icon(node.type) + swatch + '<span></span>';
      row.lastChild.textContent = node.name;
      tree.appendChild(row);
    }
  }

  function primaryPaint(role) {
    const shapes = model.shapesOf(model.selectionRoots());
    if (!shapes.length) {
      return null;
    }
    const node = model.get(shapes[0]);
    return { on: node[role + 'On'], color: node[role] };
  }

  function renderContext() {
    for (const role of ['fill', 'stroke']) {
      const box = $(`.pc-paint[data-role="${role}"]`);
      const paint = primaryPaint(role);
      const check = box.querySelector('input');
      const chip = box.querySelector('.pc-chip');
      const label = box.querySelector('b');
      check.disabled = !paint;
      check.checked = Boolean(paint && paint.on);
      chip.style.background = paint && paint.on ? paint.color : 'transparent';
      chip.classList.toggle('none', !(paint && paint.on));
      label.textContent = paint ? (paint.on ? paint.color.toUpperCase() : 'None') : '—';
    }
  }

  function renderAttributes() {
    const roots = model.selectionRoots();
    if (!roots.length) {
      attr.innerHTML = '<p class="pc-empty">Select an object to see its settings.</p>';
      return;
    }
    const box = model.bounds(roots);
    const first = model.get(roots[0]);
    const title = roots.length > 1 ? roots.length + ' objects' : first.name;
    const rotation = roots.length === 1 && model.isShape(roots[0]) ? Math.round(first.rot) + '°' : '—';
    const fields = box
      ? [['X', Math.round(box.x + box.w / 2)], ['Y', Math.round(box.y + box.h / 2)],
        ['W', Math.round(box.w)], ['H', Math.round(box.h)], ['R', rotation]]
      : [];
    attr.innerHTML = '<p class="pc-attr-title"></p>' +
      fields.map(([k, v]) => `<span class="pc-field"><em>${k}</em>${v}</span>`).join('');
    attr.firstChild.textContent = title;
  }

  function chip(key, text) {
    return `<span class="pc-hint">${key ? `<kbd>${key}</kbd>` : ''}${text}</span>`;
  }

  function renderStatus() {
    let html = '';
    const sticky = ['v', 'r', 's', 'z'].find((key) => held[key]);
    if (message) {
      html = chip('', message);
    } else if (held.c) {
      const channel = ['Hue', 'Saturation', 'Lightness'][colorChannel];
      html = chip('C', 'Drag: ' + channel) + chip('', 'Tap C: next channel') + chip('Alt', 'Fine');
    } else if (sticky) {
      const what = { v: 'move', r: 'rotate', s: 'scale', z: 'zoom' }[sticky];
      html = chip(sticky.toUpperCase(), 'Hold and drag to ' + what) + chip('', 'Tap to switch tool') + chip('Esc', 'Cancel');
    } else if (tool === 'shape') {
      html = chip('', 'Drag to draw a ' + SHAPE_LABELS[shapeKind].toLowerCase()) +
        chip('Shift', 'Square') + chip('Alt', 'From center') + chip('Esc', 'Cancel');
    } else if (tool === 'rotate' || tool === 'scale' || tool === 'zoom') {
      const label = { rotate: 'Rotate', scale: 'Scale', zoom: 'Zoom' }[tool];
      html = chip('', label + ': drag right or up') + chip('V', 'Back to Move');
    } else {
      html = chip('V', widgetMode === 'handles' ? 'Shape box' : 'Handles') +
        chip('', 'Select · drag to move or box select') + chip('Shift', 'Add · constrain') +
        chip('Ctrl', 'Toggle') + chip('Alt', 'Drag copy · scale from center') + chip('Ctrl Alt', 'Linked copy') +
        chip('×2', 'Enter group');
    }
    if (model.entered) {
      html += chip('Esc', 'Leave ' + model.get(model.entered).name);
    }
    const zoom = Math.round(view.scale * 100);
    status.innerHTML = '<span class="pc-status-tool">' +
      ({ move: 'Move', shape: SHAPE_LABELS[shapeKind], rotate: 'Rotate', scale: 'Scale', zoom: 'Zoom' }[tool]) +
      '</span>' + html + `<span class="pc-status-zoom">${zoom}%</span>`;
  }

  function flash(text) {
    message = text;
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => {
      message = '';
      renderStatus();
    }, 1800);
    renderStatus();
  }

  // ---------- Hit testing ----------

  function shapeAt(point) {
    const hits = document.elementsFromPoint(point.clientX, point.clientY);
    const target = hits.find((node) => node.classList && node.classList.contains('pc-shape') && svg.contains(node));
    return target ? target.dataset.id : null;
  }

  function paramAt(event) {
    const target = document.elementFromPoint(event.clientX, event.clientY);
    return target && target.dataset && target.dataset.param
      ? { param: target.dataset.param, id: target.dataset.id } : null;
  }

  function handleAt(event) {
    const target = document.elementFromPoint(event.clientX, event.clientY);
    return target && target.dataset && target.dataset.handle ? target.dataset.handle : null;
  }

  // ---------- Selection ----------

  function select(ids, how) {
    model.selection = ids;
    emit('select', { count: ids.length, how });
  }

  function clickSelect(id, event) {
    const current = model.selection;
    if (event.shiftKey) {
      if (!current.includes(id)) {
        select([...current, id], 'shift');
      }
    } else if (event.ctrlKey || event.metaKey) {
      select(current.includes(id) ? current.filter((x) => x !== id) : [...current, id], 'ctrl');
    } else if (!current.includes(id)) {
      select([id], 'click');
    }
  }

  function boxSelect(event) {
    const x0 = Math.min(drag.start.x, drag.current.x);
    const x1 = Math.max(drag.start.x, drag.current.x);
    const y0 = Math.min(drag.start.y, drag.current.y);
    const y1 = Math.max(drag.start.y, drag.current.y);
    const crossing = drag.current.x < drag.start.x;
    const picked = new Set();
    for (const { id } of model.ordered()) {
      if (!model.isShape(id)) {
        continue;
      }
      const candidate = model.pickable(id);
      const box = model.bounds([candidate]);
      if (!box) {
        continue;
      }
      const inside = box.x >= x0 && box.x + box.w <= x1 && box.y >= y0 && box.y + box.h <= y1;
      const touches = box.x <= x1 && box.x + box.w >= x0 && box.y <= y1 && box.y + box.h >= y0;
      if (crossing ? touches : inside) {
        picked.add(candidate);
      }
    }
    const result = [...picked];
    let next = result;
    if (event.shiftKey) {
      next = [...new Set([...drag.before, ...result])];
    } else if (event.ctrlKey || event.metaKey) {
      next = drag.before.filter((id) => !picked.has(id)).concat(result.filter((id) => !drag.before.includes(id)));
    }
    model.selection = next;
    emit('box', { crossing, count: next.length });
    emit('select', { count: next.length, how: 'box' });
  }

  // ---------- Gestures ----------

  function beginEdit(kind, event, extra = {}) {
    drag = {
      kind,
      start: toWorld(event),
      current: toWorld(event),
      screen: { x: event.clientX, y: event.clientY },
      before: model.snapshot(),
      moved: false,
      ...extra,
    };
  }

  // Keeps receiving the drag outside the canvas. Capture can fail, for example
  // when the pointer was already released, which is harmless here.
  function capture(event) {
    try {
      svg.setPointerCapture(event.pointerId);
    } catch (error) {
      // Ignore: the gesture still works while the pointer stays over the canvas.
    }
  }

  function stickyKind() {
    return ['v', 'r', 's', 'z'].find((key) => held[key]) || null;
  }

  function onPointerDown(event) {
    root.focus({ preventScroll: true });
    closePopover();
    if (event.button === 1) {
      event.preventDefault();
      drag = { kind: 'pan', screen: { x: event.clientX, y: event.clientY }, view: { ...view } };
      capture(event);
      return;
    }
    if (event.button !== 0) {
      return;
    }
    // Detect double-clicks here: the canvas redraws between the two clicks,
    // which keeps the browser's own dblclick event from firing.
    const now = performance.now();
    const isDouble = lastDown && now - lastDown.time < 400 &&
      Math.hypot(event.clientX - lastDown.x, event.clientY - lastDown.y) < 6;
    lastDown = isDouble ? null : { time: now, x: event.clientX, y: event.clientY };
    if (isDouble && tool === 'move' && !stickyKind() && !held.c) {
      onDoubleClick(event);
      return;
    }
    capture(event);
    const sticky = stickyKind();

    if (held.c) {
      held.c.used = true;
      beginEdit('color', event);
      return;
    }
    if (sticky) {
      held[sticky].used = true;
      startTransform({ v: 'move', r: 'rotate', s: 'scale', z: 'zoom' }[sticky], event, true);
      return;
    }
    if (tool === 'rotate' || tool === 'scale' || tool === 'zoom') {
      startTransform(tool, event, false);
      return;
    }
    if (tool === 'shape') {
      beginEdit('draw', event);
      return;
    }

    // Move tool.
    const param = widgetMode === 'handles' && paramAt(event);
    if (param) {
      beginEdit('param', event, param);
      return;
    }
    const handle = handleAt(event);
    if (handle && model.selection.length) {
      const box = model.bounds(model.selectionRoots());
      beginEdit('resize', event, { handle, box });
      return;
    }
    const hit = shapeAt(event);
    if (hit) {
      const id = model.pickable(hit);
      const wasSelected = model.selection.includes(id);
      clickSelect(id, event);
      const copy = event.altKey;
      const linked = event.altKey && (event.ctrlKey || event.metaKey);
      if (!model.selection.includes(id)) {
        render();
        return;
      }
      beginEdit('move', event, { copy, linked, clicked: id, wasSelected, constrain: false });
      render();
      return;
    }
    // Empty canvas: box select. For a box, `before` holds the selection it
    // started with, so Shift and Ctrl can add to it or toggle it.
    beginEdit('box', event, { before: model.selection.slice() });
  }

  function startTransform(kind, event, viaKey) {
    if (kind === 'zoom') {
      drag = {
        kind: 'zoom', viaKey, screen: { x: event.clientX, y: event.clientY },
        anchor: toWorld(event), view: { ...view },
      };
      return;
    }
    if (!model.selection.length) {
      flash('Select something first');
      drag = null;
      return;
    }
    const box = model.bounds(model.selectionRoots());
    beginEdit(kind === 'move' ? 'move' : kind, event, {
      viaKey,
      center: { x: box.x + box.w / 2, y: box.y + box.h / 2 },
      constrain: false,
    });
  }

  function onPointerMove(event) {
    if (!drag) {
      return;
    }
    const dxScreen = event.clientX - drag.screen.x;
    const dyScreen = event.clientY - drag.screen.y;
    if (!drag.moved && Math.hypot(dxScreen, dyScreen) < 3) {
      return;
    }
    drag.moved = true;

    if (drag.kind === 'pan') {
      view = { ...drag.view, x: drag.view.x - dxScreen / view.scale, y: drag.view.y - dyScreen / view.scale };
      render();
      return;
    }
    if (drag.kind === 'zoom') {
      view = { ...drag.view };
      zoomAround(drag.anchor, Math.exp((dxScreen - dyScreen) / 200));
      render();
      return;
    }

    drag.current = toWorld(event);
    const dx = drag.current.x - drag.start.x;
    const dy = drag.current.y - drag.start.y;

    if (drag.kind === 'box') {
      render();
      return;
    }

    model.restore(drag.before);
    if (drag.kind === 'draw') {
      drag.rect = drawRect(event);
    } else if (drag.kind === 'move') {
      let mx = dx;
      let my = dy;
      if (event.shiftKey) {
        if (Math.abs(mx) > Math.abs(my)) {
          my = 0;
        } else {
          mx = 0;
        }
      }
      if (drag.copy && !drag.viaKey) {
        model.duplicate(model.selectionRoots());
      }
      model.move(model.selectionRoots(), mx, my);
    } else if (drag.kind === 'rotate') {
      let degrees = (dxScreen - dyScreen) * 0.4;
      if (event.ctrlKey) {
        degrees = Math.round(degrees / 15) * 15;
      }
      model.rotate(model.selectionRoots(), degrees, drag.center.x, drag.center.y);
      drag.amount = degrees;
    } else if (drag.kind === 'scale') {
      const factor = Math.exp((dxScreen - dyScreen) / 220);
      model.scale(model.selectionRoots(), factor, factor, drag.center.x, drag.center.y);
    } else if (drag.kind === 'resize') {
      resize(event, dx, dy);
    } else if (drag.kind === 'param') {
      applyParam(model.get(drag.id), drag.param, drag.current, event);
    } else if (drag.kind === 'color') {
      shiftColor(event, dxScreen - dyScreen);
    }
    render();
  }

  function drawRect(event) {
    let x0 = drag.start.x;
    let y0 = drag.start.y;
    let w = drag.current.x - x0;
    let h = drag.current.y - y0;
    if (event.shiftKey) {
      const side = Math.max(Math.abs(w), Math.abs(h));
      w = Math.sign(w || 1) * side;
      h = Math.sign(h || 1) * side;
    }
    if (event.altKey) {
      return { x: x0, y: y0, w: Math.abs(w) * 2, h: Math.abs(h) * 2, shift: event.shiftKey, alt: true };
    }
    return { x: x0 + w / 2, y: y0 + h / 2, w: Math.abs(w), h: Math.abs(h), shift: event.shiftKey, alt: false };
  }

  function resize(event, dx, dy) {
    const box = drag.box;
    const right = drag.handle.includes('e');
    const bottom = drag.handle.includes('s');
    const cornerX = right ? box.x + box.w : box.x;
    const cornerY = bottom ? box.y + box.h : box.y;
    let ax = right ? box.x : box.x + box.w;
    let ay = bottom ? box.y : box.y + box.h;
    if (event.altKey) {
      ax = box.x + box.w / 2;
      ay = box.y + box.h / 2;
    }
    let sx = (cornerX + dx - ax) / (cornerX - ax || 1);
    let sy = (cornerY + dy - ay) / (cornerY - ay || 1);
    if (event.shiftKey) {
      const uniform = Math.max(Math.abs(sx), Math.abs(sy));
      sx = Math.sign(sx || 1) * uniform;
      sy = Math.sign(sy || 1) * uniform;
    }
    model.scale(model.selectionRoots(), sx, sy, ax, ay);
    drag.shift = event.shiftKey;
    drag.alt = event.altKey;
  }

  function onPointerUp(event) {
    if (!drag) {
      return;
    }
    const finished = drag;
    drag = null;
    if (finished.kind === 'pan') {
      if (finished.moved) {
        emit('pan', {});
      }
      render();
      return;
    }
    if (finished.kind === 'zoom') {
      if (finished.moved) {
        emit('zoom', { how: finished.viaKey ? 'hold-z' : 'tool' });
      }
      render();
      return;
    }
    if (finished.kind === 'box') {
      if (finished.moved) {
        finished.current = toWorld(event);
        drag = finished;
        boxSelect(event);
        drag = null;
      } else if (!event.shiftKey && !event.ctrlKey) {
        select([], 'click');
      }
      render();
      return;
    }
    if (finished.kind === 'draw') {
      model.restore(finished.before);
      if (finished.moved && finished.rect && finished.rect.w > 4 && finished.rect.h > 4) {
        const r = finished.rect;
        model.addDrawn(shapeKind, r.x, r.y, r.w, r.h);
        model.commit(finished.before);
        emit('draw', { kind: shapeKind, shift: r.shift, alt: r.alt });
        // As in Vecto: back to the Move tool, with the new shape's Handles showing.
        tool = 'move';
        setWidgetMode('handles', 'draw');
        flash('Back to Move · drag a Handle, or tap V for the Shape box');
      }
      render();
      return;
    }
    if (finished.kind === 'move' && !finished.moved) {
      // A plain click on an already selected object narrows the selection to it.
      if (finished.wasSelected && !event.shiftKey && !event.ctrlKey && finished.clicked) {
        select([finished.clicked], 'click');
      }
      render();
      return;
    }
    if (finished.moved && model.commit(finished.before)) {
      if (finished.kind === 'move') {
        emit(finished.copy && !finished.viaKey ? 'copy' : 'move', { linked: finished.linked, viaKey: finished.viaKey });
      } else if (finished.kind === 'resize') {
        emit('resize', { shift: finished.shift, alt: finished.alt });
      } else if (finished.kind === 'param') {
        emit('param', { param: finished.param });
      } else if (finished.kind === 'color') {
        emit('color', { how: 'hold-c' });
      } else {
        emit(finished.kind, { viaKey: finished.viaKey });
      }
      if (finished.viaKey) {
        emit('sticky', { key: { move: 'v', rotate: 'r', scale: 's' }[finished.kind], mode: 'hold' });
      }
    }
    render();
  }

  function cancelDrag() {
    if (!drag) {
      return false;
    }
    if (drag.before && drag.kind !== 'box') {
      model.restore(drag.before);
    }
    if (drag.view) {
      view = drag.view;
    }
    drag = null;
    render();
    return true;
  }

  function onDoubleClick(event) {
    if (tool !== 'move') {
      return;
    }
    const hit = shapeAt(event);
    if (!hit) {
      fitArtboard();
      emit('fit', { how: 'double-click' });
      render();
      return;
    }
    // Step into the group that holds the shape, one level at a time.
    const picked = model.pickable(hit);
    if (picked !== hit) {
      model.entered = picked;
      model.selection = [model.pickable(hit)];
      emit('enter-group', {});
      render();
    }
  }

  function onWheel(event) {
    event.preventDefault();
    zoomAround(toWorld(event), Math.exp(-event.deltaY / 400));
    emit('zoom', { how: 'wheel' });
    render();
  }

  // ---------- Color ----------

  function hexToHsl(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = ((n >> 16) & 255) / 255;
    const g = ((n >> 8) & 255) / 255;
    const b = (n & 255) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return [h, s, l];
  }

  function hslToHex([h, s, l]) {
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return '#' + [f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  function shiftColor(event, amount) {
    const step = event.altKey ? 0.1 : 1;
    for (const shape of model.shapesOf(model.selectionRoots())) {
      const node = model.get(shape);
      const hsl = hexToHsl(node.fill);
      if (colorChannel === 0) {
        hsl[0] = (((hsl[0] + amount * 0.8 * step) % 360) + 360) % 360;
      } else {
        const i = colorChannel;
        hsl[i] = Math.min(1, Math.max(0, hsl[i] + (amount / 300) * step));
      }
      node.fill = hslToHex(hsl);
      node.fillOn = true;
    }
  }

  function applyPaint(role, color, how) {
    if (!model.selection.length) {
      flash('Select something first');
      return;
    }
    const before = model.snapshot();
    model.paint(model.selectionRoots(), role, color);
    if (model.commit(before)) {
      emit('color', { how, role });
    }
    render();
  }

  function openPopover(role, anchor) {
    if (!model.selection.length) {
      flash('Select something first');
      return;
    }
    popover.innerHTML = PALETTE.map((c) => `<button type="button" style="background:${c}" data-color="${c}" aria-label="${c}"></button>`).join('');
    popover.dataset.role = role;
    popover.hidden = false;
    popover.style.left = anchor.offsetLeft + 'px';
  }

  function closePopover() {
    popover.hidden = true;
  }

  // ---------- Creation ----------

  function modeFrom(event, plain) {
    if (event.shiftKey) {
      return 'child';
    }
    if (event.altKey) {
      return 'parent';
    }
    if (event.ctrlKey || event.metaKey) {
      return 'sibling';
    }
    return plain;
  }

  function createObject(type, event) {
    const wrapper = type === 'group' || type === 'cloner';
    const mode = modeFrom(event, wrapper ? 'wrap' : 'plain');
    const before = model.snapshot();
    const hadSelection = model.selection.length > 0;
    model.create(type, mode, ARTBOARD);
    model.commit(before);
    if (model.isShapeType(type)) {
      tool = 'move';
      setWidgetMode('handles', 'create');
    }
    emit('create', { kind: type, mode: hadSelection ? mode : 'plain' });
    const words = { wrap: 'wrapped the selection', parent: 'is the parent', child: 'added as child', sibling: 'added as sibling', plain: 'added' };
    flash(model.get(model.selection[0]).name + ' ' + (hadSelection ? words[mode] : 'added'));
    render();
  }

  // ---------- Keyboard ----------

  function setTool(next, how) {
    tool = next;
    if (how) {
      emit('tool', { tool: next, how });
    }
    render();
  }

  function setWidgetMode(next, how) {
    if (widgetMode === next) {
      return;
    }
    widgetMode = next;
    emit('mode', { mode: next, how });
    render();
  }

  function onKeyDown(event) {
    mods.shift = event.shiftKey;
    mods.alt = event.altKey;
    mods.ctrl = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    const ctrl = event.ctrlKey || event.metaKey;

    if (event.key === 'Alt') {
      event.preventDefault();
    }
    if (ctrl) {
      const handled = {
        z: () => (event.shiftKey ? model.redo() && emit('redo', {}) : model.undo() && emit('undo', {})),
        y: () => model.redo() && emit('redo', {}),
        d: () => duplicateSelection(),
        a: () => (event.shiftKey ? select([], 'deselect') : selectAll()),
        i: () => event.shiftKey && invertSelection(),
        0: () => {
          fitArtboard();
          emit('fit', { how: 'ctrl-0' });
        },
        1: () => {
          zoomAround(viewCenter(), 1 / view.scale);
          emit('zoom', { how: 'ctrl-1' });
        },
      }[key];
      if (handled) {
        event.preventDefault();
        handled();
        render();
      }
      return;
    }

    if (['v', 'r', 's', 'z', 'c'].includes(key)) {
      event.preventDefault();
      if (!event.repeat && !held[key]) {
        held[key] = { used: false };
        renderStatus();
      }
      return;
    }
    if (key === 'u') {
      setTool('shape', 'key');
    } else if (key === 'f') {
      const box = model.bounds(model.selectionRoots());
      if (box) {
        fitTo(box, 60, 4);
        emit('frame', {});
        render();
      }
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      if (model.selection.length) {
        const before = model.snapshot();
        model.remove(model.selectionRoots());
        model.commit(before);
        emit('delete', {});
        render();
      }
    } else if (event.key === 'Escape') {
      if (cancelDrag()) {
        flash('Cancelled');
      } else if (model.entered) {
        const group = model.entered;
        model.entered = model.get(group).parent;
        model.selection = [group];
        render();
      } else if (tool === 'shape') {
        setTool('move');
      }
    } else {
      renderStatus();
    }
  }

  function onKeyUp(event) {
    mods.shift = event.shiftKey;
    mods.alt = event.altKey;
    mods.ctrl = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    if (held[key] !== undefined && held[key]) {
      const state = held[key];
      held[key] = null;
      if (key === 'c') {
        if (!state.used) {
          colorChannel = (colorChannel + 1) % 3;
          flash('Hold C now changes ' + ['hue', 'saturation', 'lightness'][colorChannel]);
        }
      } else if (!state.used && key === 'v' && tool === 'move') {
        // In the Move tool, tapping V toggles between the Shape box and Handles.
        setWidgetMode(widgetMode === 'handles' ? 'box' : 'handles', 'v');
        flash(widgetMode === 'handles' ? 'Handles' : 'Shape box');
        emit('sticky', { key, mode: 'tap' });
      } else if (!state.used) {
        // A tap switches to that tool and keeps it.
        const next = { v: 'move', r: 'rotate', s: 'scale', z: 'zoom' }[key];
        setTool(next, 'tap');
        emit('sticky', { key, mode: 'tap' });
      }
      renderStatus();
    }
  }

  function viewCenter() {
    const size = svgSize();
    return { x: view.x + size.w / 2 / view.scale, y: view.y + size.h / 2 / view.scale };
  }

  function selectAll() {
    const scope = model.entered ? model.get(model.entered).children : model.roots;
    select(scope.slice(), 'all');
  }

  function invertSelection() {
    const scope = model.entered ? model.get(model.entered).children : model.roots;
    select(scope.filter((id) => !model.selection.includes(id)), 'invert');
  }

  function duplicateSelection() {
    if (!model.selection.length) {
      return;
    }
    const before = model.snapshot();
    model.duplicate(model.selectionRoots());
    model.commit(before);
    emit('duplicate', {});
    flash('Duplicated in place: drag to see the copy');
  }

  // ---------- Wiring ----------

  svg.addEventListener('pointerdown', onPointerDown);
  svg.addEventListener('pointermove', onPointerMove);
  svg.addEventListener('pointerup', onPointerUp);
  svg.addEventListener('pointercancel', () => cancelDrag());
  svg.addEventListener('wheel', onWheel, { passive: false });
  svg.addEventListener('mousedown', (event) => {
    if (event.button === 1) {
      event.preventDefault();
    }
  });
  svg.addEventListener('contextmenu', (event) => event.preventDefault());
  root.addEventListener('keydown', onKeyDown);
  root.addEventListener('keyup', onKeyUp);
  root.addEventListener('blur', () => {
    for (const key of Object.keys(held)) {
      held[key] = null;
    }
    renderStatus();
  });

  $('.pc-tool[data-tool="move"]').addEventListener('click', () => setTool('move', 'click'));
  $('.pc-tool[data-tool="shape"]').addEventListener('click', () => setTool('shape', 'click'));
  root.querySelectorAll('[data-shape]').forEach((button) => {
    button.addEventListener('click', (event) => {
      shapeKind = button.dataset.shape;
      if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) {
        // Holding a modifier while picking creates the shape right away.
        createObject(shapeKind, event);
        return;
      }
      setTool('shape', 'flyout');
      button.closest('.pc-flyout-host').classList.add('closed');
    });
  });
  root.querySelectorAll('.pc-flyout-host').forEach((host) => {
    host.addEventListener('mouseleave', () => host.classList.remove('closed'));
  });

  const railSwatches = $('.pc-swatch-flyout');
  railSwatches.innerHTML = PALETTE.map((c) => `<button type="button" style="background:${c}" data-color="${c}" aria-label="${c}"></button>`).join('') +
    '<p>Click: fill · Alt-click: stroke</p>';
  railSwatches.addEventListener('click', (event) => {
    const color = event.target.dataset && event.target.dataset.color;
    if (color) {
      applyPaint(event.altKey ? 'stroke' : 'fill', color, event.altKey ? 'rail-stroke' : 'rail');
    }
  });

  root.querySelectorAll('.pc-paint').forEach((box) => {
    const role = box.dataset.role;
    box.querySelector('.pc-chip').addEventListener('click', (event) => {
      event.stopPropagation();
      if (!popover.hidden && popover.dataset.role === role) {
        closePopover();
      } else {
        openPopover(role, box);
      }
    });
    box.querySelector('input').addEventListener('change', (event) => {
      const before = model.snapshot();
      model.setPaintEnabled(model.selectionRoots(), role, event.target.checked);
      model.commit(before);
      render();
    });
  });
  popover.addEventListener('click', (event) => {
    const color = event.target.dataset && event.target.dataset.color;
    if (color) {
      applyPaint(popover.dataset.role, color, 'swatch');
      closePopover();
    }
  });

  root.querySelectorAll('.pc-mode button').forEach((button) => {
    button.addEventListener('click', () => setWidgetMode(button.dataset.mode, 'click'));
  });

  root.querySelectorAll('[data-create]').forEach((button) => {
    button.addEventListener('click', (event) => createObject(button.dataset.create, event));
  });

  tree.addEventListener('click', (event) => {
    const row = event.target.closest('.pc-row');
    if (!row) {
      return;
    }
    const id = row.dataset.id;
    if (event.shiftKey) {
      select([...new Set([...model.selection, id])], 'om');
    } else if (event.ctrlKey || event.metaKey) {
      select(model.selection.includes(id) ? model.selection.filter((x) => x !== id) : [...model.selection, id], 'om');
    } else {
      select([id], 'om');
    }
    render();
  });

  $('.pc-reset').addEventListener('click', () => {
    const before = model.snapshot();
    model.remove(model.roots.slice());
    model.entered = null;
    model.commit(before);
    render();
  });

  // Keep the artboard fitted while the page settles, until the reader moves the view.
  let viewTouched = false;
  for (const name of ['wheel', 'pointerdown']) {
    svg.addEventListener(name, () => {
      viewTouched = true;
    });
  }
  new ResizeObserver(() => {
    if (!viewTouched) {
      fitArtboard();
    }
    render();
  }).observe(svg);
  requestAnimationFrame(() => {
    fitArtboard();
    render();
  });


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
    const panel = first && first.closest('.pc-tree, .pc-attr');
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

  return { model, render, setHighlight };
};

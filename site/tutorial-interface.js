// Interface tutorial: guided screenshot tour and workspace layout playground.

(() => {
  // ---------- Guided tour ----------

  const STEPS = window.TOUR_STEPS;

  const stage = document.getElementById('stage');
  const spot = document.getElementById('spot');
  const hotspots = document.getElementById('hotspots');
  const zoom = document.getElementById('zoom');
  const shotDefault = document.getElementById('shot');
  const shotAnimation = document.getElementById('shot-animation');
  const ZOOM = 1.5;

  function place(element, rect) {
    element.style.left = rect[0] + '%';
    element.style.top = rect[1] + '%';
    element.style.width = rect[2] + '%';
    element.style.height = rect[3] + '%';
  }

  // Scales the screenshot up to 1.5x around the step's area, less when the area
  // would no longer fit, and keeps the picture covering the whole stage.
  function zoomTo(rect) {
    const [x, y, w, h] = rect;
    const scale = Math.max(1, Math.min(ZOOM, 92 / w, 92 / h));
    const clamp = (value) => Math.min(0, Math.max(100 - 100 * scale, value));
    const tx = clamp(50 - scale * (x + w / 2));
    const ty = clamp(50 - scale * (y + h / 2));
    zoom.style.transform = 'translate(' + tx + '%, ' + ty + '%) scale(' + scale + ')';
    // Keep the frame the same on-screen thickness at any zoom.
    spot.style.borderWidth = (3 / scale) + 'px';
    spot.style.borderRadius = (10 / scale) + 'px';
  }

  const player = window.createTutorialPlayer({
    steps: STEPS,
    audioFolder: 'interface',
    onStep(index, step) {
      place(spot, step.rect);
      spot.classList.toggle('whole', index === 0);
      zoomTo(step.rect);
      const animation = step.shot === 'animation';
      shotAnimation.classList.toggle('hidden', !animation);
      shotDefault.classList.toggle('hidden', animation);
    },
  });

  // Hotspots for every area. The overview and the right panel span other
  // areas, so they get none.
  STEPS.forEach((step, index) => {
    if (index > 0 && step.title !== 'Right Panel') {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', 'Show ' + step.title);
      place(button, step.rect);
      button.addEventListener('click', () => player.go(index, true));
      hotspots.appendChild(button);
    }
  });

  function handleKey(event) {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      player.go(player.current + 1, true);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      player.go(player.current - 1, true);
    } else if (event.key === ' ' && event.target === stage) {
      event.preventDefault();
      player.togglePlay();
    }
  }

  stage.addEventListener('keydown', handleKey);
  document.getElementById('tour').addEventListener('keydown', (event) => {
    if (event.target !== stage && event.target.tagName !== 'INPUT') {
      handleKey(event);
    }
  });

  // ---------- Layout playground ----------

  const EDITORS = ['Dope Sheet', 'F-curves', 'Node Graph', 'Clips', 'Xsheet', 'Storyboard'];
  const PLACES = [
    ['bottom', 'Bottom panel'],
    ['left', 'Left edge'],
    ['inside', 'Right, inside'],
    ['outside', 'Right, outside'],
    ['float', 'Floating'],
  ];

  const DEFAULTS = {
    anim: false,
    expand: false,
    full: false,
    dock: true,
    assets: false,
    places: Object.fromEntries(EDITORS.map((name) => [name, 'bottom'])),
  };

  let state = structuredClone(DEFAULTS);
  const sim = document.getElementById('sim');
  const note = document.getElementById('sim-note');
  const grid = document.getElementById('editor-grid');
  const inputs = {
    anim: document.getElementById('s-anim'),
    expand: document.getElementById('s-expand'),
    full: document.getElementById('s-full'),
    dock: document.getElementById('s-dock'),
    assets: document.getElementById('s-assets'),
  };

  const selects = {};
  EDITORS.forEach((name) => {
    const row = document.createElement('label');
    row.className = 'editor-row';
    const label = document.createElement('span');
    label.textContent = name;
    const select = document.createElement('select');
    PLACES.forEach(([value, text]) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = text;
      select.appendChild(option);
    });
    select.addEventListener('change', () => {
      state.places[name] = select.value;
      if (select.value !== 'bottom') {
        state.anim = true;
        state.expand = true;
      }
      draw('editor', name);
    });
    row.append(label, select);
    grid.appendChild(row);
    selects[name] = select;
  });

  Object.entries(inputs).forEach(([key, input]) => {
    input.addEventListener('change', () => {
      state[key] = input.checked;
      if (key === 'expand' && input.checked) {
        state.anim = true;
      }
      if (key === 'anim' && !input.checked) {
        state.expand = false;
      }
      draw(key);
    });
  });

  document.getElementById('s-reset').addEventListener('click', () => {
    state = structuredClone(DEFAULTS);
    draw('reset');
  });

  // One element per region, reused so changes animate.
  const blocks = {};
  function block(id, cls, html) {
    let element = blocks[id];
    if (!element) {
      element = document.createElement('div');
      element.className = 'blk ' + cls;
      sim.appendChild(element);
      blocks[id] = element;
    }
    if (element.dataset.html !== html) {
      element.innerHTML = html;
      element.dataset.html = html;
    }
    return element;
  }

  function show(element, rect) {
    element.classList.remove('hidden');
    place(element, rect);
  }

  function hide(element) {
    element.classList.add('hidden');
  }

  const NOTES = {
    anim: 'Animation Mode adds the timeline. Collapsed, it is a slim transport strip with play controls; outside Animation Mode the bottom panel stays out of the way.',
    expand: 'The expanded timeline shows the dope sheet. Its icons switch between Dope Sheet, F-curves, Node Graph, Clips, Xsheet and Storyboard.',
    full: 'Right Panel runs the right dock down to the status bar, and the bottom panel takes only the width beside it. Great on ultrawide screens.',
    dock: 'Collapsed, the right dock leaves a slim rail you can click to bring it back.',
    assets: 'The Assets dock opens to the left of the tool rail. It is hidden on a fresh workspace.',
    reset: 'Reset Workspace puts every panel and editor back where it started.',
  };

  function draw(changed, editorName) {
    Object.entries(inputs).forEach(([key, input]) => {
      input.checked = state[key];
    });
    EDITORS.forEach((name) => {
      selects[name].value = state.places[name];
    });

    const M = 1.2;          // margin between regions, %
    const menuH = 6;
    const statusH = 4.5;
    const top = menuH + M;
    const bottomEdge = 100 - statusH - M;
    const assetsW = state.assets ? 13 : 0;
    const railW = 4.5;
    const dockW = state.dock ? 25 : 3.5;
    const sideW = 9;

    const bottomEditors = EDITORS.filter((name) => state.places[name] === 'bottom');
    const at = (where) => EDITORS.filter((name) => state.places[name] === where);
    const leftEditors = state.anim ? at('left') : [];
    const insideEditors = state.anim ? at('inside') : [];
    const outsideEditors = state.anim ? at('outside') : [];
    const floatEditors = state.anim ? at('float') : [];

    let bottomH = 0;
    if (state.anim) {
      bottomH = state.expand && bottomEditors.length ? 28 : 6;
    }

    // Horizontal layout from the left.
    let x = M;
    const assetsX = x;
    if (state.assets) {
      x += assetsW + M;
    }
    const leftX = x;
    if (leftEditors.length) {
      x += sideW + M;
    }
    const railX = x;
    x += railW + M;
    const canvasX = x;

    // From the right.
    let right = 100 - M;
    const outsideX = outsideEditors.length ? right - sideW : right;
    if (outsideEditors.length) {
      right -= sideW + M;
    }
    const dockX = right - dockW;
    right = dockX - M;
    const insideX = insideEditors.length ? right - sideW : right;
    if (insideEditors.length) {
      right -= sideW + M;
    }
    const canvasRight = right;

    // Bottom panel extent.
    const bottomTop = bottomEdge - bottomH;
    // Full height: side columns run to the status bar, so the bottom panel
    // fills only the space between them.
    let bottomLeft = M;
    let bottomRight = 100 - M;
    if (state.full) {
      bottomLeft = leftEditors.length ? leftX + sideW + M : M;
      bottomRight = insideEditors.length ? insideX - M : dockX - M;
    }
    const workBottom = bottomH ? bottomTop - M : bottomEdge;

    show(block('menu', 'menu', 'File  Edit  Select  Create  Render  View  Help'), [M, M * 0.6, 100 - 2 * M, menuH - M * 0.6]);

    const assets = block('assets', 'assets', 'Assets');
    if (state.assets) {
      show(assets, [assetsX, top, assetsW, workBottom - top]);
    } else {
      hide(assets);
      place(assets, [M, top, 0, workBottom - top]);
    }

    show(block('rail', 'rail', 'Tools'), [railX, top, railW, workBottom - top]);
    show(block('context', 'context', 'Context toolbar'), [canvasX, top, canvasRight - canvasX, 6]);
    show(block('canvas', 'canvas', 'Canvas'), [canvasX, top + 6 + M, canvasRight - canvasX, workBottom - top - 6 - M]);

    // Right dock.
    const dockBottom = state.full ? bottomEdge : workBottom;
    const om = block('om', 'om', 'Object Manager');
    const attr = block('attr', 'attr', 'Attributes · Motion · Color');
    const dockRail = block('dockrail', 'dockrail', 'Dock');
    if (state.dock) {
      const split = top + (dockBottom - top) * 0.5;
      show(om, [dockX, top, dockW, split - top - M / 2]);
      show(attr, [dockX, split + M / 2, dockW, dockBottom - split - M / 2]);
      hide(dockRail);
    } else {
      hide(om);
      hide(attr);
      show(dockRail, [dockX, top, dockW, dockBottom - top]);
    }

    // Bottom panel.
    const bottom = block(
      'bottom',
      'bottom',
      state.expand && bottomEditors.length
        ? '<div class="tabs">' + bottomEditors.map((name, i) => '<span class="' + (i === 0 ? 'on' : '') + '">' + name + '</span>').join('') + '</div><div>Timeline</div>'
        : 'Transport strip · ▶'
    );
    if (bottomH) {
      show(bottom, [bottomLeft, bottomTop, bottomRight - bottomLeft, bottomH]);
    } else {
      hide(bottom);
      place(bottom, [bottomLeft, bottomEdge, bottomRight - bottomLeft, 0]);
    }

    // Side columns follow the full-height extent.
    const sideBottom = state.full ? bottomEdge : workBottom;
    sideColumn('left', leftEditors, leftX, sideBottom);
    sideColumn('inside', insideEditors, insideX, dockBottom);
    sideColumn('outside', outsideEditors, outsideX, dockBottom);

    // Floating editors.
    EDITORS.forEach((name, index) => {
      const element = block('float-' + name, 'float', name);
      if (floatEditors.includes(name)) {
        const fx = canvasX + 6 + index * 4;
        const fy = top + 14 + index * 5;
        show(element, [fx, fy, 30, 22]);
      } else {
        hide(element);
      }
    });

    show(block('status', 'status', 'Status bar'), [M, 100 - statusH, 100 - 2 * M, statusH - M * 0.6]);

    if (changed === 'editor') {
      const where = state.places[editorName];
      const label = PLACES.find(([value]) => value === where)[1].toLowerCase();
      note.textContent = where === 'bottom'
        ? editorName + ' is back in the bottom panel.'
        : editorName + ' now sits at the ' + label + ' position. Its icon leaves the bottom panel until you return it.';
      if (where === 'float') {
        note.textContent = editorName + ' floats in its own window, even on another screen. Close it and it returns to the bottom.';
      }
    } else if (changed && NOTES[changed]) {
      note.textContent = NOTES[changed];
    } else {
      note.textContent = 'The default workspace: Animation Mode off, right dock open.';
    }
  }

  function sideColumn(where, names, x, bottom) {
    const element = block('side-' + where, 'side', names.join(' · ') || ' ');
    const top = 6 + 1.2;
    if (names.length) {
      show(element, [x, top, 9, bottom - top]);
    } else {
      hide(element);
    }
  }

  draw();
})();

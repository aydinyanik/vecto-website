// Typography demo: a small Vecto-like editor for the Typography tutorial.
//
// createTypographyDemo(root, { onEvent }) lays out live, editable text. As in
// Vecto, the Text tool (T) makes point text with a click and area text with a
// drag; Artistic Text on Curve (Shift+T) types along a curve you click. Font,
// Weight, Size, Letter spacing, Line height and Alignment restyle the text, and
// a Text Effector assigned in the text's Effectors tab reveals it character by
// character, word by word or line by line, with a caret.
//
// Every glyph is placed by the demo's own layout (measured with a canvas), so
// the same glyphs can sit on a line, wrap in a frame, follow a curve or be
// revealed by the effector. Labels follow Vecto's Text Properties.

window.createTypographyDemo = function createTypographyDemo(root, options = {}) {
  const emit = options.onEvent || (() => {});
  const SVGNS = 'http://www.w3.org/2000/svg';

  const FONTS = [
    ['Bricolage Grotesque', "'Bricolage Grotesque', sans-serif"],
    ['Instrument Sans', "'Instrument Sans', sans-serif"],
    ['JetBrains Mono', "'JetBrains Mono', monospace"],
    ['Georgia', 'Georgia, serif'],
  ];
  const CURVE = 'M 30 270 C 130 150 330 150 440 270';
  const KIND_NAMES = { point: 'Point Text', area: 'Area Text', path: 'Path Text' };
  const AFFECT = [['chars', 'Characters'], ['words', 'Words'], ['lines', 'Lines']];
  const TOOLS = [
    ['move', 'Move', 'V'],
    ['text', 'Text', 'T'],
    ['curvetext', 'Artistic Text on Curve', 'Shift+T'],
  ];

  const fresh = () => ({
    texts: [],
    effector: null,
    selected: null,
    tool: 'move',
    editing: null,
    tabs: {},
    animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  });
  const state = fresh();
  let nextId = 1;
  let clock = 0;

  root.classList.add('fd', 'td');
  root.tabIndex = 0;
  root.setAttribute('role', 'application');
  root.setAttribute('aria-label', 'Typography demo');
  root.innerHTML = `
    <div class="fd-main">
      <div class="fd-toolbar">
        ${TOOLS.map(([id, name, key]) => `<button type="button" data-tool="${id}" title="${name} (${key})">${icon(id)}<span>${id === 'curvetext' ? 'Text on Curve' : name}</span></button>`).join('')}
        <span class="td-sep" aria-hidden="true"></span>
        <button type="button" data-add="effector" title="Effectors > Text">${icon('effector')}Text Effector</button>
        <span class="fd-spacer"></span>
        <button type="button" class="fd-animate" aria-pressed="true">Animate</button>
        <button type="button" class="fd-reset">Start over</button>
      </div>
      <svg class="fd-svg td-svg" viewBox="-20 -40 510 360" preserveAspectRatio="xMidYMid meet"></svg>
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
      move: '<path d="M5 3l10 6-4.5 1.2L13 16l-2 1-2.6-5.6L5 14z" fill="currentColor"/>',
      text: '<path d="M4 5h12M10 5v11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
      point: '<path d="M4 5h12M10 5v11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
      area: '<rect x="3" y="4" width="14" height="12" rx="1" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="2 2"/><path d="M6 8h8M6 11h6" stroke="currentColor" stroke-width="1.4"/>',
      curvetext: '<path d="M3 16C5 9 15 9 17 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M6 4h8M10 4v7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
      path: '<path d="M3 16C5 9 15 9 17 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M6 4h8M10 4v7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
      curve: '<path d="M3 15C6 4 14 4 17 15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
      effector: '<path d="M4 15l3-8 3 5 3-7 3 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>',
    };
    return '<svg class="fd-icon" viewBox="0 0 20 20" aria-hidden="true">' + paths[name] + '</svg>';
  }

  const find = (id) => state.texts.find((t) => t.id === id);
  const selectedText = () => find(state.selected);
  const editingText = () => find(state.editing);

  // ---------- Measuring ----------

  const measureCanvas = document.createElement('canvas').getContext('2d');
  const fontCss = (t) => FONTS.find(([name]) => name === t.font)[1];

  function advance(ch, t) {
    measureCanvas.font = `${Math.round(t.weight)} ${t.size}px ${fontCss(t)}`;
    return measureCanvas.measureText(ch).width;
  }

  // Letter spacing is added after every character, in document units.
  // Line height is a multiple of the size.
  const lineStep = (t) => t.size * t.lineHeight;

  function runWidth(text, t) {
    let w = 0;
    for (const ch of text) {
      w += advance(ch, t) + t.letterSpacing;
    }
    return w;
  }

  // Breaks the text into lines: at every Enter, and in area text also where a
  // word would cross the frame's right edge.
  function breakLines(t) {
    const out = [];
    for (const paragraph of t.text.split('\n')) {
      if (t.kind !== 'area') {
        out.push(paragraph);
        continue;
      }
      let line = '';
      for (const word of paragraph.split(' ')) {
        const tryLine = line ? line + ' ' + word : word;
        if (line && runWidth(tryLine, t) - t.letterSpacing > t.width) {
          out.push(line);
          line = word;
        } else {
          line = tryLine;
        }
      }
      out.push(line);
    }
    return out;
  }

  // ---------- Layout ----------

  let curveNode = null;

  // One entry per glyph: its character, center point and angle, and its
  // character, word and line number for the effector. `end` is where a caret
  // after the last character goes.
  function layout(t) {
    const glyphs = [];
    const lines = breakLines(t);
    let word = 0;
    let end = { x: t.x, y: t.y, angle: 0 };

    if (t.kind === 'path') {
      const total = curveNode.getTotalLength();
      const text = lines.join(' ');
      let s = (t.curveStart / 100) * total;
      const at = (dist) => {
        const along = t.flip ? total - dist : dist;
        const clamp = (v) => Math.max(0, Math.min(total, v));
        const p = curveNode.getPointAtLength(clamp(along));
        const q = curveNode.getPointAtLength(clamp(along + 0.5));
        const r = curveNode.getPointAtLength(clamp(along - 0.5));
        let angle = Math.atan2(q.y - r.y, q.x - r.x);
        if (t.flip) {
          angle += Math.PI;
        }
        // Normal Offset lifts the baseline off the curve.
        const nx = Math.sin(angle) * t.normalOffset;
        const ny = -Math.cos(angle) * t.normalOffset;
        return { x: p.x + nx, y: p.y + ny, angle: angle * 180 / Math.PI };
      };
      [...text].forEach((ch) => {
        const w = advance(ch, t);
        const mid = s + w / 2;
        s += w + t.letterSpacing;
        if (ch === ' ') {
          word++;
          return;
        }
        glyphs.push({ ch, ...at(mid), index: glyphs.length, word, line: 0 });
      });
      end = at(s + 2);
      return { glyphs, end, lines: 1 };
    }

    lines.forEach((line, li) => {
      const run = Math.max(0, runWidth(line, t) - t.letterSpacing);
      let x = t.x;
      if (t.kind === 'area') {
        x += t.align === 'center' ? (t.width - run) / 2 : t.align === 'right' ? t.width - run : 0;
      } else {
        x -= t.align === 'center' ? run / 2 : t.align === 'right' ? run : 0;
      }
      const y = t.y + li * lineStep(t) + (t.kind === 'area' ? t.size * 0.9 : 0);
      for (const ch of line) {
        const w = advance(ch, t);
        if (ch === ' ') {
          word++;
        } else {
          glyphs.push({ ch, x: x + w / 2, y, angle: 0, index: glyphs.length, word, line: li });
        }
        x += w + t.letterSpacing;
      }
      end = { x: x + 2, y, angle: 0 };
      word++;
    });
    return { glyphs, end, lines: lines.length };
  }

  // ---------- Effector ----------

  // How far the reveal has got, 0..1: the effector's Progress, or a loop while
  // Animate is on.
  function progress() {
    const e = state.effector;
    if (state.animate) {
      const cycle = (clock * 0.3) % 1.25;
      return Math.min(1, cycle);
    }
    return e.progress / 100;
  }

  // Which glyphs show, and where the caret sits.
  function reveal(t, result) {
    const e = state.effector;
    if (!e || !e.on || e.target !== t.id || !e.reveal) {
      return null;
    }
    const unitOf = (g) => (t.affect === 'words' ? g.word : t.affect === 'lines' ? g.line : g.index);
    const units = result.glyphs.length ? unitOf(result.glyphs[result.glyphs.length - 1]) + 1 : 0;
    const shown = Math.floor(progress() * units + 1e-6);
    const visible = result.glyphs.map((g) => unitOf(g) < shown);
    let caret = null;
    if (e.caret && !(shown >= units && e.hideWhenComplete)) {
      const lastShown = result.glyphs.filter((g, i) => visible[i]).pop();
      if (!lastShown) {
        caret = result.glyphs[0] ? { ...result.glyphs[0], x: result.glyphs[0].x - advance(result.glyphs[0].ch, t) / 2 } : result.end;
      } else {
        const w = advance(lastShown.ch, t) / 2 + 2;
        const a = lastShown.angle * Math.PI / 180;
        caret = { x: lastShown.x + Math.cos(a) * w, y: lastShown.y + Math.sin(a) * w, angle: lastShown.angle };
      }
    }
    return { visible, caret };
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

  function caretLine(t, at, parent, cls) {
    el('line', {
      x1: 0, x2: 0, y1: -t.size * 0.78, y2: t.size * 0.2, class: cls,
      transform: `translate(${at.x.toFixed(2)} ${at.y.toFixed(2)}) rotate(${at.angle.toFixed(2)})`,
    }, parent);
  }

  function renderCanvas() {
    svg.innerHTML = '';
    el('rect', { x: -10, y: -30, width: 490, height: 340, rx: 4, class: 'fd-board' }, svg);
    const used = state.texts.some((t) => t.kind === 'path');
    curveNode = el('path', {
      d: CURVE, 'data-pick': 'curve',
      class: 'td-curve' + (state.selected === 'curve' ? ' selected' : '') + (used ? ' used' : '') + (state.tool === 'curvetext' ? ' target' : ''),
    }, svg);
    // A wide invisible stroke makes the thin curve easy to click.
    el('path', { d: CURVE, 'data-pick': 'curve', class: 'td-curve-hit' }, svg);

    for (const t of state.texts) {
      const result = layout(t);
      const shown = reveal(t, result);
      const group = el('g', { class: 'td-text', 'data-pick': t.id }, svg);
      result.glyphs.forEach((g, i) => {
        if (shown && !shown.visible[i]) {
          return;
        }
        const node = el('text', {
          x: 0, y: 0, 'text-anchor': 'middle', 'font-size': t.size, 'font-weight': Math.round(t.weight), fill: t.color,
          transform: `translate(${g.x.toFixed(2)} ${g.y.toFixed(2)}) rotate(${g.angle.toFixed(2)})`,
        }, group);
        node.style.fontFamily = fontCss(t);
        node.textContent = g.ch;
      });
      // Clicks between the letters still hit the text.
      const box = textBox(t, result);
      el('rect', { x: box.x, y: box.y, width: box.w, height: box.h, class: 'td-hit' }, group);
      if (shown && shown.caret && (!state.effector.blink || Math.floor(clock * 2.5) % 2 === 0)) {
        caretLine(t, shown.caret, svg, 'td-fxcaret');
      }

      if (state.selected === t.id) {
        el('rect', { x: box.x, y: box.y, width: box.w, height: box.h, class: 'td-bbox' + (t.kind === 'area' ? ' frame' : '') }, svg);
        if (t.kind === 'area') {
          el('rect', { x: t.x + t.width - 5, y: box.y + box.h / 2 - 10, width: 10, height: 20, rx: 3, class: 'fd-handle td-width', 'data-drag': 'width' }, svg);
        }
      }
      if (state.editing === t.id) {
        caretLine(t, result.end, svg, 'td-caret');
      }
    }
  }

  function textBox(t, result) {
    if (t.kind === 'area') {
      return { x: t.x, y: t.y, w: t.width, h: Math.max(t.size * 1.2, (result.lines - 1) * lineStep(t) + t.size * 1.2) };
    }
    const pts = result.glyphs.length ? result.glyphs : [result.end];
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    const reach = t.kind === 'path' ? t.size * 0.8 : 0;
    for (const g of pts) {
      const half = g.ch ? advance(g.ch, t) / 2 : 2;
      x0 = Math.min(x0, g.x - half - reach);
      x1 = Math.max(x1, g.x + half + reach);
      y0 = Math.min(y0, g.y - t.size * (t.kind === 'path' ? 1.1 : 0.8));
      y1 = Math.max(y1, g.y + t.size * (t.kind === 'path' ? 0.5 : 0.25));
    }
    return { x: x0 - 4, y: y0 - 4, w: x1 - x0 + 8, h: y1 - y0 + 8 };
  }

  function renderTree() {
    const pad = (depth) => `padding-left:${8 + depth * 16}px`;
    const row = (id, depth, iconName, label) =>
      `<div class="fd-row${state.selected === id ? ' selected' : ''}" data-sel="${id}" style="${pad(depth)}">${icon(iconName)}<span>${label}</span></div>`;
    const rows = state.texts.slice().reverse().map((t) => row(t.id, 0, t.kind, KIND_NAMES[t.kind]));
    if (state.effector) {
      const e = state.effector;
      rows.unshift(`<div class="fd-row md-row${state.selected === 'effector' ? ' selected' : ''}${e.on ? '' : ' off'}" data-sel="effector" style="${pad(0)}">` +
        `<input type="checkbox" class="md-on" data-on="effector" aria-label="Text Effector on"${e.on ? ' checked' : ''}>` +
        `${icon('effector')}<span>Text Effector</span></div>`);
    }
    rows.push(row('curve', 0, 'curve', 'Curve'));
    tree.innerHTML = rows.join('');
  }

  function number(key, label, value, min, max, unit, decimals) {
    const shown = (decimals ? value.toFixed(decimals) : Math.round(value)) + (unit ? ' ' + unit : '');
    return `<div class="fd-num nofield" data-target="${key}" data-min="${min}" data-max="${max}">` +
      `<span class="fd-num-label">${label}</span><span class="fd-num-value">${shown}</span></div>`;
  }

  function select(key, label, value, choices) {
    return `<label class="fd-select" data-target="${key}"><span>${label}</span><select data-key="${key}">` +
      choices.map(([v, text]) => `<option value="${v}"${v === value ? ' selected' : ''}>${text}</option>`).join('') +
      '</select></label>';
  }

  function check(key, label, on) {
    return `<label class="fd-check" data-target="${key}"><input type="checkbox" data-check="${key}"${on ? ' checked' : ''}>${label}</label>`;
  }

  function alignButtons(t) {
    const bars = { left: [3, 3, 3], center: [3, 5, 3], right: [3, 7, 3] };
    const widths = { left: [14, 10, 14], center: [14, 10, 14], right: [14, 10, 14] };
    return '<div class="td-align" data-target="align"><span>Alignment</span>' +
      ['left', 'center', 'right'].map((a) => {
        const svgIcon = '<svg class="fd-icon" viewBox="0 0 20 20" aria-hidden="true">' +
          bars[a].map((x, i) => `<rect x="${a === 'right' ? 17 - widths[a][i] : a === 'center' ? 10 - widths[a][i] / 2 : x}" y="${5 + i * 4}" width="${widths[a][i]}" height="2" rx="1" fill="currentColor"/>`).join('') +
          '</svg>';
        return `<button type="button" data-align="${a}" aria-pressed="${t.align === a}" aria-label="Align ${a}">${svgIcon}</button>`;
      }).join('') + '</div>';
  }

  function tabBar(id, tabs) {
    let tab = state.tabs[id] || tabs[0][0];
    if (!tabs.some(([t]) => t === tab)) {
      tab = tabs[0][0];
    }
    return [tab, '<div class="fd-tabs" role="tablist">' +
      tabs.map(([t, label]) => `<button type="button" role="tab" class="fd-tab" data-tab="${t}" aria-selected="${t === tab}">${label}</button>`).join('') +
      '</div>'];
  }

  function renderAttributes() {
    const t = selectedText();
    let html = '';
    if (t) {
      const tabs = [['text', 'Text']];
      if (t.kind === 'path') {
        tabs.push(['curve', 'Curve']);
      }
      tabs.push(['effectors', 'Effectors']);
      const [tab, bar] = tabBar(t.id, tabs);
      html += `<div class="fd-attr-head"><span>${KIND_NAMES[t.kind]}</span></div>${bar}<div class="fd-tab-body">`;
      if (tab === 'text') {
        html += '<div class="fd-group"><h4>Font</h4>' +
          select('font', 'Font', t.font, FONTS.map(([name]) => [name, name])) +
          number('weight', 'Weight', t.weight, 400, 800, '') +
          number('size', 'Size', t.size, 8, 120, '') +
          alignButtons(t) + '</div>' +
          '<div class="fd-group"><h4>Spacing</h4>' +
          number('letterSpacing', 'Letter spacing', t.letterSpacing, -10, 40, '', 1) +
          number('lineHeight', 'Line height', t.lineHeight, 0.7, 2.5, '', 2) + '</div>';
        if (t.kind === 'area') {
          html += '<p class="fd-note">Drag the handle on the frame’s right edge: the text reflows instead of stretching.</p>';
        }
      } else if (tab === 'curve') {
        html += '<div class="fd-num nofield td-link"><span class="fd-num-label">Curve</span><span class="fd-num-value">Curve</span></div>' +
          number('curveStart', 'Curve Start', t.curveStart, 0, 100, '%') +
          number('normalOffset', 'Normal Offset', t.normalOffset, -40, 40, '') +
          check('flip', 'Flip Direction', t.flip);
      } else {
        const e = state.effector;
        if (e && e.target === t.id) {
          html += '<div class="fd-layer td-assign" data-target="assign"><p>' + icon('effector') + 'Text Effector</p>' +
            select('affect', 'Affect', t.affect, AFFECT) + '</div>';
        } else {
          html += '<p class="fd-note">No effectors yet. Select this text and click Text Effector to add one and assign it here.</p>';
        }
      }
      html += '</div>';
    } else if (state.selected === 'effector' && state.effector) {
      const e = state.effector;
      html += '<div class="fd-attr-head"><span>Text Effector</span></div><div class="fd-tab-body">' +
        '<div class="fd-group"><h4>Reveal</h4>' +
        check('reveal', 'Reveal', e.reveal) +
        number('progress', 'Progress', state.animate ? progress() * 100 : e.progress, 0, 100, '%') +
        (state.animate ? '<p class="fd-note td-animnote">Animate is on, so Progress plays from 0 to 100 %. Switch Animate off to scrub it.</p>' : '') +
        '</div><div class="fd-group"><h4>Caret</h4>' +
        check('caret', 'Caret', e.caret) +
        check('blink', 'Blink', e.blink) +
        check('hideWhenComplete', 'Hide When Complete', e.hideWhenComplete) +
        '</div></div>';
    } else if (state.selected === 'curve') {
      html += '<div class="fd-attr-head"><span>Curve</span></div>' +
        '<p class="fd-note">A plain curve. Click it with Artistic Text on Curve (Shift+T) to type along it.</p>';
    } else {
      html += '<p class="fd-note">Nothing selected. Press T and click the canvas to add text.</p>';
    }
    attr.innerHTML = html;
  }

  function renderStatus() {
    let text = message;
    if (!text) {
      if (state.editing) {
        text = 'Typing. Enter starts a new line, Ctrl+Enter finishes, Escape cancels.';
      } else if (state.tool === 'text') {
        text = 'Click for point text · drag for area text';
      } else if (state.tool === 'curvetext') {
        text = 'Click a curve to type along it';
      } else if (!state.texts.length) {
        text = 'Press T, or pick the Text tool, then click on the canvas.';
      } else {
        text = 'Drag text to move it. Double-click it to edit.';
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
    renderTree();
    renderAttributes();
    renderStatus();
    root.querySelectorAll('[data-tool]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.tool === state.tool));
    });
    $('[data-add="effector"]').disabled = Boolean(state.effector) || !selectedText();
    $('.fd-animate').setAttribute('aria-pressed', String(state.animate));
    root.dataset.tool = state.tool;
    applyHighlights();
    startMotion();
  }

  // ---------- Editing ----------

  function newText(kind, x, y, width) {
    const t = {
      id: 't' + nextId++, kind, x, y, width: width || 0, text: '', font: FONTS[0][0], weight: 700,
      size: kind === 'area' ? 24 : 48, letterSpacing: 0, lineHeight: 1.2, align: 'left', color: '#17131F',
      curveStart: 10, normalOffset: 0, flip: false, affect: 'chars',
    };
    state.texts.push(t);
    state.selected = t.id;
    state.editing = t.id;
    editStart = null;
    emit('create', { kind });
    return t;
  }

  // The text before editing started, so Escape can cancel. null: a new text.
  let editStart = null;

  function finishEditing(cancel) {
    const t = editingText();
    state.editing = null;
    if (!t) {
      return;
    }
    if (cancel && editStart !== null) {
      t.text = editStart;
    }
    if (!t.text.trim()) {
      // An empty text goes away, as in Vecto.
      state.texts = state.texts.filter((x) => x !== t);
      if (state.effector && state.effector.target === t.id) {
        state.effector = null;
      }
      state.selected = null;
    } else if (!cancel) {
      emit('commit', { kind: t.kind, lines: t.text.split('\n').length });
    }
    state.tool = 'move';
  }

  function startEditing(t) {
    state.editing = t.id;
    state.selected = t.id;
    editStart = t.text;
    emit('edit', {});
  }

  root.addEventListener('keydown', (event) => {
    if (event.target.tagName === 'SELECT' || event.target.tagName === 'INPUT') {
      return;
    }
    const t = editingText();
    if (t) {
      if (event.key === 'Escape') {
        finishEditing(true);
      } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
        finishEditing(false);
      } else if (event.key === 'Backspace') {
        t.text = t.text.slice(0, -1);
      } else if (event.key === 'Enter') {
        t.text += '\n';
      } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
        t.text += event.key;
      } else {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      render();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const key = event.key.toLowerCase();
    const tool = key === 'v' ? 'move' : key === 't' ? (event.shiftKey ? 'curvetext' : 'text') : null;
    if (tool) {
      event.preventDefault();
      event.stopPropagation();
      state.tool = tool;
      render();
    }
  });

  // ---------- Pointer ----------

  function toWorld(event) {
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(svg.getScreenCTM().inverse());
  }

  svg.addEventListener('pointerdown', (event) => {
    root.focus({ preventScroll: true });
    const p = toWorld(event);
    const pickNode = event.target.closest('[data-pick]');
    const pick = pickNode ? pickNode.dataset.pick : null;
    event.preventDefault();
    try {
      svg.setPointerCapture(event.pointerId);
    } catch (error) {
      // Capture can fail for an already released pointer; the drag still works.
    }

    if (event.target.dataset && event.target.dataset.drag === 'width') {
      const t = selectedText();
      drag = { kind: 'width', t, start: p.x, width: t.width };
      return;
    }
    if (state.editing) {
      // Clicking away commits the text and keeps the current tool.
      const tool = state.tool;
      finishEditing(false);
      state.tool = tool;
      if (pick !== state.selected) {
        render();
      }
    }

    if (state.tool === 'curvetext') {
      if (pick === 'curve') {
        const t = newText('path', 0, 0);
        t.size = 36;
        render();
        flash('Path Text: type along the curve.');
      } else {
        flash('Click the curve to type along it.');
      }
      return;
    }

    if (state.tool === 'text') {
      if (pick && pick !== 'curve') {
        startEditing(find(pick));
        render();
        return;
      }
      drag = { kind: 'create', x: p.x, y: p.y, cx: p.x, cy: p.y };
      return;
    }

    state.selected = pick;
    const t = find(pick);
    if (t && t.kind !== 'path') {
      drag = { kind: 'move', t, start: p, x: t.x, y: t.y };
    }
    render();
  });

  svg.addEventListener('pointermove', (event) => {
    if (!drag) {
      return;
    }
    const p = toWorld(event);
    if (drag.kind === 'create') {
      drag.cx = p.x;
      drag.cy = p.y;
      renderCanvas();
      const w = Math.abs(drag.cx - drag.x);
      const h = Math.abs(drag.cy - drag.y);
      if (w > 4 || h > 4) {
        el('rect', { x: Math.min(drag.x, drag.cx), y: Math.min(drag.y, drag.cy), width: w, height: h, class: 'td-bbox frame' }, svg);
      }
    } else if (drag.kind === 'move') {
      drag.t.x = drag.x + p.x - drag.start.x;
      drag.t.y = drag.y + p.y - drag.start.y;
      drag.moved = true;
      renderCanvas();
      applyHighlights();
    } else if (drag.kind === 'width') {
      drag.t.width = Math.max(40, Math.min(470, drag.width + p.x - drag.start));
      drag.moved = true;
      renderCanvas();
      applyHighlights();
    }
  });

  // Double-click text with the Move tool to edit it.
  svg.addEventListener('dblclick', (event) => {
    const pickNode = event.target.closest('[data-pick]');
    const t = pickNode && find(pickNode.dataset.pick);
    if (t && state.tool === 'move' && state.editing !== t.id) {
      startEditing(t);
      render();
    }
  });

  svg.addEventListener('pointerup', () => {
    if (!drag) {
      return;
    }
    const d = drag;
    drag = null;
    if (d.kind === 'create') {
      const w = Math.abs(d.cx - d.x);
      if (w > 30) {
        newText('area', Math.min(d.x, d.cx), Math.min(d.y, d.cy), w);
        flash('Area Text: the text wraps inside the frame.');
      } else {
        newText('point', d.x, d.y);
        flash('Point Text: one line that grows as you type.');
      }
      render();
    } else if (d.kind === 'width' && d.moved) {
      emit('reflow', {});
      render();
    } else if (d.kind === 'move' && d.moved) {
      emit('move', {});
    }
  });

  // ---------- Panels ----------

  root.querySelectorAll('[data-tool]').forEach((button) => {
    button.addEventListener('click', () => {
      finishEditing(false);
      state.tool = button.dataset.tool;
      render();
    });
  });

  $('[data-add="effector"]').addEventListener('click', () => {
    const t = selectedText();
    if (!t || state.effector) {
      return;
    }
    finishEditing(false);
    if (!find(t.id)) {
      render();
      return;
    }
    state.effector = { on: true, target: t.id, reveal: true, progress: 60, caret: true, blink: true, hideWhenComplete: false };
    state.selected = t.id;
    state.tabs[t.id] = 'effectors';
    emit('effector', {});
    flash('The Text Effector is assigned in the text’s Effectors tab.');
    render();
  });

  tree.addEventListener('click', (event) => {
    if (event.target.matches('[data-on]')) {
      state.effector.on = event.target.checked;
      emit('toggle', { on: state.effector.on });
      render();
      return;
    }
    const row = event.target.closest('.fd-row');
    if (row) {
      finishEditing(false);
      state.selected = row.dataset.sel;
      emit('select', { id: state.selected });
      render();
    }
  });

  attr.addEventListener('click', (event) => {
    const tab = event.target.closest('.fd-tab');
    if (tab) {
      state.tabs[state.selected] = tab.dataset.tab;
      emit('tab', { tab: tab.dataset.tab });
      render();
      return;
    }
    const align = event.target.closest('[data-align]');
    if (align) {
      selectedText().align = align.dataset.align;
      emit('param', { key: 'align' });
      render();
    }
  });

  attr.addEventListener('change', (event) => {
    const t = selectedText();
    const key = event.target.dataset.key || event.target.dataset.check;
    if (event.target.dataset.check) {
      const target = state.selected === 'effector' ? state.effector : t;
      target[key] = event.target.checked;
    } else if (key) {
      t[key] = event.target.value;
    }
    emit(state.selected === 'effector' ? 'effector-param' : 'param', { key });
    render();
  });

  // Scrub numbers sideways.
  const owner = () => (state.selected === 'effector' ? state.effector : selectedText());

  attr.addEventListener('pointerdown', (event) => {
    const num = event.target.closest('.fd-num[data-target]');
    if (!num) {
      return;
    }
    const key = num.dataset.target;
    if (key === 'progress' && state.animate) {
      flash('Switch Animate off to scrub Progress by hand.');
      return;
    }
    event.preventDefault();
    root.focus({ preventScroll: true });
    drag = { kind: 'scrub', key, startX: event.clientX, start: owner()[key], min: +num.dataset.min, max: +num.dataset.max };
    num.setPointerCapture(event.pointerId);
  });
  attr.addEventListener('pointermove', (event) => {
    if (!drag || drag.kind !== 'scrub') {
      return;
    }
    const step = (drag.max - drag.min) / 300;
    owner()[drag.key] = Math.min(drag.max, Math.max(drag.min, drag.start + (event.clientX - drag.startX) * step));
    drag.moved = true;
    renderCanvas();
    renderAttributes();
    applyHighlights();
  });
  attr.addEventListener('pointerup', () => {
    if (drag && drag.kind === 'scrub') {
      if (drag.moved) {
        emit(state.selected === 'effector' ? 'effector-param' : 'param', { key: drag.key });
      }
      drag = null;
      render();
    }
  });

  $('.fd-animate').addEventListener('click', () => {
    state.animate = !state.animate;
    if (!state.animate && state.effector) {
      state.effector.progress = 100;
    }
    emit('animate', { on: state.animate });
    render();
  });
  $('.fd-reset').addEventListener('click', () => {
    Object.assign(state, fresh());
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
    const e = state.effector;
    const moving = (e && e.on && (state.animate || (e.caret && e.blink))) || state.editing;
    if (moving && visible) {
      renderCanvas();
      if (state.selected === 'effector' && state.animate && !drag) {
        const value = root.querySelector('.fd-num[data-target="progress"] .fd-num-value');
        if (value) {
          value.textContent = Math.round(progress() * 100) + ' %';
        }
      }
      applyHighlights();
      requestAnimationFrame(tick);
    } else {
      running = false;
      last = null;
    }
  }

  function startMotion() {
    if (!running && visible) {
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

  // Fonts load after the first paint; lay the text out again once they are in.
  if (document.fonts) {
    document.fonts.ready.then(() => render());
  }

  render();
  return { render, setHighlight };
};

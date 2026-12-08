// FX demo: a small Vecto-like editor for the Effects and compositing tutorial.
//
// createFxDemo(root, { onEvent }) shows two objects, a Star and the word POP.
// As in Vecto, FX live on a Style tag: the first FX added to an object creates
// the tag, and its FX show as rows under it in the Object Manager. FX run top to
// bottom. An ordinary FX processes the image at its position and its result
// becomes the new "previous result". An FX Group runs its children on its Input
// (Parent input, Previous result or Object original) and then either composites
// that branch over the result (Composite branch) or replaces the source with it
// (Replace / process). A group can repeat its children (Repeat: Iterations, Each
// Pass Starts From, Keep, Draw Order, Include Source), and an Index Field on a
// parameter gives each pass its own value. FX Reference composites the output
// of another FX or group into the stack with its own blend mode and opacity.
//
// The evaluation mirrors Vecto's renderer (process_scope / repeat_group) and is
// run on canvas bitmaps, so the browser draws it live.

window.createFxDemo = function createFxDemo(root, options = {}) {
  const emit = options.onEvent || (() => {});

  const W = 640;
  const H = 360;

  const TYPES = {
    shadow: { name: 'Drop Shadow', cat: 'Shadow & Glow' },
    stroke: { name: 'Stroke', cat: 'Shadow & Glow' },
    blur: { name: 'Gaussian Blur', cat: 'Blur & Sharpen' },
    hsl: { name: 'Hue / Saturation / Luminance', cat: 'Color Correction' },
    transform: { name: 'Transform', cat: 'Distort' },
    group: { name: 'FX Group' },
    ref: { name: 'FX Reference' },
  };
  // Generated FX draw a new contribution behind the source; processing FX change the image itself.
  const GENERATED = new Set(['shadow', 'stroke']);

  const BLENDS = [['normal', 'Normal'], ['multiply', 'Multiply'], ['screen', 'Screen'], ['overlay', 'Overlay'],
    ['darken', 'Darken'], ['lighten', 'Lighten'], ['difference', 'Difference']];
  const COLORS = [['#E8352B', 'Red'], ['#FFC21A', 'Yellow'], ['#17131F', 'Ink'], ['#FFFFFF', 'White'], ['#2F6FE8', 'Blue']];
  const SHADOW_COLORS = [['#17131F', 'Ink'], ['#5B3FD9', 'Purple'], ['#E8352B', 'Red']];

  // Number parameters: [key, label, min, max, unit, step, decimals, field?]
  const PARAMS = {
    shadow: [['ox', 'Offset X', -100, 100, ' px', 1, 0, true], ['oy', 'Offset Y', -100, 100, ' px', 1, 0, true],
      ['radius', 'Radius', 0, 100, ' px', 1, 0, true], ['alpha', 'Color Opacity', 0, 100, '%', 1, 0, false]],
    stroke: [['size', 'Size', 0, 60, ' px', 1, 0, true]],
    blur: [['radius', 'Radius', 0, 100, ' px', 1, 0, true]],
    hsl: [['hue', 'Hue', -180, 180, '°', 1, 0, true], ['sat', 'Saturation', -100, 100, '', 1, 0, true],
      ['lum', 'Luminance', -100, 100, '', 1, 0, true]],
    transform: [['px', 'Position X', -300, 300, ' px', 1, 0, true], ['py', 'Position Y', -300, 300, ' px', 1, 0, true],
      ['rot', 'Rotation', -360, 360, '°', 1, 0, true], ['scale', 'Scale X', -400, 400, '%', 1, 0, true]],
    ref: [],
    group: [],
  };
  const DEFAULTS = {
    shadow: () => ({ ox: 8, oy: 8, radius: 12, alpha: 75, color: '#17131F', output: 'both' }),
    stroke: () => ({ size: 6, color: '#E8352B' }),
    blur: () => ({ radius: 12 }),
    hsl: () => ({ hue: 0, sat: 0, lum: 0 }),
    transform: () => ({ px: 0, py: 0, rot: 0, scale: 100 }),
    ref: () => ({ source: null }),
    group: () => ({ input: 'parent', composition: 'composite', iterations: 1, mode: 'accumulate', keep: 'last', order: 'behind', includeSource: false }),
  };
  const DEFAULT_BLEND = { shadow: 'multiply' };
  // The value of each setting that leaves the picture unchanged.
  const NEUTRAL = { scale: 100 };

  const fresh = () => ({
    objs: [
      { id: 'star', name: 'Star', style: false, fx: [], open: true },
      { id: 'pop', name: 'POP', style: false, fx: [], open: true },
    ],
    sel: { obj: 'star' }, // { obj } | { obj, style: true } | { obj, uid }
    tab: 'fx',
    menu: null, // { scope: { obj, parent, index } } or null
    nextUid: 1,
  });

  let state = fresh();
  // Only one object shows at a time; the lessons switch between them.
  let focus = 'star';
  const shown = () => state.objs.filter((o) => o.id === focus);
  let problems = {};

  root.classList.add('fd', 'xd');
  root.tabIndex = 0;
  root.setAttribute('role', 'application');
  root.setAttribute('aria-label', 'Effects demo');
  root.innerHTML = `
    <div class="fd-main">
      <div class="fd-toolbar">
        <button type="button" class="xd-menu-btn" aria-haspopup="menu">${icon('fx')}FX<span aria-hidden="true">▾</span></button>
        <span class="fd-spacer"></span>
        <button type="button" class="xd-compare" aria-pressed="false" title="Hold to see the objects without FX">Hold to compare</button>
        <button type="button" class="fd-reset">Start over</button>
      </div>
      <svg class="fd-svg xd-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
        <rect class="xd-board" x="0" y="0" width="${W}" height="${H}"/>
        <g class="xd-grid"></g>
        <foreignObject x="0" y="0" width="${W}" height="${H}" class="xd-fo"><canvas xmlns="http://www.w3.org/1999/xhtml" class="xd-canvas"></canvas></foreignObject>
        <g class="xd-objects"></g>
        <g class="xd-sel"></g>
      </svg>
      <div class="fd-status"></div>
    </div>
    <div class="fd-side">
      <div class="fd-title">Object Manager</div>
      <div class="fd-tree xd-tree"></div>
      <div class="fd-title">Attributes</div>
      <div class="fd-attr"></div>
    </div>
    <div class="ad-menu xd-menu" role="menu" hidden></div>
    <div class="cd-ghost" hidden></div>`;

  const $ = (s) => root.querySelector(s);
  const svg = $('.xd-svg');
  const objLayer = $('.xd-objects');
  const selLayer = $('.xd-sel');
  const tree = $('.xd-tree');
  const attr = $('.fd-attr');
  const status = $('.fd-status');
  const menu = $('.xd-menu');
  const ghost = $('.cd-ghost');
  let message = '';
  let messageTimer = 0;
  let comparing = false;

  // Light grid so blur, shadows and blend modes have something to show against.
  (() => {
    let g = '';
    for (let x = 40; x < W; x += 40) {
      g += `<line x1="${x}" y1="0" x2="${x}" y2="${H}"/>`;
    }
    for (let y = 40; y < H; y += 40) {
      g += `<line x1="0" y1="${y}" x2="${W}" y2="${y}"/>`;
    }
    $('.xd-grid').innerHTML = g;
  })();

  function icon(name) {
    const paths = {
      fx: '<path d="M4 16l2.5-12H12M4.5 10H10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M11 9l5 7M16 9l-5 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
      tag: '<path d="M3 3h7l7 7-7 7-7-7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="7" cy="7" r="1.5" fill="currentColor"/>',
      star: '<path d="M10 2.5l2.2 4.8 5.2.5-3.9 3.5 1.1 5.1L10 13.8l-4.6 2.6 1.1-5.1-3.9-3.5 5.2-.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
      text: '<path d="M4 5V3.5h12V5M10 3.5V17M7.5 17h5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
      group: '<path d="M2.5 5.5h5l1.5 2h8.5v8.5h-15z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
      ref: '<path d="M8 12a3.5 3.5 0 0 1 0-5l2-2a3.5 3.5 0 0 1 5 5l-1 1M12 8a3.5 3.5 0 0 1 0 5l-2 2a3.5 3.5 0 0 1-5-5l1-1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
      field: '<path d="M3 15c3-8 5-8 7-3s4 5 7-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
      repeat: '<path d="M4 8a5 5 0 0 1 9-2l1 1M16 12a5 5 0 0 1-9 2l-1-1M14 3v4h-4M6 17v-4h4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
    };
    return '<svg class="fd-icon" viewBox="0 0 20 20" aria-hidden="true">' + paths[name] + '</svg>';
  }

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fixed = (v, dec) => (Math.abs(v) < 0.5 * 10 ** -dec ? 0 : v).toFixed(dec);

  // ---------- Model helpers ----------

  const getObj = (id) => state.objs.find((o) => o.id === id);

  // Finds an FX by uid: its object, the list that holds it, its index and its parent group.
  function locate(uid) {
    for (const o of state.objs) {
      const hit = (function walk(list, parent) {
        for (let i = 0; i < list.length; i++) {
          if (list[i].uid === uid) {
            return { o, list, index: i, fx: list[i], parent };
          }
          if (list[i].children) {
            const r = walk(list[i].children, list[i]);
            if (r) {
              return r;
            }
          }
        }
        return null;
      })(o.fx, null);
      if (hit) {
        return hit;
      }
    }
    return null;
  }

  function flatten(list, depth = 0, parent = null, out = []) {
    for (const fx of list) {
      out.push({ fx, depth, parent });
      if (fx.children) {
        flatten(fx.children, depth + 1, fx, out);
      }
    }
    return out;
  }

  const selFx = () => (state.sel && state.sel.uid ? (locate(state.sel.uid) || {}).fx || null : null);

  function contains(group, uid) {
    return Boolean(group.children) && group.children.some((c) => c.uid === uid || contains(c, uid));
  }

  // The nearest enclosing group that repeats, or null.
  function repeatingAncestor(uid) {
    let hit = locate(uid);
    while (hit && hit.parent) {
      if (hit.parent.s.iterations > 1) {
        return hit.parent;
      }
      hit = locate(hit.parent.uid);
    }
    return null;
  }

  function makeFx(type) {
    const fx = {
      uid: state.nextUid++,
      type,
      name: TYPES[type].name,
      enabled: true,
      blend: DEFAULT_BLEND[type] || 'normal',
      opacity: 100,
      s: DEFAULTS[type](),
      fields: {},
    };
    if (type === 'group') {
      fx.children = [];
      fx.open = true;
    }
    return fx;
  }

  // "Star / Gaussian Blur [2]": the name a source picker shows.
  function sourceLabel(o, fx) {
    const same = flatten(o.fx).filter((r) => r.fx.name === fx.name);
    const n = same.length > 1 ? ' [' + (same.findIndex((r) => r.fx === fx) + 1) + ']' : '';
    return o.name + ' / ' + fx.name + n;
  }

  // ---------- Evaluation: the FX stack on canvases ----------

  // Working resolution. Every image is a full-canvas bitmap in document space.
  const S = Math.max(1, Math.min(1.5, window.devicePixelRatio || 1));
  const PW = Math.round(W * S);
  const PH = Math.round(H * S);

  // Bitmaps are borrowed from a pool for one render, then reused by the next.
  const pool = [];
  let used = 0;
  function alloc() {
    let c = pool[used];
    if (!c) {
      c = document.createElement('canvas');
      c.width = PW;
      c.height = PH;
      pool.push(c);
    }
    used++;
    const x = c.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
    x.filter = 'none';
    x.clearRect(0, 0, PW, PH);
    return c;
  }

  // Stroke grows the silhouette with an SVG filter: dilate half way, then blur and threshold
  // for round corners. The canvas reaches it through ctx.filter = url(#…).
  const dilateDefs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  dilateDefs.setAttribute('aria-hidden', 'true');
  dilateDefs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  root.appendChild(dilateDefs);
  const dilateIds = new Set();
  const demoId = 'xd' + Math.random().toString(36).slice(2, 7);
  function dilateFilter(px) {
    const r = Math.max(0.5, Math.round(px * 2) / 2);
    const id = demoId + '-dil-' + String(r).replace('.', '_');
    if (!dilateIds.has(id)) {
      dilateIds.add(id);
      dilateDefs.insertAdjacentHTML('beforeend',
        `<filter id="${id}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="0" y="0" width="${PW}" height="${PH}" color-interpolation-filters="sRGB">` +
        `<feMorphology operator="dilate" radius="${r / 2}"/><feGaussianBlur stdDeviation="${r / 4}"/>` +
        '<feComponentTransfer><feFuncA type="linear" slope="30" intercept="-0.2"/></feComponentTransfer></filter>');
    }
    return `url(#${id})`;
  }

  // Draws `src` into a fresh bitmap; `setup` may set a filter, alpha or transform first.
  function paint(src, setup) {
    const c = alloc();
    const x = c.getContext('2d');
    if (setup) {
      setup(x);
    }
    x.drawImage(src, 0, 0);
    return c;
  }
  function over(top, bottom) {
    const c = paint(bottom);
    c.getContext('2d').drawImage(top, 0, 0);
    return c;
  }
  function blend(top, bottom, mode) {
    const c = paint(bottom);
    const x = c.getContext('2d');
    x.globalCompositeOperation = mode === 'normal' ? 'source-over' : mode;
    x.drawImage(top, 0, 0);
    return c;
  }
  // (1 − t)·a + t·b, on premultiplied colors.
  function mix(a, b, t) {
    if (t >= 1) {
      return b;
    }
    const c = paint(a, (x) => { x.globalAlpha = 1 - t; });
    const x = c.getContext('2d');
    x.globalCompositeOperation = 'lighter';
    x.globalAlpha = t;
    x.drawImage(b, 0, 0);
    return c;
  }
  const fade = (a, t) => (t >= 1 ? a : paint(a, (x) => { x.globalAlpha = t; }));
  const blurImage = (a, radius) => (radius > 0 ? paint(a, (x) => { x.filter = `blur(${(radius / 2) * S}px)`; }) : a);
  function tint(a, color, alpha = 1) {
    const c = paint(a);
    const x = c.getContext('2d');
    x.globalCompositeOperation = 'source-in';
    x.globalAlpha = alpha;
    x.fillStyle = color;
    x.fillRect(0, 0, PW, PH);
    return c;
  }

  // Runs one object's Style stack. `original` is the object as drawn before its FX
  // (Object original); `pivot` is the center of its own bounds.
  function evaluate(o, original, pivot) {
    const captures = {};

    // An Index Field gives each pass its own share of the setting: the first pass
    // gets Low and the last gets High, in percent of the way from "no change".
    const value = (fx, key, pass) => {
      const f = fx.fields[key];
      if (!f) {
        return fx.s[key];
      }
      const t = pass.count > 1 ? pass.index / (pass.count - 1) : 0;
      const share = (f.low + (f.high - f.low) * t) / 100;
      const neutral = NEUTRAL[key] ?? 0;
      return neutral + (fx.s[key] - neutral) * share;
    };

    // One ordinary FX: the raw result before blend and opacity.
    function raw(fx, input, pass) {
      if (fx.type === 'blur') {
        return blurImage(input, Math.max(0, value(fx, 'radius', pass)));
      }
      if (fx.type === 'shadow') {
        const b = blurImage(input, Math.max(0, value(fx, 'radius', pass)));
        const moved = paint(b, (x) => x.translate(value(fx, 'ox', pass) * S, value(fx, 'oy', pass) * S));
        const shadow = tint(moved, fx.s.color, fx.s.alpha / 100);
        return fx.s.output === 'only' ? shadow : over(input, shadow);
      }
      if (fx.type === 'stroke') {
        const size = Math.max(0, value(fx, 'size', pass));
        if (size <= 0) {
          return input;
        }
        const band = tint(paint(input, (x) => { x.filter = dilateFilter(size * S); }), fx.s.color);
        // Outside: the band sits behind the artwork.
        return over(input, band);
      }
      if (fx.type === 'hsl') {
        const hue = value(fx, 'hue', pass);
        const sat = Math.max(0, 1 + value(fx, 'sat', pass) / 100);
        const lum = Math.max(0, 1 + value(fx, 'lum', pass) / 100);
        return paint(input, (x) => { x.filter = `hue-rotate(${hue}deg) saturate(${sat}) brightness(${lum})`; });
      }
      if (fx.type === 'transform') {
        // Turns and scales the picture around the center of the object's own bounds.
        const sc = value(fx, 'scale', pass) / 100;
        if (Math.abs(sc) < 1e-4) {
          return alloc();
        }
        return paint(input, (x) => {
          x.translate((pivot.x + value(fx, 'px', pass)) * S, (pivot.y + value(fx, 'py', pass)) * S);
          x.rotate(value(fx, 'rot', pass) * Math.PI / 180);
          x.scale(sc, sc);
          x.translate(-pivot.x * S, -pivot.y * S);
        });
      }
      if (fx.type === 'ref') {
        return captures[fx.s.source];
      }
      return input;
    }

    // One FX stage: run it, then combine its result with its input by blend mode and Opacity.
    function stage(fx, input, pass) {
      const r = raw(fx, input, pass);
      captures[fx.uid] = r;
      let combined;
      if (fx.type === 'ref') {
        combined = blend(r, input, fx.blend);
      } else if (GENERATED.has(fx.type) || fx.blend === 'normal') {
        combined = r;
      } else {
        combined = blend(r, input, fx.blend);
      }
      return mix(input, combined, fx.opacity / 100);
    }

    // A group's result joined with what came before it.
    function compose(input, output, g, replace) {
      const c = replace || !input ? output : blend(output, input, g.blend);
      return input ? mix(input, c, g.opacity / 100) : fade(c, g.opacity / 100);
    }

    // Whether a list holds anything that would change the image.
    const active = (list) => list.some((fx) => fx.enabled && (fx.type === 'group' ? active(fx.children) : !(fx.type === 'ref' && !refOk(fx))));

    function refOk(fx) {
      return fx.s.source != null && captures[fx.s.source] !== undefined;
    }

    function repeat(g, input) {
      const count = g.s.iterations;
      const keepAll = g.s.keep === 'all';
      const fromSource = g.s.mode === 'source';
      const behind = g.s.order === 'behind';
      let cur = input;
      let kept = null;
      if (keepAll && g.s.includeSource && !behind) {
        kept = input;
      }
      // From Source with Last Only depends only on the last pass.
      for (let k = fromSource && !keepAll ? count - 1 : 0; k < count; k++) {
        if (fromSource) {
          cur = input;
        }
        cur = scope(g.children, cur, cur, { index: k, count });
        if (keepAll) {
          kept = kept ? (behind ? over(kept, cur) : over(cur, kept)) : cur;
        }
      }
      if (keepAll) {
        if (g.s.includeSource && behind) {
          kept = over(input, kept);
        }
        cur = kept;
      }
      return cur;
    }

    function scope(list, parentInput, cur, pass) {
      let source = parentInput;
      let branches = null;
      // Shows the replaced source in front of the independent branches.
      const present = () => (branches ? over(source, branches) : source);
      for (const fx of list) {
        if (fx.type !== 'group') {
          if (!fx.enabled) {
            continue;
          }
          if (fx.type === 'ref' && !refOk(fx)) {
            problems[fx.uid] = fx.s.source == null ? 'Pick a Source.' : 'The Source runs after this FX Reference. Move the reference below it.';
            continue;
          }
          cur = stage(fx, cur, pass);
          // Ordinary FX consume the combined image at this point.
          source = cur;
          branches = null;
          continue;
        }
        const replace = fx.s.composition === 'replace';
        const sourceInput = fx.s.input !== 'previous';
        if (!fx.enabled || !active(fx.children)) {
          if (replace && sourceInput) {
            cur = present();
          }
          continue;
        }
        const accumulated = cur;
        const branchInput = fx.s.input === 'parent' ? parentInput : fx.s.input === 'original' ? original : accumulated;
        const output = fx.s.iterations > 1 ? repeat(fx, branchInput) : scope(fx.children, branchInput, branchInput, pass);
        captures[fx.uid] = output;
        const unaffected = replace && sourceInput ? source : accumulated;
        cur = compose(unaffected, output, fx, replace);
        if (!sourceInput) {
          // Previous result processes the combined image: nothing is kept apart.
          source = cur;
          branches = null;
        } else if (replace) {
          source = cur;
          cur = present();
        } else {
          // Keep the branch's own contribution, without another copy of the source.
          branches = compose(branches, output, fx, false);
        }
      }
      return cur;
    }

    return scope(o.fx, original, original, { index: 0, count: 1 });
  }

  // ---------- Rendering: canvas ----------

  const STAR_D = (() => {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 ? 40 : 92;
      pts.push((320 + r * Math.cos(a)).toFixed(1) + ',' + (178 + r * Math.sin(a)).toFixed(1));
    }
    return 'M' + pts.join('L') + 'Z';
  })();
  const STAR_PATH = new Path2D(STAR_D);
  const POP_FONT = '800 112px "Bricolage Grotesque", system-ui, sans-serif';

  // Invisible copies of the shapes take the clicks and give the bounds.
  function hitShape(id) {
    if (id === 'star') {
      return `<path d="${STAR_D}" stroke-width="4"/>`;
    }
    const [x, y, w, h] = POP_FRAME;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  }

  // The object as drawn before its FX.
  function drawSource(id) {
    const c = alloc();
    const x = c.getContext('2d');
    x.scale(S, S);
    x.lineJoin = 'round';
    x.lineWidth = 4;
    x.strokeStyle = '#17131F';
    if (id === 'star') {
      x.fillStyle = '#7B5CFF';
      x.fill(STAR_PATH);
      x.stroke(STAR_PATH);
      x.beginPath();
      x.arc(320, 182, 16, 0, Math.PI * 2);
      x.fillStyle = '#FFE26A';
      x.fill();
      x.stroke();
    } else {
      x.font = POP_FONT;
      x.textAlign = 'center';
      if ('letterSpacing' in x) {
        x.letterSpacing = '-2px';
      }
      x.lineWidth = 8;
      x.strokeText('POP', 320, 216);
      x.fillStyle = '#1F4BFF';
      x.fillText('POP', 320, 216);
    }
    return c;
  }

  // POP is area text: like Vecto, its bounds are the text frame, which runs on past
  // the word to the right and below. Transform turns and scales around their center.
  const POP_FRAME = [196, 116, 248, 120];
  const BOXES = { star: [220, 76, 200, 200], pop: POP_FRAME };

  function bounds(id) {
    let [x, y, w, h] = BOXES[id];
    if (id === 'pop') {
      return { x, y, w, h };
    }
    try {
      const b = objLayer.querySelector(`[data-obj="${id}"]`).getBBox();
      if (b.width) {
        [x, y, w, h] = [b.x, b.y, b.width, b.height];
      }
    } catch (err) {
      // Not laid out yet: keep the estimate.
    }
    return { x, y, w, h };
  }

  const view = $('.xd-canvas');
  view.width = PW;
  view.height = PH;
  view.style.width = W + 'px';
  view.style.height = H + 'px';

  function renderCanvas() {
    problems = {};
    objLayer.innerHTML = shown().map((o) => `<g class="xd-obj" data-obj="${o.id}">${hitShape(o.id)}</g>`).join('');
    used = 0;
    const out = view.getContext('2d');
    out.clearRect(0, 0, PW, PH);
    for (const o of shown()) {
      const original = drawSource(o.id);
      const b = bounds(o.id);
      const result = comparing ? original : evaluate(o, original, { x: b.x + b.w / 2, y: b.y + b.h / 2 });
      out.drawImage(result, 0, 0);
    }
    const s = state.sel && state.sel.obj;
    if (s && shown().some((o) => o.id === s)) {
      // The shape's own bounds: FX never change them.
      const b = bounds(s);
      selLayer.innerHTML = `<rect class="xd-selbox" x="${b.x - 6}" y="${b.y - 6}" width="${b.w + 12}" height="${b.h + 12}" rx="4"/>`;
    } else {
      selLayer.innerHTML = '';
    }
  }

  // ---------- Rendering: Object Manager ----------

  function renderTree() {
    let html = '';
    for (const o of shown()) {
      const objSel = state.sel && state.sel.obj === o.id && !state.sel.uid && !state.sel.style;
      html += `<div class="fd-row xd-objrow${objSel ? ' selected' : ''}" data-obj-row="${o.id}" style="padding-left:8px">${icon(o.id === 'star' ? 'star' : 'text')}<span>${esc(o.name)}</span></div>`;
      if (!o.style) {
        continue;
      }
      const styleSel = state.sel && state.sel.obj === o.id && state.sel.style;
      const count = flatten(o.fx).length;
      html += `<div class="fd-row xd-stylerow${styleSel ? ' selected' : ''}" data-style-row="${o.id}" style="padding-left:24px">${icon('tag')}<span>Style</span>` +
        `<em class="xd-badge">FX ${count ? '●' : '○'}</em></div>`;
      html += rows(o, o.fx, 1, null);
    }
    const scroll = tree.scrollTop;
    tree.innerHTML = html;
    tree.scrollTop = scroll;
    const row = tree.querySelector('.selected');
    if (row) {
      const top = row.offsetTop - tree.offsetTop;
      if (top < tree.scrollTop) {
        tree.scrollTop = top;
      } else if (top + row.offsetHeight > tree.scrollTop + tree.clientHeight) {
        tree.scrollTop = top + row.offsetHeight - tree.clientHeight;
      }
    }
  }

  function rows(o, list, depth, parent) {
    let html = '';
    const pad = 24 + depth * 16;
    for (const fx of list) {
      const sel = state.sel && state.sel.uid === fx.uid;
      const isGroup = fx.type === 'group';
      const struck = !fx.enabled;
      const repeat = isGroup && fx.s.iterations > 1 ? `<em class="xd-rep" title="Repeats">${icon('repeat')}×${fx.s.iterations}</em>` : '';
      const fieldMark = Object.keys(fx.fields).length ? `<em class="xd-fieldmark" title="Index Field">${icon('field')}</em>` : '';
      html += `<div class="fd-row xd-fxrow${sel ? ' selected' : ''}${struck ? ' off' : ''}${isGroup ? ' xd-grouprow' : ''}" data-uid="${fx.uid}" data-row-type="${fx.type}" style="padding-left:${pad}px">` +
        (isGroup ? `<button type="button" class="xd-fold" data-fold="${fx.uid}" aria-label="${fx.open ? 'Collapse' : 'Expand'}">${fx.open ? '▾' : '▸'}</button>` : '<span class="xd-fold-pad"></span>') +
        `<button type="button" class="xd-dot" data-toggle="${fx.uid}" title="${fx.enabled ? 'Enabled. Click to bypass' : 'Bypassed. Click to enable'}">${fx.enabled ? '●' : '○'}</button>` +
        `${icon(isGroup ? 'group' : fx.type === 'ref' ? 'ref' : 'fx')}<span class="xd-fxname">${esc(fx.name)}</span>${repeat}${fieldMark}` +
        (problems[fx.uid] ? '<b class="cd-warn" title="Problem">⚠</b>' : '') + '</div>';
      if (isGroup && fx.open) {
        html += rows(o, fx.children, depth + 1, fx);
      }
    }
    const label = parent ? '+ Effect in Group' : '+ Effect';
    html += `<div class="fd-row xd-addrow" data-add-obj="${o.id}" data-add-parent="${parent ? parent.uid : ''}" style="padding-left:${pad + 16}px">${label}</div>`;
    return html;
  }

  // ---------- Rendering: Attributes ----------

  function num(field, label, value, min, max, unit, opts = {}) {
    const dec = opts.decimals ?? 0;
    const btn = opts.fieldKey ? `<button type="button" class="fd-fieldbtn${opts.bound ? ' bound' : ''}" data-fieldbtn="${opts.fieldKey}" title="${opts.bound ? 'Remove the Index Field' : 'Add an Index Field'}">${icon('field')}</button>` : '';
    return `<div class="fd-num${btn ? '' : ' nofield'}${opts.cls ? ' ' + opts.cls : ''}" data-field="${field}" ` +
      `data-min="${min}" data-max="${max}" data-step="${opts.step ?? 1}" data-dec="${dec}" data-unit="${unit}" title="Drag sideways to change">` +
      `<span class="fd-num-label">${label}</span><span class="fd-num-value">${fixed(value, dec)}${unit}</span>${btn}</div>`;
  }

  function select(setting, label, value, choices) {
    return `<label class="fd-select" data-setting="${setting}"><span>${label}</span><select data-select="${setting}">` +
      choices.map(([v, l]) => `<option value="${v}"${String(value) === String(v) ? ' selected' : ''}>${l}</option>`).join('') + '</select></label>';
  }

  function renderAttributes() {
    const o = state.sel ? getObj(state.sel.obj) : null;
    if (!o) {
      attr.innerHTML = '<p class="fd-note">Nothing selected. Click an object on the canvas or in the Object Manager.</p>';
      return;
    }
    const fx = selFx();
    if (!fx) {
      if (state.sel.style) {
        attr.innerHTML = `<div class="fd-attr-head"><span>Style</span> <span class="cd-on">on ${esc(o.name)}</span></div>` +
          `<p class="fd-note">This Style tag holds ${esc(o.name)}'s FX. They run from top to bottom. With the Style row selected, a new FX goes at the end of the stack, outside any group.</p>`;
        return;
      }
      attr.innerHTML = `<div class="fd-attr-head"><span>${esc(o.name)}</span></div>` +
        (o.style
          ? '<p class="fd-note">Click a row under the Style tag to edit that FX. FX never change the shape itself: Vecto draws the object, then runs its FX on the picture.</p>'
          : '<p class="fd-note">Open the FX menu to add an effect. The first FX adds a Style tag to hold the stack.</p>');
      return;
    }
    const isGroup = fx.type === 'group';
    const tabs = isGroup ? ['comp'] : ['fx', 'comp'];
    const tab = tabs.includes(state.tab) ? state.tab : tabs[0];
    let html = `<div class="fd-attr-head"><span>${esc(fx.name)}</span> <span class="cd-on">on ${esc(o.name)}</span></div>` +
      '<div class="fd-tabs">' +
      (isGroup ? '' : `<button type="button" class="fd-tab xd-tab-fx" data-tab="fx" aria-selected="${tab === 'fx'}">FX</button>`) +
      `<button type="button" class="fd-tab xd-tab-comp" data-tab="comp" aria-selected="${tab === 'comp'}">Compositing</button></div>`;

    if (tab === 'fx') {
      const inRepeat = Boolean(repeatingAncestor(fx.uid));
      if (fx.type === 'shadow') {
        html += select('color', 'Effect Color', fx.s.color, SHADOW_COLORS);
      } else if (fx.type === 'stroke') {
        html += '<p class="cd-readout">Position <b>Outside</b></p>' + select('color', 'Color', fx.s.color, COLORS);
      } else if (fx.type === 'transform') {
        html += '<p class="cd-readout">Link Scale <b>On</b></p>';
      }
      for (const [key, label, min, max, unit, step, dec, canField] of PARAMS[fx.type]) {
        const f = fx.fields[key];
        html += num('s.' + key, label, fx.s[key], min, max, unit, { step, decimals: dec, fieldKey: canField ? key : null, bound: Boolean(f), cls: f ? 'xd-driven' : '' });
        if (f) {
          html += '<div class="xd-field">' +
            `<p class="xd-field-head">${icon('field')} Index Field <span>Counts: Repeat Iterations</span></p>` +
            '<p class="cd-readout">Mode <b>Multiply</b></p>' +
            num('f.' + key + '.low', 'Low', f.low, -200, 200, '%') +
            num('f.' + key + '.high', 'High', f.high, -200, 200, '%') +
            `<p class="xd-field-note">${inRepeat
              ? `The first pass gets Low of the ${esc(label)}, the last pass gets High.`
              : 'Not inside a repeating FX Group, so it reads Low.'}</p></div>`;
        }
      }
      if (fx.type === 'shadow') {
        html += select('output', 'Output', fx.s.output, [['both', 'Source + effect'], ['only', 'Effect only']]);
      }
      if (fx.type === 'ref') {
        const choices = [['', 'None']];
        for (const r of flatten(o.fx)) {
          if (r.fx.uid !== fx.uid && r.fx.type !== 'ref' && !(r.fx.type === 'group' && contains(r.fx, fx.uid))) {
            choices.push([r.fx.uid, sourceLabel(o, r.fx)]);
          }
        }
        html += select('source', 'Source', fx.s.source ?? '', choices) +
          '<p class="fd-note">FX Reference composites the output of the Source here, as it was before any later FX, with this row\'s own Blending mode and Opacity.</p>';
      }
    } else {
      html += `<label class="fd-check"><input type="checkbox" data-check="enabled"${fx.enabled ? ' checked' : ''}> Enabled</label>` +
        select('blend', 'Blending mode', fx.blend, BLENDS) +
        num('opacity', 'Opacity', fx.opacity, 0, 100, '%');
      if (isGroup) {
        const s = fx.s;
        html += '<div class="fd-group xd-groupsec"><h4>Group</h4>' +
          select('input', 'Input', s.input, [['parent', 'Parent input'], ['previous', 'Previous result'], ['original', 'Object original']]) +
          select('composition', 'Composition', s.composition, [['composite', 'Composite branch'], ['replace', 'Replace / process']]) +
          '</div><div class="fd-group xd-repeatsec"><h4>Repeat</h4>' +
          num('s.iterations', 'Iterations', s.iterations, 1, 12, '', { step: 1 }) +
          select('mode', 'Each Pass Starts From', s.mode, [['source', 'From Source'], ['accumulate', 'Accumulate']]) +
          select('keep', 'Keep', s.keep, [['all', 'All Passes'], ['last', 'Last Only']]) +
          (s.keep === 'all'
            ? select('order', 'Draw Order', s.order, [['behind', 'Last Behind'], ['top', 'Last on Top']]) +
              `<label class="fd-check"><input type="checkbox" data-check="s.includeSource"${s.includeSource ? ' checked' : ''}> Include Source</label>`
            : '') +
          '</div>';
        if (s.composition === 'replace') {
          html += '<p class="fd-note">Replace / process ignores the Blending mode.</p>';
        }
      }
    }
    if (problems[fx.uid]) {
      html += `<p class="cd-problem">⚠ ${esc(problems[fx.uid])}</p>`;
    }
    attr.innerHTML = html;
  }

  // ---------- Status, menu ----------

  function renderStatus() {
    if (message) {
      status.textContent = message;
      return;
    }
    const fx = selFx();
    if (fx && fx.type === 'group') {
      status.textContent = 'Drag rows to reorder. Drop on a group row to move an FX into it.';
    } else if (fx) {
      status.textContent = 'Drag numbers sideways to change them. Drag rows to reorder the stack.';
    } else if (state.sel) {
      status.textContent = 'Open FX to add an effect to ' + getObj(state.sel.obj).name + '.';
    } else {
      status.textContent = 'Click an object to select it.';
    }
  }

  function flash(text) {
    message = text;
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => {
      message = '';
      renderStatus();
    }, 3800);
    renderStatus();
  }

  // Where a new FX goes: inside the selected group, after the selected FX, or at the end.
  function insertionPoint() {
    if (!state.sel) {
      return null;
    }
    const o = getObj(state.sel.obj);
    const fx = selFx();
    if (fx) {
      const hit = locate(fx.uid);
      if (fx.type === 'group') {
        return { o, list: fx.children, index: fx.children.length, group: fx };
      }
      return { o, list: hit.list, index: hit.index + 1, group: hit.parent };
    }
    return { o, list: o.fx, index: o.fx.length, group: null };
  }

  function openMenu(x, y, at) {
    state.menu = { at };
    const item = (type, label) => `<button type="button" role="menuitem" data-menu="${type}">${label || TYPES[type].name}</button>`;
    menu.innerHTML = '<div class="ad-menu-head">FX</div>' +
      item('group') + item('ref') + '<hr>' +
      '<div class="xd-menu-cat">Shadow &amp; Glow</div>' + item('shadow') + item('stroke') +
      '<div class="xd-menu-cat">Blur &amp; Sharpen</div>' + item('blur') +
      '<div class="xd-menu-cat">Distort</div>' + item('transform') +
      '<div class="xd-menu-cat">Color Correction</div>' + item('hsl');
    menu.hidden = false;
    const box = root.getBoundingClientRect();
    menu.style.left = clamp(x - box.left, 4, box.width - 240) + 'px';
    menu.style.top = clamp(y - box.top, 4, box.height - menu.offsetHeight - 4) + 'px';
    applyHighlights();
  }

  function closeMenu() {
    state.menu = null;
    menu.hidden = true;
  }

  function addFx(type, at) {
    const p = at || insertionPoint();
    if (!p) {
      flash('Select an object first.');
      return;
    }
    const sel = selFx();
    // FX Group wraps the selected FX, as in Vecto.
    if (type === 'group' && !at && sel && sel.type !== 'group') {
      const hit = locate(sel.uid);
      const g = makeFx('group');
      hit.list.splice(hit.index, 1, g);
      g.children.push(sel);
      p.o.style = true;
      state.sel = { obj: p.o.id, uid: g.uid };
      state.tab = 'comp';
      flash('Wrapped ' + sel.name + ' in an FX Group.');
      emit('group', { obj: p.o.id, wrapped: sel.type, summary: summary() });
      return;
    }
    const fx = makeFx(type);
    let list = p.list;
    let index = p.index;
    if (type === 'group' && !at && sel && sel.type === 'group') {
      // With a group selected, a new group goes just below it.
      const hit = locate(sel.uid);
      list = hit.list;
      index = hit.index + 1;
    }
    list.splice(index, 0, fx);
    p.o.style = true;
    state.sel = { obj: p.o.id, uid: fx.uid };
    state.tab = type === 'group' ? 'comp' : 'fx';
    const inGroup = list !== p.o.fx;
    flash('Added ' + fx.name + (inGroup ? ' inside the group.' : ' to ' + p.o.name + '.'));
    emit('add', { obj: p.o.id, type, inGroup, summary: summary() });
  }

  // A compact description of both stacks, for the lesson checks.
  function summary() {
    const out = {};
    for (const o of state.objs) {
      out[o.id] = flatten(o.fx).map((r) => ({
        type: r.fx.type,
        depth: r.depth,
        parent: r.parent ? r.parent.type : null,
        repeating: Boolean(repeatingAncestor(r.fx.uid)),
        enabled: r.fx.enabled,
        fields: Object.keys(r.fx.fields),
        s: { ...r.fx.s },
        blend: r.fx.blend,
        opacity: r.fx.opacity,
      }));
    }
    return out;
  }

  function render() {
    renderCanvas();
    renderTree();
    renderAttributes();
    renderStatus();
    applyHighlights();
  }

  // Redraws the canvas on the next frame (while scrubbing).
  let pending = 0;
  function renderSoon() {
    if (!pending) {
      pending = requestAnimationFrame(() => {
        pending = 0;
        renderCanvas();
      });
    }
  }

  // ---------- Canvas interaction ----------

  svg.addEventListener('pointerdown', (e) => {
    closeMenu();
    const g = e.target.closest('.xd-obj');
    state.sel = g ? { obj: g.dataset.obj } : null;
    render();
  });

  svg.addEventListener('contextmenu', (e) => {
    const g = e.target.closest('.xd-obj');
    if (!g) {
      return;
    }
    e.preventDefault();
    state.sel = { obj: g.dataset.obj };
    render();
    openMenu(e.clientX, e.clientY, null);
  });

  const compare = $('.xd-compare');
  const setCompare = (on) => {
    comparing = on;
    compare.setAttribute('aria-pressed', String(on));
    renderCanvas();
  };
  compare.addEventListener('pointerdown', (e) => {
    compare.setPointerCapture(e.pointerId);
    setCompare(true);
  });
  compare.addEventListener('pointerup', () => setCompare(false));
  compare.addEventListener('pointercancel', () => setCompare(false));
  compare.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      setCompare(true);
    }
  });
  compare.addEventListener('keyup', () => setCompare(false));

  // ---------- Object Manager interaction ----------

  let drag = null;

  tree.addEventListener('click', (e) => {
    if (drag && drag.moved) {
      return;
    }
    const fold = e.target.closest('[data-fold]');
    if (fold) {
      const fx = locate(Number(fold.dataset.fold)).fx;
      fx.open = !fx.open;
      render();
      return;
    }
    const toggle = e.target.closest('[data-toggle]');
    if (toggle) {
      const fx = locate(Number(toggle.dataset.toggle)).fx;
      fx.enabled = !fx.enabled;
      emit('compositing', { key: 'enabled', summary: summary() });
      render();
      return;
    }
    const add = e.target.closest('[data-add-obj]');
    if (add) {
      const o = getObj(add.dataset.addObj);
      const parent = add.dataset.addParent ? locate(Number(add.dataset.addParent)).fx : null;
      const list = parent ? parent.children : o.fx;
      state.sel = parent ? { obj: o.id, uid: parent.uid } : { obj: o.id, style: true };
      render();
      openMenu(e.clientX, e.clientY, { o, list, index: list.length, group: parent });
      return;
    }
    const objRow = e.target.closest('[data-obj-row]');
    const styleRow = e.target.closest('[data-style-row]');
    const fxRow = e.target.closest('[data-uid]');
    if (objRow) {
      state.sel = { obj: objRow.dataset.objRow };
    } else if (styleRow) {
      state.sel = { obj: styleRow.dataset.styleRow, style: true };
    } else if (fxRow) {
      const hit = locate(Number(fxRow.dataset.uid));
      // Picking another FX opens its settings.
      if (!state.sel || state.sel.uid !== hit.fx.uid) {
        state.tab = 'fx';
      }
      state.sel = { obj: hit.o.id, uid: hit.fx.uid };
    }
    render();
  });

  tree.addEventListener('pointerdown', (e) => {
    const row = e.target.closest('[data-uid]');
    if (!row || e.button !== 0 || e.target.closest('button')) {
      return;
    }
    drag = { uid: Number(row.dataset.uid), x: e.clientX, y: e.clientY, moved: false, drop: null };
  });

  // Where a dragged row would land: { list, index } plus the row to mark.
  function dropAt(e) {
    const row = document.elementFromPoint(e.clientX, e.clientY);
    const el = row && row.closest('.xd-tree .fd-row');
    if (!el || !tree.contains(el)) {
      return null;
    }
    const src = locate(drag.uid);
    const box = el.getBoundingClientRect();
    const f = (e.clientY - box.top) / box.height;
    let target = null;
    if (el.dataset.uid) {
      const hit = locate(Number(el.dataset.uid));
      if (hit.o !== src.o) {
        return null;
      }
      if (hit.fx.type === 'group' && f > 0.3 && f < 0.7) {
        target = { list: hit.fx.children, index: hit.fx.children.length, group: hit.fx, mark: 'into' };
      } else {
        target = { list: hit.list, index: hit.index + (f >= 0.5 ? 1 : 0), group: hit.parent, mark: f >= 0.5 ? 'after' : 'before' };
      }
    } else if (el.dataset.addObj === src.o.id) {
      const parent = el.dataset.addParent ? locate(Number(el.dataset.addParent)).fx : null;
      const list = parent ? parent.children : src.o.fx;
      target = { list, index: list.length, group: parent, mark: 'before' };
    } else if (el.dataset.styleRow === src.o.id) {
      target = { list: src.o.fx, index: 0, group: null, mark: 'after' };
    }
    if (!target) {
      return null;
    }
    // A group can't go inside itself.
    if (target.group && (target.group.uid === drag.uid || (src.fx.type === 'group' && contains(src.fx, target.group.uid)))) {
      return null;
    }
    target.el = el;
    return target;
  }

  window.addEventListener('pointermove', (e) => {
    if (!drag) {
      return;
    }
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) {
      return;
    }
    if (!drag.moved) {
      drag.moved = true;
      root.classList.add('cd-dragging');
      ghost.textContent = locate(drag.uid).fx.name;
      ghost.hidden = false;
    }
    const box = root.getBoundingClientRect();
    ghost.style.left = (e.clientX - box.left + 12) + 'px';
    ghost.style.top = (e.clientY - box.top + 8) + 'px';
    tree.querySelectorAll('.drop-before, .drop-after, .drop-into').forEach((n) => n.classList.remove('drop-before', 'drop-after', 'drop-into'));
    drag.drop = dropAt(e);
    if (drag.drop) {
      drag.drop.el.classList.add('drop-' + drag.drop.mark);
    }
  });

  window.addEventListener('pointerup', () => {
    if (!drag) {
      return;
    }
    const d = drag;
    if (!d.moved) {
      // A plain click: leave the rows alone so the click event reaches them.
      drag = null;
      return;
    }
    root.classList.remove('cd-dragging');
    ghost.hidden = true;
    if (d.moved && d.drop) {
      const src = locate(d.uid);
      let index = d.drop.index;
      if (d.drop.list === src.list && src.index < index) {
        index--;
      }
      const moved = !(d.drop.list === src.list && index === src.index);
      src.list.splice(src.index, 1);
      d.drop.list.splice(index, 0, src.fx);
      state.sel = { obj: src.o.id, uid: src.fx.uid };
      if (moved) {
        flash(d.drop.group ? 'Moved ' + src.fx.name + ' into ' + d.drop.group.name + '.' : 'Moved ' + src.fx.name + '. The stack runs top to bottom.');
        emit('reorder', { obj: src.o.id, summary: summary() });
      }
    }
    // Let the click that follows a drag pass without selecting.
    setTimeout(() => {
      drag = null;
    }, 0);
    render();
  });

  // ---------- Attributes interaction ----------

  function fieldRef(fx, field) {
    if (field.startsWith('s.')) {
      return [fx.s, field.slice(2)];
    }
    if (field.startsWith('f.')) {
      const [, key, end] = field.split('.');
      return [fx.fields[key], end];
    }
    return [fx, field];
  }

  let scrub = null;
  attr.addEventListener('pointerdown', (e) => {
    const n = e.target.closest('.fd-num');
    const fx = selFx();
    if (!n || !fx || e.button !== 0 || e.target.closest('.fd-fieldbtn')) {
      return;
    }
    const [obj, key] = fieldRef(fx, n.dataset.field);
    scrub = { n, obj, key, x: e.clientX, start: obj[key], fx, field: n.dataset.field };
    n.setPointerCapture(e.pointerId);
    e.preventDefault();
  });

  attr.addEventListener('pointermove', (e) => {
    if (!scrub) {
      return;
    }
    const n = scrub.n;
    const step = Number(n.dataset.step);
    const rate = scrub.field === 's.iterations' ? 12 : 2;
    const v = clamp(scrub.start + Math.round((e.clientX - scrub.x) / rate) * step, Number(n.dataset.min), Number(n.dataset.max));
    if (v === scrub.obj[scrub.key]) {
      return;
    }
    scrub.obj[scrub.key] = v;
    scrub.changed = true;
    n.querySelector('.fd-num-value').textContent = fixed(v, Number(n.dataset.dec)) + n.dataset.unit;
    renderSoon();
  });

  function endScrub() {
    const s = scrub;
    scrub = null;
    if (!s || !s.changed) {
      return;
    }
    if (s.field === 'opacity') {
      emit('compositing', { key: 'opacity', summary: summary() });
    } else if (s.field === 's.iterations') {
      emit('repeat', { key: 'iterations', summary: summary() });
    } else {
      emit('param', { type: s.fx.type, field: s.field, summary: summary() });
    }
    render();
  }
  attr.addEventListener('pointerup', endScrub);
  attr.addEventListener('pointercancel', endScrub);

  attr.addEventListener('change', (e) => {
    const fx = selFx();
    if (!fx) {
      return;
    }
    const t = e.target;
    if (t.dataset.check === 'enabled') {
      fx.enabled = t.checked;
      emit('compositing', { key: 'enabled', summary: summary() });
    } else if (t.dataset.check) {
      const [obj, key] = fieldRef(fx, t.dataset.check);
      obj[key] = t.checked;
      emit('repeat', { key, summary: summary() });
    } else if (t.dataset.select) {
      const key = t.dataset.select;
      if (key === 'blend') {
        fx.blend = t.value;
        emit('compositing', { key: 'blend', summary: summary() });
      } else if (key === 'source') {
        fx.s.source = t.value ? Number(t.value) : null;
        emit('reference', { summary: summary() });
      } else if (key === 'input' || key === 'composition') {
        fx.s[key] = t.value;
        emit('group-setting', { key, value: t.value, summary: summary() });
      } else if (key === 'mode' || key === 'keep' || key === 'order') {
        fx.s[key] = t.value;
        emit('repeat', { key, summary: summary() });
      } else {
        fx.s[key] = t.value;
        emit('param', { type: fx.type, field: key, summary: summary() });
      }
    }
    render();
  });

  attr.addEventListener('click', (e) => {
    const fx = selFx();
    const tab = e.target.closest('[data-tab]');
    if (tab) {
      state.tab = tab.dataset.tab;
      render();
      return;
    }
    const fb = e.target.closest('[data-fieldbtn]');
    if (fb && fx) {
      const key = fb.dataset.fieldbtn;
      if (fx.fields[key]) {
        delete fx.fields[key];
        flash('Removed the Index Field.');
      } else {
        const def = PARAMS[fx.type].find((p) => p[0] === key);
        // Multiply from 0 % to 100 %: the first pass gets none of the setting, the last all of it.
        fx.fields[key] = { low: 0, high: 100 };
        flash('Added an Index Field to ' + def[1] + '. It counts Repeat Iterations.');
      }
      emit('field', { type: fx.type, key, summary: summary() });
      render();
    }
  });

  // ---------- Menu and toolbar ----------

  $('.xd-menu-btn').addEventListener('click', (e) => {
    if (state.menu) {
      closeMenu();
      return;
    }
    const b = e.currentTarget.getBoundingClientRect();
    openMenu(b.left, b.bottom + 4, null);
  });

  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-menu]');
    if (!b) {
      return;
    }
    const at = state.menu && state.menu.at;
    closeMenu();
    addFx(b.dataset.menu, at);
    render();
  });

  // Hovering a menu entry previews it, as in Vecto: here it just names where it goes.
  menu.addEventListener('pointerover', (e) => {
    const b = e.target.closest('[data-menu]');
    if (!b || !state.sel) {
      return;
    }
    const p = (state.menu && state.menu.at) || insertionPoint();
    const sel = selFx();
    const where = b.dataset.menu === 'group' && !(state.menu && state.menu.at) && sel && sel.type !== 'group'
      ? 'Wraps ' + sel.name + ' in a new group.'
      : p.group ? 'Goes inside ' + p.group.name + '.' : 'Goes at position ' + (p.index + 1) + ' of ' + p.o.name + '\'s stack.';
    status.textContent = TYPES[b.dataset.menu].name + ': ' + where;
  });

  document.addEventListener('pointerdown', (e) => {
    if (state.menu && !menu.contains(e.target) && !e.target.closest('.xd-menu-btn') && !e.target.closest('[data-add-obj]')) {
      closeMenu();
    }
  });

  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.menu) {
      closeMenu();
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && selFx() && e.target.tagName !== 'SELECT') {
      const hit = locate(state.sel.uid);
      hit.list.splice(hit.index, 1);
      for (const r of flatten(hit.o.fx)) {
        if (r.fx.type === 'ref' && r.fx.s.source === hit.fx.uid) {
          r.fx.s.source = null;
        }
      }
      state.sel = { obj: hit.o.id, style: true };
      flash('Deleted ' + hit.fx.name + '.');
      emit('delete', { summary: summary() });
      e.preventDefault();
      render();
    }
  });

  $('.fd-reset').addEventListener('click', () => {
    state = fresh();
    state.sel = { obj: focus };
    message = '';
    closeMenu();
    render();
  });

  // ---------- Lesson highlights ----------

  let highlights = [];
  function applyHighlights() {
    root.querySelectorAll('.hl').forEach((n) => n.classList.remove('hl'));
    for (const s of highlights) {
      root.querySelectorAll(s).forEach((n) => n.classList.add('hl'));
    }
  }
  function setHighlight(selectors) {
    highlights = selectors || [];
    applyHighlights();
  }

  // The canvas text uses the page font; draw again once it has loaded.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => renderCanvas());
  }

  render();
  // Shows only this object, on the canvas and in the Object Manager.
  function setFocus(id) {
    if (id === focus) {
      return;
    }
    focus = id;
    closeMenu();
    if (!state.sel || state.sel.obj !== id) {
      state.sel = { obj: id };
    }
    render();
  }

  return { render, setHighlight, setFocus, summary };
};

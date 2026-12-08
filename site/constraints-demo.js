// Constraints demo: a small Vecto-like editor for the Constraints tutorial.
//
// createConstraintsDemo(root, { onEvent }) shows a canvas with an animated
// Star, a Null, an Arrow, a Box, a Follower, a two-Bone arm and a Hand. As in
// Vecto, constraint tags are added from a Constraints menu (or a right-click),
// sit as rows under their object in the Object Manager and run top to bottom,
// each starting from the pose the tag above produced. A tag blends its result
// over the incoming pose by Strength, on the channels that are checked.
//
// Kinds: Transform, Parent, Aim, Limit, Spring, Delay and IK Chain. Assigning a
// target keeps the object where it is by storing an offset; Set Offset and
// Reset Offset change it, and dragging an object whose position a tag fully
// controls edits that tag's offset. Bake Transforms evaluates the range frame
// by frame, stores the result as keys and turns the tags off.
//
// Poses are { x, y, rot, sx, sy } in canvas units, degrees and percent.
// Spring and Delay run live against the wall clock; Bake runs them again
// frame by frame from the start frame, as Vecto does.

window.createConstraintsDemo = function createConstraintsDemo(root, options = {}) {
  const emit = options.onEvent || (() => {});

  const FPS = 30;
  const END = 90;
  const STAR_KEYS = [0, 23, 45, 68, 90];
  const L1 = 64;
  const L2 = 56;

  const CHANNELS = [['px', 'Position X'], ['py', 'Position Y'], ['r', 'Rotation'], ['sx', 'Scale X'], ['sy', 'Scale Y']];
  const ALL = { px: true, py: true, r: true, sx: true, sy: true };
  const OFFSET_ROWS = {
    x: ['ox', 'Offset X', 0, -2000, 2000, ''],
    y: ['oy', 'Offset Y', 0, -2000, 2000, ''],
    r: ['orot', 'Offset Rotation', 0, -720, 720, '°'],
    sx: ['osx', 'Offset Scale X', 0, 1, 1000, '%'],
    sy: ['osy', 'Offset Scale Y', 0, 1, 1000, '%'],
  };
  // What each kind shows, as in Vecto's Constraint tab.
  const KINDS = {
    transform: { name: 'Transform', channels: ALL, show: ['px', 'py', 'r', 'sx', 'sy'], offsets: ['x', 'y', 'r', 'sx', 'sy'], targets: true },
    parent: { name: 'Parent', channels: ALL, show: ['px', 'py', 'r', 'sx', 'sy'], offsets: ['x', 'y', 'r', 'sx', 'sy'], targets: true },
    aim: { name: 'Aim', channels: { r: true }, show: [], offsets: ['r'], targets: true },
    limit: { name: 'Limit', channels: { px: true, py: true }, show: ['px', 'py'], offsets: [], targets: false },
    spring: { name: 'Spring', channels: { px: true, py: true, r: true }, show: ['px', 'py', 'r'], offsets: [], targets: true },
    delay: { name: 'Delay', channels: { px: true, py: true, r: true }, show: ['px', 'py', 'r'], offsets: [], targets: true },
    ik: { name: 'IK Chain', channels: {}, show: [], offsets: [], targets: false },
  };
  const MENU = [['transform', 'parent'], ['aim', 'limit'], ['spring', 'delay'], ['ik']];
  const AXES = { '+X': 0, '-X': 180, '+Y': -90, '-Y': 90 };
  const ORDER = ['star', 'null', 'arrow', 'box', 'follower', 'upperarm', 'forearm', 'hand'];

  const fresh = () => ({
    objs: {
      star: { id: 'star', name: 'Star', x: 300, y: 120, rot: 0, tags: [] },
      null: { id: 'null', name: 'Null', x: 480, y: 70, rot: 0, tags: [] },
      arrow: { id: 'arrow', name: 'Arrow', x: 100, y: 84, rot: 10, tags: [] },
      box: { id: 'box', name: 'Box', x: 190, y: 245, rot: 0, tags: [] },
      follower: { id: 'follower', name: 'Follower', x: 380, y: 270, rot: 0, tags: [] },
      upperarm: { id: 'upperarm', name: 'Upper Arm', bone: true, x: 548, y: 335, rot: -105, tags: [] },
      forearm: { id: 'forearm', name: 'Forearm', bone: true, child: true, rot: 55, tags: [] },
      hand: { id: 'hand', name: 'Hand', x: 598, y: 232, rot: 0, tags: [] },
    },
    sel: null, // { id } or { id, uid } for a tag
    frame: 0,
    playing: false,
    pick: null, // { uid, index } or { uid, slot: 'end' }
    menu: null,
    bake: null,
    nextUid: 1,
  });

  let state = fresh();
  let sims = new Map();
  let hist = new Map();
  let last = { poses: {}, problems: {}, info: {} };

  root.classList.add('fd', 'cd');
  root.tabIndex = 0;
  root.setAttribute('role', 'application');
  root.setAttribute('aria-label', 'Constraints demo');
  root.innerHTML = `
    <div class="fd-main">
      <div class="fd-toolbar">
        <button type="button" class="cd-menu-btn" aria-haspopup="menu">${icon('tag')}Constraints<span aria-hidden="true">▾</span></button>
        <span class="fd-toolbar-label cd-hint-pick" hidden>Picking a target. Esc cancels.</span>
        <span class="fd-spacer"></span>
        <button type="button" class="fd-reset">Start over</button>
      </div>
      <div class="cd-canvas-wrap">
        <svg class="fd-svg cd-svg" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid meet"></svg>
        <div class="cd-dialog" hidden></div>
      </div>
      <div class="cd-timeline">
        <button type="button" class="cd-play" aria-label="Play">${icon('play')}</button>
        <span class="cd-frame"></span>
        <div class="cd-ruler" aria-label="Timeline"><div class="cd-keys"></div><div class="cd-head"></div></div>
      </div>
      <div class="fd-status"></div>
    </div>
    <div class="fd-side">
      <div class="fd-title">Object Manager</div>
      <div class="fd-tree cd-tree"></div>
      <div class="fd-title">Attributes</div>
      <div class="fd-attr"></div>
    </div>
    <div class="ad-menu cd-menu" role="menu" hidden></div>
    <div class="cd-ghost" hidden></div>`;

  const $ = (s) => root.querySelector(s);
  const svg = $('.cd-svg');
  const tree = $('.cd-tree');
  const attr = $('.fd-attr');
  const status = $('.fd-status');
  const menu = $('.cd-menu');
  const dialog = $('.cd-dialog');
  const ghost = $('.cd-ghost');
  const ruler = $('.cd-ruler');
  let message = '';
  let messageTimer = 0;

  function icon(name) {
    const paths = {
      tag: '<path d="M3 3h7l7 7-7 7-7-7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="7" cy="7" r="1.5" fill="currentColor"/>',
      play: '<path d="M6 3.5v13l11-6.5z" fill="currentColor"/>',
      pause: '<rect x="5" y="4" width="3.5" height="12" rx="1" fill="currentColor"/><rect x="11.5" y="4" width="3.5" height="12" rx="1" fill="currentColor"/>',
      pick: '<path d="M12.5 3.5l4 4-8.5 8.5H4v-4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M10.5 5.5l4 4" stroke="currentColor" stroke-width="1.6"/>',
      pin: '<path d="M7 3h6l-1 5 3 3H5l3-3zM10 11v6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
      trash: '<path d="M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
      star: '<path d="M10 2.5l2.2 4.8 5.2.5-3.9 3.5 1.1 5.1L10 13.8l-4.6 2.6 1.1-5.1-3.9-3.5 5.2-.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
      null: '<circle cx="10" cy="10" r="5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 2v16M2 10h16" stroke="currentColor" stroke-width="1.5"/>',
      arrow: '<path d="M3 8.5h9V5l5 5-5 5v-3.5H3z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
      box: '<rect x="4" y="4" width="12" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/>',
      follower: '<circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/>',
      bone: '<path d="M3 17l3-7 8-7-7 8z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
      key: '<path d="M10 3.5l6.5 6.5-6.5 6.5L3.5 10z" fill="currentColor"/>',
    };
    return '<svg class="fd-icon" viewBox="0 0 20 20" aria-hidden="true">' + paths[name] + '</svg>';
  }

  const objIcon = (o) => icon(o.bone ? 'bone' : o.id === 'hand' ? 'null' : o.id);
  const wrap = (a) => ((a % 360) + 540) % 360 - 180;
  const deg = (r) => r * 180 / Math.PI;
  const rad = (d) => d * Math.PI / 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function findTag(uid) {
    for (const o of Object.values(state.objs)) {
      const tag = o.tags.find((t) => t.uid === uid);
      if (tag) {
        return { o, tag };
      }
    }
    return null;
  }
  const selObj = () => (state.sel ? state.objs[state.sel.id] : null);
  const selTag = () => (state.sel && state.sel.uid ? (findTag(state.sel.uid) || {}).tag || null : null);

  // ---------- Evaluation ----------

  function starAnim(f) {
    const a = 2 * Math.PI * f / END;
    return { x: 70 * Math.sin(a), y: 30 * Math.sin(2 * a), rot: 360 * f / END };
  }

  function bakedAt(b, f) {
    const t = clamp(f, b.start, b.end) - b.start;
    const i = Math.floor(t);
    const a = b.poses[i];
    const c = b.poses[Math.min(i + 1, b.poses.length - 1)];
    const k = t - i;
    const out = {};
    for (const key of Object.keys(a)) {
      out[key] = a[key] + (c[key] - a[key]) * k;
    }
    return out;
  }

  function basePose(o, f) {
    if (o.baked) {
      return bakedAt(o.baked, f);
    }
    const p = { x: o.x, y: o.y, rot: o.rot, sx: 100, sy: 100 };
    if (o.id === 'star') {
      const a = starAnim(f);
      p.x += a.x;
      p.y += a.y;
      p.rot += a.rot;
    }
    return p;
  }

  // The pose a target asks for, before Strength and channels.
  function candidate(kind, t, tp, inc, tag) {
    if (kind === 'aim') {
      const a = deg(Math.atan2(tp.y - inc.y, tp.x - inc.x));
      return { ...inc, rot: a + AXES[tag.s.axis] + t.orot };
    }
    if (kind === 'parent') {
      const lx = t.ox * tp.sx / 100;
      const ly = t.oy * tp.sy / 100;
      const c = Math.cos(rad(tp.rot));
      const s = Math.sin(rad(tp.rot));
      return { x: tp.x + lx * c - ly * s, y: tp.y + lx * s + ly * c, rot: tp.rot + t.orot, sx: tp.sx * t.osx / 100, sy: tp.sy * t.osy / 100 };
    }
    // Transform, Spring and Delay.
    return { x: tp.x + t.ox, y: tp.y + t.oy, rot: tp.rot + t.orot, sx: tp.sx * t.osx / 100, sy: tp.sy * t.osy / 100 };
  }

  function springStep(tag, goal, ctx) {
    let s = ctx.sims.get(tag.uid);
    if (!s) {
      s = { x: goal.x, y: goal.y, rot: goal.rot, vx: 0, vy: 0, vr: 0 };
      ctx.sims.set(tag.uid, s);
    }
    const w = 2 * Math.PI * tag.s.freq;
    const z = tag.s.damping / 100;
    const steps = Math.max(1, Math.ceil(ctx.dt * 240));
    const h = ctx.dt / steps;
    for (let i = 0; i < steps; i++) {
      s.vx += (-w * w * (s.x - goal.x) - 2 * z * w * s.vx) * h;
      s.vy += (-w * w * (s.y - goal.y) - 2 * z * w * s.vy) * h;
      s.vr += (-w * w * wrap(s.rot - goal.rot) - 2 * z * w * s.vr) * h;
      s.x += s.vx * h;
      s.y += s.vy * h;
      s.rot += s.vr * h;
    }
    return { ...goal, x: s.x, y: s.y, rot: s.rot };
  }

  function delayStep(tag, goal, ctx) {
    let h = ctx.hist.get(tag.uid);
    if (!h) {
      h = [];
      ctx.hist.set(tag.uid, h);
    }
    h.push({ t: ctx.t, p: goal });
    while (h.length > 2 && h[1].t < ctx.t - 10.5) {
      h.shift();
    }
    const want = ctx.t - tag.s.delay;
    if (want <= h[0].t) {
      return h[0].p;
    }
    for (let i = h.length - 1; i > 0; i--) {
      if (h[i - 1].t <= want) {
        const a = h[i - 1];
        const b = h[i];
        const k = b.t > a.t ? (want - a.t) / (b.t - a.t) : 1;
        return { ...goal, x: a.p.x + (b.p.x - a.p.x) * k, y: a.p.y + (b.p.y - a.p.y) * k, rot: a.p.rot + wrap(b.p.rot - a.p.rot) * k };
      }
    }
    return goal;
  }

  function applyTag(o, tag, inc, ctx, get, result) {
    let R;
    if (tag.kind === 'limit') {
      const c = tag.s.center;
      R = { ...inc, x: clamp(inc.x, c.x + tag.s.minX, c.x + tag.s.maxX), y: clamp(inc.y, c.y + tag.s.minY, c.y + tag.s.maxY) };
    } else {
      const list = [];
      let sum = 0;
      for (const t of tag.targets) {
        if (!t.id) {
          continue;
        }
        const tp = get(t.id);
        if (!tp) {
          result.problems[tag.uid] = 'A target depends on this object. Pick another target.';
          continue;
        }
        if (t.weight > 0) {
          list.push(candidate(tag.kind, t, tp, inc, tag));
          sum += t.weight;
          list[list.length - 1].w = t.weight;
        }
      }
      if (!list.length) {
        return inc;
      }
      const ref = list[0].rot;
      R = { x: 0, y: 0, rot: 0, sx: 0, sy: 0 };
      for (const c of list) {
        const w = c.w / sum;
        R.x += c.x * w;
        R.y += c.y * w;
        R.rot += (ref + wrap(c.rot - ref)) * w;
        R.sx += c.sx * w;
        R.sy += c.sy * w;
      }
      if (tag.kind === 'spring') {
        R = springStep(tag, R, ctx);
      } else if (tag.kind === 'delay') {
        R = delayStep(tag, R, ctx);
      }
    }
    const k = tag.strength / 100;
    const ch = tag.kind === 'aim' ? { r: true } : tag.channels;
    const out = { ...inc };
    if (ch.px) out.x = inc.x + (R.x - inc.x) * k;
    if (ch.py) out.y = inc.y + (R.y - inc.y) * k;
    if (ch.r) out.rot = inc.rot + wrap(R.rot - inc.rot) * k;
    if (ch.sx) out.sx = inc.sx + (R.sx - inc.sx) * k;
    if (ch.sy) out.sy = inc.sy + (R.sy - inc.sy) * k;
    return out;
  }

  // Two-Bone IK: returns the Upper Arm's world angle, the Forearm's local
  // angle and the stretch factor.
  function solveIK(root, target, tag) {
    const dx = target.x - root.x;
    const dy = target.y - root.y;
    const d = Math.hypot(dx, dy);
    let s = 1;
    if (tag.s.stretch && d > L1 + L2) {
      s = Math.min(d / (L1 + L2), tag.s.maxStretch / 100);
    }
    const a = L1 * s;
    const b = L2 * s;
    const reach = a + b;
    const dd = clamp(d, Math.abs(a - b) + 0.01, reach - 0.0001);
    const alpha = Math.acos(clamp((a * a + dd * dd - b * b) / (2 * a * dd), -1, 1));
    const beta = Math.acos(clamp((a * a + b * b - dd * dd) / (2 * a * b), -1, 1));
    const sign = tag.s.flip ? -1 : 1;
    const base = deg(Math.atan2(dy, dx));
    return {
      r1: base - sign * deg(alpha),
      r2: sign * (180 - deg(beta)),
      s,
      info: d > reach + 0.5 ? 'Out of reach by ' + Math.round(d - reach) + ' px' : 'Target reached',
    };
  }

  function evalArm(f, get, result) {
    const ua = state.objs.upperarm;
    const fa = state.objs.forearm;
    let r1 = ua.rot;
    let r2 = fa.rot;
    let s = 1;
    if (ua.baked) {
      ({ r1, r2, s } = bakedAt(ua.baked, f));
    } else {
      const ik = ua.tags.find((t) => t.kind === 'ik' && t.enabled);
      if (ik && ik.s.end) {
        const tp = get(ik.s.end);
        if (tp) {
          const sol = solveIK(ua, tp, ik);
          const k = ik.strength / 100;
          r1 += wrap(sol.r1 - r1) * k;
          r2 += wrap(sol.r2 - r2) * k;
          s += (sol.s - 1) * k;
          result.info[ik.uid] = sol.info;
        }
      } else if (ik) {
        result.info[ik.uid] = 'Pick an End Target.';
      }
    }
    const up = { x: ua.x, y: ua.y, rot: r1, sx: 100, sy: 100, len: L1 * s, r1, r2, s };
    const ex = up.x + Math.cos(rad(r1)) * up.len;
    const ey = up.y + Math.sin(rad(r1)) * up.len;
    const fr = { x: ex, y: ey, rot: r1 + r2, sx: 100, sy: 100, len: L2 * s };
    fr.tipX = ex + Math.cos(rad(fr.rot)) * fr.len;
    fr.tipY = ey + Math.sin(rad(fr.rot)) * fr.len;
    result.poses.upperarm = up;
    result.poses.forearm = fr;
  }

  function evaluate(f, ctx) {
    const result = { poses: {}, problems: {}, info: {} };
    const visiting = new Set();
    const get = (id) => {
      if (result.poses[id]) {
        return result.poses[id];
      }
      if (visiting.has(id)) {
        return null;
      }
      visiting.add(id);
      const o = state.objs[id];
      let p = basePose(o, f);
      if (!o.baked) {
        for (const tag of o.tags) {
          if (tag.enabled) {
            p = applyTag(o, tag, p, ctx, get, result);
          }
        }
      }
      visiting.delete(id);
      result.poses[id] = p;
      return p;
    };
    for (const id of ORDER) {
      if (!state.objs[id].bone) {
        get(id);
      }
    }
    evalArm(f, get, result);
    return result;
  }

  // ---------- Editing ----------

  function addTag(kind) {
    const o = selObj();
    closeMenu();
    if (!o) {
      flash('Select an object first.');
      return;
    }
    if (kind === 'ik') {
      if (!o.bone) {
        flash('IK Chain belongs on a Bone. Select the Upper Arm.');
        return;
      }
      if (o.child) {
        flash('IK Chain goes on the root Bone of the chain. Select the Upper Arm.');
        return;
      }
      if (o.tags.some((t) => t.kind === 'ik')) {
        flash('The Upper Arm already has an IK Chain.');
        return;
      }
    } else if (o.bone) {
      flash('In this demo, Bones take only IK Chain.');
      return;
    }
    const K = KINDS[kind];
    const cur = last.poses[o.id] || basePose(o, state.frame);
    const tag = {
      uid: 't' + state.nextUid++,
      kind,
      name: K.name,
      enabled: true,
      strength: 100,
      channels: { ...K.channels },
      targets: K.targets ? [newTarget()] : [],
      s: {
        axis: '+X',
        freq: 2,
        damping: 30,
        delay: 0.2,
        minX: -100, maxX: 100, minY: -100, maxY: 100,
        center: { x: cur.x, y: cur.y },
        end: null,
        flip: false,
        stretch: false,
        maxStretch: 150,
      },
    };
    o.tags.push(tag);
    state.sel = { id: o.id, uid: tag.uid };
    state.pick = null;
    if (K.targets || kind === 'ik') {
      flash('Added ' + K.name + '. Pick the target with the sampler or drop an object on it.');
    } else {
      flash('Added ' + K.name + '. It keeps ' + o.name + ' inside the dashed area.');
    }
    emit('add', { kind, obj: o.id });
    render();
  }

  const newTarget = () => ({ id: null, weight: 100, ox: 0, oy: 0, orot: 0, osx: 100, osy: 100 });

  // Store the offset that keeps the object where it is now.
  function keepOffset(o, tag, t) {
    const cur = last.poses[o.id];
    const tp = last.poses[t.id];
    if (!cur || !tp) {
      return;
    }
    if (tag.kind === 'aim') {
      t.orot = wrap(cur.rot - deg(Math.atan2(tp.y - cur.y, tp.x - cur.x)) - AXES[tag.s.axis]);
      return;
    }
    t.orot = wrap(cur.rot - tp.rot);
    t.osx = cur.sx / tp.sx * 100;
    t.osy = cur.sy / tp.sy * 100;
    if (tag.kind === 'parent') {
      const dx = cur.x - tp.x;
      const dy = cur.y - tp.y;
      const c = Math.cos(rad(-tp.rot));
      const s = Math.sin(rad(-tp.rot));
      t.ox = (dx * c - dy * s) / (tp.sx / 100);
      t.oy = (dx * s + dy * c) / (tp.sy / 100);
    } else {
      t.ox = cur.x - tp.x;
      t.oy = cur.y - tp.y;
    }
  }

  function assignTarget(id) {
    const pick = state.pick;
    state.pick = null;
    const found = pick && findTag(pick.uid);
    if (!found) {
      return;
    }
    const { o, tag } = found;
    const target = state.objs[id];
    if (id === o.id) {
      flash('A constraint can\'t target its own object.');
    } else if (target.bone) {
      flash('In this demo, Bones can\'t be targets. Pick another object.');
    } else if (pick.slot === 'end') {
      tag.s.end = id;
      flash('End Target: ' + target.name + '. Drag it to move the arm.');
      emit('target', { kind: tag.kind, obj: o.id, target: id });
    } else {
      const t = tag.targets[pick.index];
      if (t) {
        t.id = id;
        keepOffset(o, tag, t);
        sims.delete(tag.uid);
        hist.delete(tag.uid);
        flash('Target ' + (pick.index + 1) + ': ' + target.name + '. ' + (tag.kind === 'aim'
          ? o.name + ' now turns to face it.'
          : o.name + ' stays where it is; the offset keeps the distance.'));
        emit('target', { kind: tag.kind, obj: o.id, target: id });
      }
    }
    state.sel = { id: o.id, uid: tag.uid };
    render();
  }

  // The tag whose offset a drag on the canvas edits: the last enabled tag that
  // writes the position, when it is fully in control.
  function offsetTag(o) {
    let found = null;
    for (const tag of o.tags) {
      if (tag.enabled && tag.kind !== 'limit' && tag.kind !== 'aim' && (tag.channels.px || tag.channels.py)) {
        found = tag;
      }
    }
    if (found && found.strength >= 100 && found.channels.px && found.channels.py && found.targets.some((t) => t.id)) {
      return found;
    }
    return null;
  }

  function nudgeOffset(tag, dx, dy) {
    for (const t of tag.targets) {
      if (!t.id) {
        continue;
      }
      if (tag.kind === 'parent') {
        const tp = last.poses[t.id];
        const c = Math.cos(rad(-tp.rot));
        const s = Math.sin(rad(-tp.rot));
        t.ox += (dx * c - dy * s) / (tp.sx / 100);
        t.oy += (dx * s + dy * c) / (tp.sy / 100);
      } else {
        t.ox += dx;
        t.oy += dy;
      }
    }
  }

  // Objects whose tags point at `id`, as tag kinds.
  function drivenKinds(id) {
    const kinds = [];
    for (const o of Object.values(state.objs)) {
      for (const tag of o.tags) {
        if (tag.enabled && !o.baked && (tag.targets.some((t) => t.id === id && t.weight > 0) || tag.s.end === id)) {
          kinds.push(tag.kind);
        }
      }
    }
    return kinds;
  }

  function bake() {
    const o = selObj();
    const b = state.bake;
    if (!o || !b) {
      return;
    }
    const start = clamp(Math.round(b.start), 0, END);
    const end = clamp(Math.round(b.end), start + 1, END);
    const ctx = { sims: new Map(), hist: new Map(), dt: 1 / FPS, t: 0 };
    const poses = [];
    const isArm = o.bone;
    for (let f = start; f <= end; f++) {
      ctx.t = f / FPS;
      const r = evaluate(f, ctx);
      if (isArm) {
        const p = r.poses.upperarm;
        poses.push({ r1: p.r1, r2: p.r2, s: p.s });
      } else {
        poses.push({ ...r.poses[o.id] });
      }
    }
    // Keep rotations continuous so the keys don't spin the long way round.
    for (let i = 1; i < poses.length; i++) {
      for (const key of ['rot', 'r1', 'r2']) {
        if (key in poses[i]) {
          poses[i][key] = poses[i - 1][key] + wrap(poses[i][key] - poses[i - 1][key]);
        }
      }
    }
    const target = isArm ? state.objs.upperarm : o;
    target.baked = { start, end, poses };
    target.tags.forEach((t) => { t.enabled = false; });
    state.bake = null;
    flash('Baked ' + poses.length + ' Linear keys for ' + target.name + ' and turned its constraints off.');
    emit('bake', { obj: target.id, frames: poses.length });
    render();
  }

  // ---------- Rendering: canvas ----------

  function shape(id, p, sel) {
    const o = state.objs[id];
    const tf = `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${p.rot.toFixed(2)}) scale(${(p.sx / 100).toFixed(3)} ${(p.sy / 100).toFixed(3)})`;
    const ring = sel ? ' cd-sel' : '';
    let body = '';
    if (id === 'star') {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 10 : 24;
        const a = -Math.PI / 2 + i * Math.PI / 5;
        pts.push((Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r).toFixed(1));
      }
      body = `<polygon points="${pts.join(' ')}" class="cd-shape${ring}" fill="#FFD23F"/>`;
    } else if (id === 'null' || id === 'hand') {
      const c = id === 'hand' ? '#e0457b' : '#3d6fe0';
      body = `<circle r="16" fill="transparent"/><circle r="9" fill="none" stroke="${c}" stroke-width="2.5" class="${ring}"/>` +
        `<path d="M-15 0H15M0 -15V15" stroke="${c}" stroke-width="2.5"/>`;
    } else if (id === 'arrow') {
      body = `<path d="M-30 -7H6V-16L30 0L6 16V7H-30Z" class="cd-shape${ring}" fill="#CDBDFF"/>`;
    } else if (id === 'box') {
      body = `<rect x="-26" y="-26" width="52" height="52" rx="6" class="cd-shape${ring}" fill="#B4DCFF"/>`;
    } else if (id === 'follower') {
      body = `<circle r="19" class="cd-shape${ring}" fill="#FFB8D9"/><circle cx="6" cy="-4" r="3" fill="#17131F"/><circle cx="-6" cy="-4" r="3" fill="#17131F"/>`;
    }
    return `<g data-obj="${id}" class="cd-obj" transform="${tf}">${body}</g>` +
      `<text class="cd-label" x="${p.x.toFixed(1)}" y="${(p.y + (id === 'null' || id === 'hand' ? 30 : 42)).toFixed(1)}">${esc(o.name)}</text>`;
  }

  function boneShape(id, p, sel) {
    const len = p.len;
    const w = 9;
    const tf = `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${p.rot.toFixed(2)})`;
    return `<g data-obj="${id}" class="cd-obj" transform="${tf}">` +
      `<path d="M0 0L${(len * 0.18).toFixed(1)} ${-w}L${len.toFixed(1)} 0L${(len * 0.18).toFixed(1)} ${w}Z" class="cd-shape cd-bone${sel ? ' cd-sel' : ''}" fill="#E6E1EC"/>` +
      `<circle r="5" class="cd-shape" fill="#fff"/></g>`;
  }

  function renderCanvas() {
    const P = last.poses;
    const so = selObj();
    const focusId = so ? (so.child ? 'upperarm' : so.id) : null;
    let out = '<rect class="fd-board" x="4" y="4" width="632" height="352" rx="10"/>';
    // Star motion path, so readers see where it will go.
    const star = state.objs.star;
    if (!star.baked) {
      let d = '';
      for (let f = 0; f <= END; f += 2) {
        const a = starAnim(f);
        d += (f ? 'L' : 'M') + (star.x + a.x).toFixed(1) + ' ' + (star.y + a.y).toFixed(1);
      }
      out += `<path d="${d}" class="cd-path"/>`;
    }
    // Limit areas and target lines for the selected object.
    if (focusId) {
      const o = state.objs[focusId];
      const from = focusId === 'upperarm' ? { x: P.forearm.tipX, y: P.forearm.tipY } : P[focusId];
      for (const tag of o.tags) {
        if (!tag.enabled || o.baked) {
          continue;
        }
        const bad = Boolean(last.problems[tag.uid]);
        if (tag.kind === 'limit') {
          const c = tag.s.center;
          out += `<rect class="cd-limit" x="${c.x + tag.s.minX}" y="${c.y + tag.s.minY}" width="${tag.s.maxX - tag.s.minX}" height="${tag.s.maxY - tag.s.minY}"/>`;
        }
        const ids = tag.kind === 'ik' ? [tag.s.end] : tag.targets.filter((t) => t.weight > 0).map((t) => t.id);
        for (const id of ids) {
          if (id && P[id]) {
            out += `<line class="cd-link${bad ? ' bad' : ''}" x1="${from.x.toFixed(1)}" y1="${from.y.toFixed(1)}" x2="${P[id].x.toFixed(1)}" y2="${P[id].y.toFixed(1)}"/>`;
          }
        }
      }
    }
    out += boneShape('upperarm', P.upperarm, focusId === 'upperarm' && !so.child);
    out += boneShape('forearm', P.forearm, so && so.id === 'forearm');
    out += `<text class="cd-label" x="${state.objs.upperarm.x}" y="352">Arm</text>`;
    for (const id of ['box', 'follower', 'arrow', 'null', 'hand', 'star']) {
      out += shape(id, P[id], focusId === id);
    }
    svg.innerHTML = out;
    svg.classList.toggle('picking', Boolean(state.pick));
  }

  // ---------- Rendering: Object Manager ----------

  function renderTree() {
    let html = '';
    for (const id of ORDER) {
      const o = state.objs[id];
      const pad = o.child ? 26 : 8;
      const selected = state.sel && state.sel.id === id && !state.sel.uid;
      html += `<div class="fd-row cd-objrow${selected ? ' selected' : ''}" data-sel="${id}" style="padding-left:${pad}px">${objIcon(o)}<span>${esc(o.name)}</span>` +
        (o.baked || id === 'star' ? `<em class="cd-animtag" title="Has keys">${icon('key')}</em>` : '') + '</div>';
      for (const tag of o.tags) {
        const tsel = state.sel && state.sel.uid === tag.uid;
        html += `<div class="fd-row cd-tagrow${tsel ? ' selected' : ''}${tag.enabled ? '' : ' off'}" data-tag="${tag.uid}" data-owner="${id}" style="padding-left:${pad + 18}px">` +
          `${icon('tag')}<span>${esc(tag.name)}</span>${last.problems[tag.uid] ? '<b class="cd-warn" title="Problem">⚠</b>' : ''}` +
          `<label class="cd-switch" title="Enabled"><input type="checkbox" data-enable="${tag.uid}"${tag.enabled ? ' checked' : ''}><i></i></label></div>`;
      }
    }
    const scroll = tree.scrollTop;
    tree.innerHTML = html;
    tree.scrollTop = scroll;
    // Keep the selected row in view without scrolling the page.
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

  // ---------- Rendering: Attributes ----------

  // toFixed without a "-0".
  const fixed = (v, dec) => (Math.abs(v) < 0.5 * 10 ** -dec ? 0 : v).toFixed(dec);

  function num(field, label, value, min, max, unit, opts = {}) {
    const dec = opts.decimals ?? 0;
    return `<div class="fd-num nofield${opts.cls ? ' ' + opts.cls : ''}" data-field="${field}"${opts.index !== undefined ? ` data-index="${opts.index}"` : ''} ` +
      `data-min="${min}" data-max="${max}" data-step="${opts.step ?? 1}" data-dec="${dec}" data-unit="${unit}" title="Drag sideways to change">` +
      `<span class="fd-num-label">${label}</span><span class="fd-num-value">${fixed(value, dec)}${unit}</span></div>`;
  }

  function targetField(label, id, attrs, picking) {
    const name = id ? esc(state.objs[id].name) : 'None';
    return `<div class="cd-target-row"><span class="cd-target-label">${label}</span>` +
      `<div class="cd-target-field${id ? '' : ' empty'}${picking ? ' picking' : ''}" ${attrs}>${name}</div>` +
      `<button type="button" class="cd-icon-btn${picking ? ' on' : ''}" data-action="pick" ${attrs} title="Pick the target on the canvas or in the Object Manager">${icon('pick')}</button></div>`;
  }

  function renderAttributes() {
    const o = selObj();
    if (!o) {
      attr.innerHTML = '<p class="fd-note">Nothing selected. Click an object on the canvas or in the Object Manager.</p>';
      return;
    }
    const tag = selTag();
    if (!tag) {
      const p = last.poses[o.id] || {};
      attr.innerHTML = `<div class="fd-attr-head"><span>${esc(o.name)}</span></div>` +
        (o.bone ? '' : `<div class="fd-group"><h4>Transform</h4><p class="cd-readout">Position <b data-live="pos">${Math.round(p.x)}, ${Math.round(p.y)}</b></p>` +
          `<p class="cd-readout">Rotation <b data-live="rot">${Math.round(wrap(p.rot || 0))}°</b></p></div>`) +
        (o.baked ? `<p class="fd-note">Baked: ${o.baked.poses.length} Linear keys, frames ${o.baked.start} to ${o.baked.end}. Its constraints are off.</p>` : '') +
        (o.tags.length
          ? '<p class="fd-note">Click a tag row under this object to edit the tag.</p>'
          : '<p class="fd-note">Open Constraints, or right-click the object, to add a constraint tag.</p>');
      return;
    }
    const K = KINDS[tag.kind];
    const pk = state.pick && state.pick.uid === tag.uid ? state.pick : null;
    let html = `<div class="fd-attr-head"><span>${esc(tag.name)}</span> <span class="cd-on">on ${esc(o.name)}</span></div>` +
      '<div class="fd-tabs"><span class="fd-tab">Basic</span><span class="fd-tab" aria-selected="true">Constraint</span><span class="fd-tab">Fields</span></div>' +
      `<label class="fd-check"><input type="checkbox" data-check="enabled"${tag.enabled ? ' checked' : ''}> Enabled</label>` +
      num('strength', 'Strength', tag.strength, 0, 100, '%');

    if (tag.kind === 'aim') {
      html += `<label class="fd-select" data-setting="axis"><span>Axis</span><select data-select="axis">` +
        Object.keys(AXES).map((a) => `<option value="${a}"${tag.s.axis === a ? ' selected' : ''}>${a.replace('-', '−')} Axis</option>`).join('') +
        '</select></label>';
    } else if (tag.kind === 'limit') {
      html += '<div class="fd-group"><h4>Limits</h4>' +
        num('s.minX', 'Min X', tag.s.minX, -300, 0, ' px') + num('s.maxX', 'Max X', tag.s.maxX, 0, 300, ' px') +
        num('s.minY', 'Min Y', tag.s.minY, -300, 0, ' px') + num('s.maxY', 'Max Y', tag.s.maxY, 0, 300, ' px') + '</div>';
    } else if (tag.kind === 'spring') {
      html += num('s.freq', 'Frequency', tag.s.freq, 0.05, 30, ' Hz', { step: 0.05, decimals: 2 }) +
        num('s.damping', 'Damping Ratio', tag.s.damping, 0, 400, '%');
    } else if (tag.kind === 'delay') {
      html += num('s.delay', 'Delay', tag.s.delay, 0, 10, ' s', { step: 0.01, decimals: 2 });
    } else if (tag.kind === 'ik') {
      html += '<p class="cd-readout">End Bone <b>Forearm</b></p>' +
        targetField('End Target', tag.s.end, 'data-slot="end"', Boolean(pk)) +
        `<label class="fd-check"><input type="checkbox" data-check="s.flip"${tag.s.flip ? ' checked' : ''}> Flip Bend</label>` +
        `<label class="fd-check"><input type="checkbox" data-check="s.stretch"${tag.s.stretch ? ' checked' : ''}> Stretch to Reach</label>` +
        (tag.s.stretch ? num('s.maxStretch', 'Max Stretch', tag.s.maxStretch, 100, 400, '%') : '') +
        `<p class="cd-ikstatus">${esc(last.info[tag.uid] || '')}</p>`;
    }

    if (K.show.length) {
      html += '<div class="fd-group cd-channels"><h4>Channels</h4>' +
        K.show.map((c) => `<label class="fd-check"><input type="checkbox" data-channel="${c}"${tag.channels[c] ? ' checked' : ''}> ${CHANNELS.find((x) => x[0] === c)[1]}</label>`).join('') +
        '</div>';
    }

    if (K.targets) {
      tag.targets.forEach((t, i) => {
        html += `<div class="cd-target">` +
          targetField('Target ' + (i + 1), t.id, `data-index="${i}"`, pk && pk.index === i) +
          `<div class="cd-target-tools">${num('t.weight', 'Weight', t.weight, 0, 1000, '%', { index: i, cls: 'cd-weight' })}` +
          `<button type="button" class="cd-icon-btn cd-pin" data-action="pin" data-index="${i}" title="Follow only this target, without a jump">${icon('pin')}</button>` +
          `<button type="button" class="cd-icon-btn" data-action="remove-target" data-index="${i}" title="Remove this target">${icon('trash')}</button></div>` +
          K.offsets.map((k) => {
            const [field, label, , min, max, unit] = OFFSET_ROWS[k];
            return num('t.' + field, label, t[field], min, max, unit, { index: i });
          }).join('') + '</div>';
      });
      html += '<div class="cd-buttons"><button type="button" data-action="add-target">Add Target</button>' +
        '<button type="button" data-action="set-offset">Set Offset</button>' +
        '<button type="button" data-action="reset-offset">Reset Offset</button></div>';
    }
    if (last.problems[tag.uid]) {
      html += `<p class="cd-problem">⚠ ${esc(last.problems[tag.uid])}</p>`;
    }
    attr.innerHTML = html;
  }

  // ---------- Rendering: timeline, status, menu, dialog ----------

  function renderTimeline() {
    const f = state.frame;
    $('.cd-frame').innerHTML = 'Frame <b>' + Math.floor(f) + '</b>';
    $('.cd-head').style.left = (f / END * 100) + '%';
    $('.cd-play').innerHTML = icon(state.playing ? 'pause' : 'play');
    $('.cd-play').setAttribute('aria-label', state.playing ? 'Pause' : 'Play');
  }

  function renderKeys() {
    const o = selObj();
    const host = o && o.child ? state.objs.upperarm : o;
    let frames = [];
    if (host && host.baked) {
      for (let f = host.baked.start; f <= host.baked.end; f++) {
        frames.push(f);
      }
    } else if (host && host.id === 'star') {
      frames = STAR_KEYS;
    }
    const dense = frames.length > 10;
    $('.cd-keys').innerHTML = frames.map((f) => `<i class="${dense ? 'tick' : ''}" style="left:${f / END * 100}%"></i>`).join('');
  }

  function renderStatus() {
    let text = message;
    if (!text) {
      if (state.pick) {
        text = 'Click an object on the canvas or in the Object Manager to use it as the target. Esc cancels.';
      } else if (state.playing) {
        text = 'Playing. Space pauses.';
      } else if (!selObj()) {
        text = 'Select an object, then open Constraints to add a tag.';
      } else {
        text = 'Drag objects on the canvas. Space plays the Star\'s animation.';
      }
    }
    status.textContent = text;
    $('.cd-hint-pick').hidden = !state.pick;
  }

  function flash(text) {
    message = text;
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => {
      message = '';
      renderStatus();
    }, 3600);
    renderStatus();
  }

  function openMenu(x, y) {
    const o = selObj();
    const item = (kind, label) => `<button type="button" role="menuitem" data-menu="${kind}"${o ? '' : ' disabled'}>${label}</button>`;
    menu.innerHTML = '<div class="ad-menu-head">Constraints</div>' +
      MENU.map((group) => group.map((k) => item(k, KINDS[k].name)).join('')).join('<hr>') +
      '<hr>' + item('bake', 'Bake Transforms…');
    const box = root.getBoundingClientRect();
    menu.hidden = false;
    state.menu = true;
    menu.style.left = clamp(x - box.left, 4, box.width - menu.offsetWidth - 4) + 'px';
    menu.style.top = clamp(y - box.top, 4, box.height - menu.offsetHeight - 4) + 'px';
    applyHighlights();
  }

  function closeMenu() {
    state.menu = null;
    menu.hidden = true;
  }

  function renderDialog() {
    const b = state.bake;
    dialog.hidden = !b;
    if (!b) {
      return;
    }
    const o = selObj();
    const name = o.child ? 'Upper Arm' : o.name;
    dialog.innerHTML = '<h4>Bake Transforms</h4>' +
      `<p>Bakes the motion of <b>${esc(name)}</b> to keys, then turns its constraints off.</p>` +
      `<label>Start frame <input type="number" data-bake="start" min="0" max="${END}" value="${b.start}"></label>` +
      `<label>End frame <input type="number" data-bake="end" min="0" max="${END}" value="${b.end}"></label>` +
      (b.prepared ? `<p class="cd-ready">Ready: ${b.end - b.start + 1} frames.</p>` : '') +
      `<div class="cd-buttons"><button type="button" data-bake-action="go" class="primary">${b.prepared ? 'Apply Bake' : 'Prepare Bake'}</button>` +
      '<button type="button" data-bake-action="cancel">Cancel</button></div>';
  }

  function render() {
    renderCanvas();
    renderTree();
    renderAttributes();
    renderTimeline();
    renderKeys();
    renderStatus();
    renderDialog();
    applyHighlights();
  }

  // ---------- Live loop ----------

  let lastTime = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    if (state.playing) {
      state.frame += dt * FPS;
      if (state.frame > END) {
        state.frame -= END;
      }
      renderTimeline();
    }
    last = evaluate(state.frame, { sims, hist, dt, t: now / 1000 });
    renderCanvas();
    const live = attr.querySelector('[data-live="pos"]');
    const o = selObj();
    if (live && o) {
      const p = last.poses[o.id];
      live.textContent = Math.round(p.x) + ', ' + Math.round(p.y);
      attr.querySelector('[data-live="rot"]').textContent = Math.round(wrap(p.rot)) + '°';
    }
    const ik = attr.querySelector('.cd-ikstatus');
    const tag = selTag();
    if (ik && tag) {
      ik.textContent = last.info[tag.uid] || '';
    }
    schedule();
  }
  // Only run the live loop while the demo is on screen and the tab is visible.
  let onScreen = true, rafId = 0;
  function schedule() {
    rafId = onScreen && !document.hidden ? requestAnimationFrame(tick) : 0;
  }
  function wake() {
    if (!rafId && onScreen && !document.hidden) {
      lastTime = performance.now();
      schedule();
    }
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => { onScreen = es[es.length - 1].isIntersecting; wake(); }).observe(root);
  }
  document.addEventListener('visibilitychange', wake);

  function setPlaying(on) {
    state.playing = on;
    renderTimeline();
    renderStatus();
    if (on) {
      emit('play', { driven: drivenKinds('star') });
    }
  }

  // ---------- Canvas interaction ----------

  function toSvg(e) {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }

  let drag = null;

  svg.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) {
      return;
    }
    closeMenu();
    const hit = e.target.closest('[data-obj]');
    if (state.pick) {
      if (hit) {
        assignTarget(hit.dataset.obj);
      }
      return;
    }
    if (!hit) {
      state.sel = null;
      render();
      return;
    }
    const id = hit.dataset.obj;
    const o = state.objs[id];
    if (!(state.sel && state.sel.id === id && !state.sel.uid)) {
      state.sel = { id };
      render();
    }
    const p = toSvg(e);
    drag = { id, last: p, moved: false };
    svg.setPointerCapture(e.pointerId);
    if (o.bone && state.objs.upperarm.tags.some((t) => t.kind === 'ik' && t.enabled && t.s.end)) {
      drag.blocked = 'The IK Chain bends this arm. Drag its End Target instead.';
    } else if (o.baked || (o.child && state.objs.upperarm.baked)) {
      drag.blocked = o.name + ' is baked: it follows its keys now.';
    }
  });

  svg.addEventListener('pointermove', (e) => {
    if (!drag) {
      return;
    }
    const p = toSvg(e);
    const dx = p.x - drag.last.x;
    const dy = p.y - drag.last.y;
    drag.last = p;
    if (!dx && !dy) {
      return;
    }
    drag.moved = true;
    if (drag.blocked) {
      flash(drag.blocked);
      return;
    }
    const o = state.objs[drag.id];
    if (o.bone) {
      const up = last.poses.upperarm;
      if (o.child) {
        const fr = last.poses.forearm;
        o.rot = wrap(deg(Math.atan2(p.y - fr.y, p.x - fr.x)) - up.rot);
      } else {
        o.rot = deg(Math.atan2(p.y - up.y, p.x - up.x));
      }
      return;
    }
    const tag = offsetTag(o);
    if (tag) {
      nudgeOffset(tag, dx, dy);
      drag.offset = tag;
    } else {
      o.x += dx;
      o.y += dy;
    }
  });

  function endDrag() {
    if (!drag) {
      return;
    }
    const d = drag;
    drag = null;
    if (!d.moved || d.blocked) {
      return;
    }
    if (d.offset) {
      flash('Dragging edited the ' + d.offset.name + ' offset, because the tag controls the position.');
      emit('offset', { how: 'drag' });
    }
    emit('move', { id: d.id, driven: drivenKinds(d.id) });
    render();
  }
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);

  root.addEventListener('contextmenu', (e) => {
    const hit = e.target.closest('[data-obj], [data-sel], [data-tag]');
    if (!hit) {
      return;
    }
    e.preventDefault();
    const id = hit.dataset.obj || hit.dataset.sel || hit.dataset.owner;
    state.sel = { id };
    state.pick = null;
    render();
    openMenu(e.clientX, e.clientY);
  });

  // ---------- Object Manager interaction ----------

  let treeDrag = null;

  tree.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('.cd-switch')) {
      return;
    }
    const row = e.target.closest('.fd-row');
    if (!row) {
      return;
    }
    closeMenu();
    if (row.dataset.sel && state.pick) {
      assignTarget(row.dataset.sel);
      return;
    }
    if (row.dataset.tag) {
      state.sel = { id: row.dataset.owner, uid: row.dataset.tag };
      treeDrag = { kind: 'tag', uid: row.dataset.tag, owner: row.dataset.owner, label: row.textContent, x: e.clientX, y: e.clientY };
    } else {
      state.sel = { id: row.dataset.sel };
      treeDrag = { kind: 'obj', id: row.dataset.sel, label: state.objs[row.dataset.sel].name, x: e.clientX, y: e.clientY };
    }
    state.pick = null;
    render();
  });

  function dropTarget(e) {
    ghost.hidden = true;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    ghost.hidden = !(treeDrag && treeDrag.active);
    return el;
  }

  document.addEventListener('pointermove', (e) => {
    if (!treeDrag) {
      return;
    }
    if (!treeDrag.active && Math.hypot(e.clientX - treeDrag.x, e.clientY - treeDrag.y) > 4) {
      treeDrag.active = true;
      ghost.textContent = treeDrag.label;
      ghost.hidden = false;
      root.classList.add('cd-dragging');
    }
    if (treeDrag.active) {
      const box = root.getBoundingClientRect();
      ghost.style.left = (e.clientX - box.left + 12) + 'px';
      ghost.style.top = (e.clientY - box.top + 8) + 'px';
      root.querySelectorAll('.drop').forEach((n) => n.classList.remove('drop'));
      const el = dropTarget(e);
      const zone = el && (treeDrag.kind === 'obj' ? el.closest('.cd-target-field') : el.closest(`.cd-tagrow[data-owner="${treeDrag.owner}"]`));
      if (zone) {
        zone.classList.add('drop');
      }
    }
  });

  document.addEventListener('pointerup', (e) => {
    const d = treeDrag;
    treeDrag = null;
    if (!d || !d.active) {
      return;
    }
    ghost.hidden = true;
    root.classList.remove('cd-dragging');
    const el = dropTarget(e);
    if (d.kind === 'obj') {
      const field = el && el.closest('.cd-target-field');
      const tag = selTag();
      if (field && tag) {
        state.pick = field.dataset.slot === 'end' ? { uid: tag.uid, slot: 'end' } : { uid: tag.uid, index: Number(field.dataset.index) };
        state.sel = { id: findTag(tag.uid).o.id, uid: tag.uid };
        assignTarget(d.id);
        return;
      }
    } else {
      const row = el && el.closest(`.cd-tagrow[data-owner="${d.owner}"]`);
      if (row && row.dataset.tag !== d.uid) {
        const o = state.objs[d.owner];
        const from = o.tags.findIndex((t) => t.uid === d.uid);
        const to = o.tags.findIndex((t) => t.uid === row.dataset.tag);
        const [moved] = o.tags.splice(from, 1);
        o.tags.splice(to, 0, moved);
        flash('Tags run top to bottom: ' + o.tags.map((t) => t.name).join(', then ') + '.');
        emit('reorder', { obj: o.id, order: o.tags.map((t) => t.kind) });
      }
    }
    render();
  });

  tree.addEventListener('change', (e) => {
    const uid = e.target.dataset.enable;
    const found = uid && findTag(uid);
    if (found) {
      found.tag.enabled = e.target.checked;
      emit('enable', { kind: found.tag.kind, on: found.tag.enabled });
      render();
    }
  });

  // ---------- Attributes interaction ----------

  function fieldRef(tag, field, index) {
    if (field.startsWith('t.')) {
      return [tag.targets[index], field.slice(2)];
    }
    if (field.startsWith('s.')) {
      return [tag.s, field.slice(2)];
    }
    return [tag, field];
  }

  let scrub = null;
  attr.addEventListener('pointerdown', (e) => {
    const n = e.target.closest('.fd-num');
    const tag = selTag();
    if (!n || !tag || e.button !== 0) {
      return;
    }
    const [obj, key] = fieldRef(tag, n.dataset.field, Number(n.dataset.index));
    scrub = { n, obj, key, x: e.clientX, start: obj[key], tag, field: n.dataset.field };
    n.setPointerCapture(e.pointerId);
    e.preventDefault();
  });

  attr.addEventListener('pointermove', (e) => {
    if (!scrub) {
      return;
    }
    const n = scrub.n;
    const step = Number(n.dataset.step);
    const v = clamp(scrub.start + Math.round((e.clientX - scrub.x) / 2) * step, Number(n.dataset.min), Number(n.dataset.max));
    scrub.obj[scrub.key] = v;
    scrub.changed = true;
    n.querySelector('.fd-num-value').textContent = fixed(v, Number(n.dataset.dec)) + n.dataset.unit;
  });

  function endScrub() {
    const s = scrub;
    scrub = null;
    if (!s || !s.changed) {
      return;
    }
    if (s.field === 'strength') {
      emit('strength', { value: s.tag.strength });
    } else if (s.field === 't.weight') {
      emit('weight', { targets: s.tag.targets.filter((t) => t.id).length });
    } else if (s.field.startsWith('t.o')) {
      emit('offset', { how: 'field' });
    }
    render();
  }
  attr.addEventListener('pointerup', endScrub);
  attr.addEventListener('pointercancel', endScrub);

  attr.addEventListener('change', (e) => {
    const tag = selTag();
    if (!tag) {
      return;
    }
    const t = e.target;
    if (t.dataset.channel) {
      tag.channels[t.dataset.channel] = t.checked;
      emit('channel', { channel: t.dataset.channel, on: t.checked });
    } else if (t.dataset.check) {
      const [obj, key] = fieldRef(tag, t.dataset.check);
      obj[key] = t.checked;
      emit('check', { key: t.dataset.check, on: t.checked });
    } else if (t.dataset.select === 'axis') {
      const o = findTag(tag.uid).o;
      tag.s.axis = t.value;
      emit('axis', { axis: t.value, obj: o.id });
    }
    render();
  });

  attr.addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]');
    const tag = selTag();
    if (!b || !tag) {
      return;
    }
    const o = findTag(tag.uid).o;
    const i = Number(b.dataset.index);
    const action = b.dataset.action;
    if (action === 'pick') {
      // The sampler starts picking; clicking it again while it picks cancels.
      const want = b.dataset.slot === 'end' ? { uid: tag.uid, slot: 'end' } : { uid: tag.uid, index: i };
      const key = (p) => p && p.uid + '/' + (p.slot || p.index);
      state.pick = key(state.pick) === key(want) ? null : want;
    } else if (action === 'add-target') {
      tag.targets.push(newTarget());
      state.pick = null;
      flash('Added Target ' + tag.targets.length + '. Pick it with the sampler or drop an object on it.');
    } else if (action === 'remove-target') {
      tag.targets.splice(i, 1);
      if (!tag.targets.length) {
        tag.targets.push(newTarget());
      }
      state.pick = null;
    } else if (action === 'pin') {
      const t = tag.targets[i];
      if (!t.id) {
        flash('Pick this target first.');
      } else {
        tag.targets.forEach((x) => { x.weight = x === t ? 100 : 0; });
        keepOffset(o, tag, t);
        flash('Following only ' + state.objs[t.id].name + ', from where ' + o.name + ' is now.');
        emit('pin', { targets: tag.targets.filter((x) => x.id).length });
      }
    } else if (action === 'set-offset') {
      tag.targets.forEach((t) => t.id && keepOffset(o, tag, t));
      flash('Set Offset: ' + o.name + ' keeps its current distance to its targets.');
      emit('offset', { how: 'set' });
    } else if (action === 'reset-offset') {
      tag.targets.forEach((t) => Object.assign(t, { ox: 0, oy: 0, orot: 0, osx: 100, osy: 100 }));
      flash('Reset Offset: ' + o.name + ' snaps onto its target.');
      emit('offset', { how: 'reset' });
    }
    render();
  });

  // ---------- Menu, dialog, toolbar, timeline ----------

  $('.cd-menu-btn').addEventListener('click', (e) => {
    if (state.menu) {
      closeMenu();
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    openMenu(r.left, r.bottom + 4);
  });

  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-menu]');
    if (!b || b.disabled) {
      return;
    }
    if (b.dataset.menu === 'bake') {
      closeMenu();
      const o = selObj();
      const host = o.child ? state.objs.upperarm : o;
      if (!host.tags.some((t) => t.enabled)) {
        flash('Bake Transforms bakes constraint motion. ' + host.name + ' has no constraints turned on.');
        return;
      }
      state.bake = { start: 0, end: END, prepared: false };
      state.playing = false;
      render();
      return;
    }
    addTag(b.dataset.menu);
  });

  document.addEventListener('pointerdown', (e) => {
    if (state.menu && !menu.contains(e.target) && !e.target.closest('.cd-menu-btn')) {
      closeMenu();
    }
  });

  dialog.addEventListener('input', (e) => {
    const key = e.target.dataset.bake;
    if (key && state.bake) {
      state.bake[key] = clamp(Number(e.target.value) || 0, 0, END);
      state.bake.prepared = false;
      dialog.querySelector('[data-bake-action="go"]').textContent = 'Prepare Bake';
      const ready = dialog.querySelector('.cd-ready');
      if (ready) {
        ready.remove();
      }
    }
  });

  dialog.addEventListener('click', (e) => {
    const b = e.target.closest('[data-bake-action]');
    if (!b) {
      return;
    }
    if (b.dataset.bakeAction === 'cancel') {
      state.bake = null;
      render();
    } else if (!state.bake.prepared) {
      if (state.bake.end <= state.bake.start) {
        flash('The End frame has to come after the Start frame.');
        return;
      }
      state.bake.prepared = true;
      render();
    } else {
      bake();
    }
  });

  $('.cd-play').addEventListener('click', () => setPlaying(!state.playing));

  let scrubbing = false;
  function scrubTo(e) {
    const r = ruler.getBoundingClientRect();
    state.frame = clamp(Math.round((e.clientX - r.left) / r.width * END), 0, END);
    renderTimeline();
  }
  ruler.addEventListener('pointerdown', (e) => {
    scrubbing = true;
    ruler.setPointerCapture(e.pointerId);
    setPlaying(false);
    scrubTo(e);
  });
  ruler.addEventListener('pointermove', (e) => scrubbing && scrubTo(e));
  ruler.addEventListener('pointerup', () => { scrubbing = false; });

  $('.fd-reset').addEventListener('click', () => {
    state = fresh();
    sims = new Map();
    hist = new Map();
    last = evaluate(0, { sims, hist, dt: 1 / 60, t: performance.now() / 1000 });
    flash('Started over.');
    emit('reset', {});
    render();
  });

  root.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') {
      return;
    }
    if (e.key === ' ') {
      e.preventDefault();
      setPlaying(!state.playing);
    } else if (e.key === 'Escape') {
      state.pick = null;
      state.bake = null;
      closeMenu();
      render();
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && selTag()) {
      e.preventDefault();
      const { o, tag } = findTag(state.sel.uid);
      o.tags.splice(o.tags.indexOf(tag), 1);
      state.sel = { id: o.id };
      flash('Deleted the ' + tag.name + ' tag.');
      emit('delete', { kind: tag.kind });
      render();
    }
  });

  root.addEventListener('pointerdown', () => {
    if (!root.contains(document.activeElement)) {
      root.focus({ preventScroll: true });
    }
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

  last = evaluate(0, { sims, hist, dt: 1 / 60, t: performance.now() / 1000 });
  render();
  schedule();
  return { render, setHighlight };
};

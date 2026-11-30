// Practice canvas data: a small object hierarchy with shapes, Groups and a
// Cloner, plus undo history. Shapes keep world-space centres; Groups and Cloners
// have no geometry of their own and act on the shapes nested inside them.

window.PracticeModel = class PracticeModel {
  constructor() {
    this.reset();
  }

  reset() {
    this.nodes = {};
    this.roots = [];
    this.selection = [];
    this.entered = null;
    this.nextId = 1;
    this.names = {};
    this.undoStack = [];
    this.redoStack = [];
  }

  // ---------- Snapshots and history ----------

  snapshot() {
    return JSON.stringify({
      nodes: this.nodes,
      roots: this.roots,
      selection: this.selection,
      entered: this.entered,
      nextId: this.nextId,
      names: this.names,
    });
  }

  restore(text) {
    const data = JSON.parse(text);
    Object.assign(this, data);
  }

  // Records the state before an edit so it can be undone.
  commit(before) {
    if (before === this.snapshot()) {
      return false;
    }
    this.undoStack.push(before);
    if (this.undoStack.length > 100) {
      this.undoStack.shift();
    }
    this.redoStack = [];
    return true;
  }

  undo() {
    if (!this.undoStack.length) {
      return false;
    }
    this.redoStack.push(this.snapshot());
    this.restore(this.undoStack.pop());
    return true;
  }

  redo() {
    if (!this.redoStack.length) {
      return false;
    }
    this.undoStack.push(this.snapshot());
    this.restore(this.redoStack.pop());
    return true;
  }

  // ---------- Tree helpers ----------

  get(id) {
    return this.nodes[id];
  }

  siblings(id) {
    const parent = this.nodes[id].parent;
    return parent ? this.nodes[parent].children : this.roots;
  }

  isShape(id) {
    return ['rect', 'circle', 'star'].includes(this.nodes[id].type);
  }

  // Every node in the subtree, the node itself first.
  subtree(id) {
    const out = [id];
    for (const child of this.nodes[id].children) {
      out.push(...this.subtree(child));
    }
    return out;
  }

  // Shapes in the subtrees of `ids`, each once.
  shapesOf(ids) {
    const set = new Set();
    for (const id of ids) {
      for (const node of this.subtree(id)) {
        if (this.isShape(node)) {
          set.add(node);
        }
      }
    }
    return [...set];
  }

  ancestors(id) {
    const out = [];
    let parent = this.nodes[id].parent;
    while (parent) {
      out.push(parent);
      parent = this.nodes[parent].parent;
    }
    return out;
  }

  // The Cloner a shape sits in, if any (the nearest one).
  clonerOf(id) {
    return this.ancestors(id).find((a) => this.nodes[a].type === 'cloner') || null;
  }

  // Selected nodes without the ones whose ancestor is also selected.
  selectionRoots() {
    const selected = new Set(this.selection);
    return this.selection.filter((id) => !this.ancestors(id).some((a) => selected.has(a)));
  }

  // What a canvas click on a shape picks: the outermost node inside the
  // group the user has entered (or at the top level).
  pickable(id) {
    let candidate = id;
    while (this.nodes[candidate].parent && this.nodes[candidate].parent !== this.entered) {
      candidate = this.nodes[candidate].parent;
    }
    return candidate;
  }

  // Depth-first order, as the Object Manager lists it.
  ordered() {
    const out = [];
    const walk = (ids, depth) => {
      for (const id of ids) {
        out.push({ id, depth });
        walk(this.nodes[id].children, depth + 1);
      }
    };
    walk(this.roots, 0);
    return out;
  }

  // ---------- Geometry ----------

  corners(shape) {
    const node = this.nodes[shape];
    const rad = (node.rot * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => {
      const lx = (sx * node.w) / 2;
      const ly = (sy * node.h) / 2;
      return [node.x + lx * cos - ly * sin, node.y + lx * sin + ly * cos];
    });
  }

  // Horizontal step between the copies a Cloner makes of its content.
  clonerStep(cloner) {
    const shapes = this.shapesOf(this.nodes[cloner].children);
    const box = this.boundsOfShapes(shapes, false);
    return box ? box.w + 24 : 0;
  }

  // Offsets at which a shape is drawn: three copies per enclosing Cloner.
  copies(shape) {
    let offsets = [0];
    for (const ancestor of this.ancestors(shape)) {
      if (this.nodes[ancestor].type === 'cloner') {
        const step = this.clonerStep(ancestor);
        offsets = offsets.flatMap((o) => [o, o + step, o + 2 * step]);
      }
    }
    return offsets;
  }

  boundsOfShapes(shapes, withCopies = true) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const shape of shapes) {
      const offsets = withCopies ? this.copies(shape) : [0];
      for (const [x, y] of this.corners(shape)) {
        for (const o of offsets) {
          minX = Math.min(minX, x + o);
          maxX = Math.max(maxX, x + o);
          minY = Math.min(minY, y);
          maxY = Math.max(maxY, y);
        }
      }
    }
    if (minX === Infinity) {
      return null;
    }
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }

  bounds(ids) {
    return this.boundsOfShapes(this.shapesOf(ids));
  }

  // ---------- Edits on shapes ----------

  move(ids, dx, dy) {
    for (const shape of this.shapesOf(ids)) {
      this.nodes[shape].x += dx;
      this.nodes[shape].y += dy;
    }
  }

  rotate(ids, degrees, cx, cy) {
    const rad = (degrees * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    for (const shape of this.shapesOf(ids)) {
      const node = this.nodes[shape];
      const x = node.x - cx;
      const y = node.y - cy;
      node.x = cx + x * cos - y * sin;
      node.y = cy + x * sin + y * cos;
      node.rot += degrees;
    }
  }

  scale(ids, sx, sy, ax, ay) {
    for (const shape of this.shapesOf(ids)) {
      const node = this.nodes[shape];
      node.x = ax + (node.x - ax) * sx;
      node.y = ay + (node.y - ay) * sy;
      node.w = Math.max(2, node.w * Math.abs(sx));
      node.h = Math.max(2, node.h * Math.abs(sy));
    }
  }

  paint(ids, role, color) {
    for (const shape of this.shapesOf(ids)) {
      this.nodes[shape][role] = color;
      this.nodes[shape][role + 'On'] = true;
    }
  }

  setPaintEnabled(ids, role, enabled) {
    for (const shape of this.shapesOf(ids)) {
      this.nodes[shape][role + 'On'] = enabled;
    }
  }

  // ---------- Creating and removing ----------

  name(type) {
    const base = { rect: 'Rectangle', circle: 'Circle', star: 'Star', group: 'Group', cloner: 'Cloner' }[type];
    this.names[type] = (this.names[type] || 0) + 1;
    return this.names[type] === 1 ? base : base + ' ' + this.names[type];
  }

  make(type, props = {}) {
    const id = 'n' + this.nextId++;
    const node = {
      id,
      type,
      name: this.name(type),
      parent: null,
      children: [],
      x: 0,
      y: 0,
      w: 0,
      h: 0,
      rot: 0,
      fill: '#5B8DEF',
      fillOn: true,
      stroke: '#F4F4F4',
      strokeOn: false,
    };
    if (this.isShapeType(type)) {
      const size = { rect: [160, 110], circle: [130, 130], star: [140, 140] }[type];
      node.w = size[0];
      node.h = size[1];
    }
    Object.assign(node, props);
    this.nodes[id] = node;
    return id;
  }

  isShapeType(type) {
    return ['rect', 'circle', 'star'].includes(type);
  }

  insert(id, parent, index) {
    const list = parent ? this.nodes[parent].children : this.roots;
    this.nodes[id].parent = parent;
    list.splice(index === undefined ? list.length : index, 0, id);
  }

  detach(id) {
    const list = this.siblings(id);
    list.splice(list.indexOf(id), 1);
    this.nodes[id].parent = null;
  }

  // A shape drawn on the canvas lands at the top level, or inside the
  // entered group.
  addDrawn(type, x, y, w, h) {
    const id = this.make(type, { x, y, w, h });
    // New objects go on top: first in the list, drawn above the others.
    this.insert(id, this.entered, 0);
    this.selection = [id];
    return id;
  }

  // Creates `type` relative to the selection.
  //   wrap / parent: one new node holding the selected objects
  //   child: one new node inside each selected object
  //   sibling: one new node right after each selected object
  //   plain: one new node at the top level, centred on the artboard
  create(type, mode, artboard) {
    const roots = this.selectionRoots();
    const shape = this.isShapeType(type);
    const created = [];

    if (!roots.length || mode === 'plain') {
      const id = this.make(type, shape ? { x: artboard.w / 2, y: artboard.h / 2 } : {});
      this.insert(id, this.entered, 0);
      created.push(id);
    } else if (mode === 'wrap' || mode === 'parent') {
      const first = roots[0];
      const parent = this.nodes[first].parent;
      const index = this.siblings(first).indexOf(first);
      const box = this.bounds(roots);
      const id = this.make(type, shape && box ? { x: box.x + box.w / 2, y: box.y + box.h / 2 } : {});
      for (const root of roots) {
        this.detach(root);
      }
      this.insert(id, parent, Math.min(index, (parent ? this.nodes[parent].children : this.roots).length));
      for (const root of roots) {
        this.insert(root, id);
      }
      created.push(id);
    } else if (mode === 'child') {
      for (const root of roots) {
        const box = this.bounds([root]);
        const id = this.make(type, shape && box ? { x: box.x + box.w / 2, y: box.y + box.h / 2 } : {});
        this.insert(id, root, 0);
        created.push(id);
      }
    } else if (mode === 'sibling') {
      for (const root of roots) {
        const source = this.nodes[root];
        const props = shape && this.isShape(root) ? { x: source.x, y: source.y, rot: source.rot } : {};
        const id = this.make(type, props);
        const parent = source.parent;
        this.insert(id, parent, this.siblings(root).indexOf(root) + 1);
        created.push(id);
      }
    }
    this.selection = created;
    return created;
  }

  // Deep copy of a subtree, placed right above the original.
  copy(id) {
    const clone = (source, parent) => {
      const original = this.nodes[source];
      const copyId = 'n' + this.nextId++;
      this.nodes[copyId] = { ...original, id: copyId, parent, children: [] };
      for (const child of original.children) {
        this.nodes[copyId].children.push(clone(child, copyId));
      }
      return copyId;
    };
    const parent = this.nodes[id].parent;
    const copyId = clone(id, parent);
    this.siblings(id).splice(this.siblings(id).indexOf(id), 0, copyId);
    return copyId;
  }

  duplicate(ids) {
    this.selection = ids.map((id) => this.copy(id));
    return this.selection;
  }

  remove(ids) {
    for (const id of ids) {
      if (!this.nodes[id]) {
        continue;
      }
      for (const node of this.subtree(id)) {
        if (node !== id) {
          delete this.nodes[node];
        }
      }
      this.detach(id);
      delete this.nodes[id];
    }
    this.selection = this.selection.filter((id) => this.nodes[id]);
    if (this.entered && !this.nodes[this.entered]) {
      this.entered = null;
    }
  }
};

// Effects and compositing tutorial: narrated lessons next to the FX demo. Each
// lesson ticks itself off when the reader does its task in the demo.

(() => {
  const STEPS = window.TOUR_STEPS;

  // Helpers over the demo's summary: one list of FX rows per object, in stack order.
  const has = (rows, test) => (rows || []).some(test);

  // Which demo events complete each lesson's task.
  const TASKS = {
    addshadow: (name, d) => name === 'add' && d.obj === 'star' && d.type === 'shadow',
    addstroke: (name, d) => name === 'add' && d.obj === 'star' && d.type === 'stroke',
    reorder: (name, d) => {
      if (name !== 'reorder' || d.obj !== 'star') {
        return false;
      }
      const rows = d.summary.star;
      const stroke = rows.findIndex((r) => r.type === 'stroke');
      const shadow = rows.findIndex((r) => r.type === 'shadow');
      return stroke >= 0 && shadow >= 0 && stroke < shadow;
    },
    compositing: (name) => name === 'compositing',
    addblur: (name, d) => name === 'add' && d.obj === 'star' && d.type === 'blur',
    groupblur: (name, d) => (name === 'group' || name === 'reorder') && has(d.summary.star, (r) => r.type === 'blur' && r.parent === 'group'),
    groupsetting: (name, d) => name === 'group-setting',
    transform: (name, d) => name === 'param' && d.type === 'transform',
    repeat: (name, d) => has(d.summary.pop, (r) => r.type === 'group' && r.s.iterations > 1 && r.s.mode === 'source' && r.s.keep === 'all') &&
      has(d.summary.pop, (r) => r.type === 'transform' && r.repeating),
    transformfield: (name, d) => has(d.summary.pop, (r) => r.type === 'transform' && r.repeating && (r.fields.includes('rot') || r.fields.includes('scale'))),
    addhsl: (name, d) => name === 'add' && d.obj === 'pop' && d.type === 'hsl' && has(d.summary.pop, (r) => r.type === 'hsl' && r.repeating),
    huefield: (name, d) => has(d.summary.pop, (r) => r.type === 'hsl' && r.repeating && r.fields.includes('hue')),
    popblur: (name, d) => name === 'add' && d.obj === 'pop' && d.type === 'blur' && !d.inGroup,
    reference: (name, d) => name === 'reference' && has(d.summary.pop, (r) => r.type === 'ref' && r.s.source != null),
  };

  let demo = null;

  const player = window.createTutorialPlayer({
    steps: STEPS,
    // Outline the controls the lesson mentions.
    onStep: (index, step) => {
      if (demo) {
        demo.setFocus(step.object || 'star');
        demo.setHighlight(step.highlight);
      }
    },
    audioFolder: 'effects',
    waitsForTask: (index) => Boolean(STEPS[index].task) && !player.isDone(index),
  });
  player.complete(0);

  demo = window.createFxDemo(document.getElementById('fx-demo'), {
    onEvent(name, details) {
      STEPS.forEach((step, index) => {
        const check = step.task && TASKS[step.task];
        if (check && !player.isDone(index) && check(name, details)) {
          player.complete(index);
        }
      });
    },
  });
  demo.setFocus(STEPS[player.current].object || 'star');
  demo.setHighlight(STEPS[player.current].highlight);

  document.getElementById('lesson').addEventListener('keydown', (event) => {
    if (event.target.closest('#fx-demo') || event.target.tagName === 'INPUT') {
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      player.go(player.current + 1, true);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      player.go(player.current - 1, true);
    }
  });
})();

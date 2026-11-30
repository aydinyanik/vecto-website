// Modifiers tutorial: narrated lessons next to the Modifiers demo. Each lesson
// ticks itself off when the reader does its task in the demo.

(() => {
  const STEPS = window.TOUR_STEPS;

  // Which demo events complete each lesson's task.
  const TASKS = {
    'add-wave': (name, d) => name === 'add' && d.kind === 'wave',
    'wave-param': (name, d) => name === 'param' && d.kind === 'wave',
    'add-bend': (name, d) => name === 'add' && d.kind === 'bend',
    reorder: (name) => name === 'reorder',
    'add-more': (name, d) => name === 'add' && (d.kind === 'twist' || d.kind === 'taper'),
    toggle: (name, d) => name === 'toggle' && !d.on,
    bind: (name) => name === 'bind',
  };

  let demo = null;

  const player = window.createTutorialPlayer({
    steps: STEPS,
    // Outline the controls the lesson mentions.
    onStep: (index, step) => demo && demo.setHighlight(step.highlight),
    audioFolder: 'modifiers',
    waitsForTask: (index) => Boolean(STEPS[index].task) && !player.isDone(index),
  });
  player.complete(0);

  demo = window.createModifiersDemo(document.getElementById('modifiers-demo'), {
    onEvent(name, details) {
      STEPS.forEach((step, index) => {
        const check = step.task && TASKS[step.task];
        if (check && !player.isDone(index) && check(name, details)) {
          player.complete(index);
        }
      });
    },
  });
  demo.setHighlight(STEPS[player.current].highlight);

  document.getElementById('lesson').addEventListener('keydown', (event) => {
    if (event.target.closest('#modifiers-demo') || event.target.tagName === 'INPUT') {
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

// Generators tutorial: narrated lessons next to the Generators demo. Each lesson
// ticks itself off when the reader does its task in the demo.

(() => {
  const STEPS = window.TOUR_STEPS;

  // Which demo events complete each lesson's task.
  const TASKS = {
    boolean: (name, d) => name === 'create' && d.kind === 'boolean' && d.wrapped >= 2,
    mode: (name, d) => name === 'setting' && d.kind === 'boolean' && d.key === 'mode' && d.value !== 'union',
    bypass: (name, d) => name === 'toggle' && d.kind === 'boolean' && !d.on,
    repeat: (name, d) => name === 'create' && d.kind === 'transform' && d.parentKind === 'repeat',
    cloner: (name, d) => name === 'create' && d.kind === 'cloner' && d.wrapped >= 1,
    radial: (name, d) => name === 'setting' && d.key === 'distribution' && d.value === 'radial',
    effector: (name, d) => name === 'create' && d.kind === 'plain' && d.parentKind === 'cloner',
    color: (name, d) => name === 'setting' && ['hue', 'sat', 'light', 'opacity'].includes(d.key),
    field: (name) => name === 'field',
    random: (name, d) => name === 'create' && (d.kind === 'random' || d.kind === 'step') && d.parentKind === 'cloner',
  };

  let demo = null;

  const player = window.createTutorialPlayer({
    steps: STEPS,
    // Outline the controls the lesson mentions.
    onStep: (index, step) => demo && demo.setHighlight(step.highlight),
    audioFolder: 'generators',
    waitsForTask: (index) => Boolean(STEPS[index].task) && !player.isDone(index),
  });
  player.complete(0);

  demo = window.createGeneratorsDemo(document.getElementById('generators-demo'), {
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
    if (event.target.closest('#generators-demo') || event.target.tagName === 'INPUT') {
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

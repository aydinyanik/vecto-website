// Fields tutorial: narrated lessons next to the Fields demo. Each lesson ticks
// itself off when the reader does its task in the demo.

(() => {
  const STEPS = window.TOUR_STEPS;

  // Which demo events complete each lesson's task.
  const TASKS = {
    'bind-height': (name, d) => name === 'bind' && d.target === 'rect.height',
    move: (name) => name === 'field-move',
    'per-point': (name, d) => name === 'points' && d.mode === 'per-point',
    shape: (name) => name === 'field-shape',
    value: (name, d) => name === 'mode' && d.mode === 'value',
    heat: (name, d) => name === 'heat' && d.on,
    individual: (name, d) => name === 'clones' && d.mode !== 'same',
    random: (name, d) => name === 'kind' && d.kind === 'random',
    'bind-rounding': (name, d) => name === 'bind' && d.target === 'rounding.radius',
    'bind-glow': (name, d) => name === 'bind' && d.target === 'glow.radius',
  };

  let demo = null;

  const player = window.createTutorialPlayer({
    steps: STEPS,
    // Outline the controls the lesson mentions.
    onStep: (index, step) => demo && demo.setHighlight(step.highlight),
    audioFolder: 'fields',
    waitsForTask: (index) => Boolean(STEPS[index].task) && !player.isDone(index),
  });
  player.complete(0);

  demo = window.createFieldsDemo(document.getElementById('fields-demo'), {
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
    if (event.target.closest('#fields-demo') || event.target.tagName === 'INPUT') {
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

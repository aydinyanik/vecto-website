// Typography tutorial: narrated lessons next to the Typography demo. Each lesson
// ticks itself off when the reader does its task in the demo.

(() => {
  const STEPS = window.TOUR_STEPS;

  // Which demo events complete each lesson's task.
  const TASKS = {
    point: (name, d) => name === 'commit' && d.kind === 'point',
    font: (name, d) => name === 'param' && ['font', 'weight', 'size'].includes(d.key),
    spacing: (name, d) => name === 'param' && (d.key === 'letterSpacing' || d.key === 'lineHeight'),
    area: (name, d) => name === 'commit' && d.kind === 'area',
    reflow: (name, d) => name === 'reflow' || (name === 'param' && d.key === 'align'),
    path: (name, d) => name === 'commit' && d.kind === 'path',
    curve: (name, d) => name === 'param' && ['curveStart', 'normalOffset', 'flip'].includes(d.key),
    effector: (name) => name === 'effector',
    affect: (name, d) => name === 'param' && d.key === 'affect',
    edit: (name) => name === 'edit',
  };

  let demo = null;

  const player = window.createTutorialPlayer({
    steps: STEPS,
    // Outline the controls the lesson mentions.
    onStep: (index, step) => demo && demo.setHighlight(step.highlight),
    audioFolder: 'typography',
    waitsForTask: (index) => Boolean(STEPS[index].task) && !player.isDone(index),
  });
  player.complete(0);

  demo = window.createTypographyDemo(document.getElementById('typography-demo'), {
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
    if (event.target.closest('#typography-demo') || event.target.tagName === 'INPUT') {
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

// Drawing tools tutorial: narrated lessons next to the drawing demo. Each lesson
// ticks itself off when the reader does its task in the demo.

(() => {
  const STEPS = window.TOUR_STEPS;

  // Which demo events complete each lesson's task.
  const TASKS = {
    shape: (name) => name === 'shape',
    pen: (name, d) => name === 'pen' && d.count >= 3,
    penEdit: (name) => name === 'pen-insert' || name === 'pen-bend',
    pencil: (name) => name === 'pencil',
    node: (name) => name === 'node',
    corner: (name) => name === 'corner',
    width: (name) => name === 'width',
    builder: (name) => name === 'builder',
    blob: (name, d) => name === 'blob' && d.merged > 0,
    cut: (name) => name === 'knife' || name === 'twirl',
    blend: (name) => name === 'blend',
  };

  let demo = null;

  const player = window.createTutorialPlayer({
    steps: STEPS,
    // Outline the controls the lesson mentions.
    onStep: (index, step) => demo && demo.setHighlight(step.highlight),
    audioFolder: 'drawing',
    waitsForTask: (index) => Boolean(STEPS[index].task) && !player.isDone(index),
  });
  player.complete(0);

  demo = window.createDrawingDemo(document.getElementById('drawing-demo'), {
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
    if (event.target.closest('#drawing-demo') || event.target.tagName === 'INPUT') {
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

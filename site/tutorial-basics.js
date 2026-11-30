// Basics tutorial: narrated lessons next to the practice canvas. Each lesson
// ticks itself off when the reader does its task in the canvas.

(() => {
  const STEPS = window.TOUR_STEPS;

  // Which practice-canvas events complete each lesson's task.
  const TASKS = {
    draw: (name) => name === 'draw',
    param: (name) => name === 'param',
    'select-multi': (name, d) => name === 'select' && d.count >= 2 && ['shift', 'ctrl', 'om'].includes(d.how),
    box: (name) => name === 'box',
    copy: (name) => name === 'copy',
    resize: (name) => name === 'resize',
    sticky: (name, d) => name === 'sticky' && d.mode === 'hold',
    create: (name, d) => name === 'create' && d.mode !== 'plain',
    group: (name) => name === 'enter-group',
    color: (name) => name === 'color',
    navigate: (name) => name === 'fit' || name === 'frame',
    undo: (name) => name === 'undo',
  };

  let demo = null;

  const player = window.createTutorialPlayer({
    steps: STEPS,
    // Outline the controls the lesson mentions.
    onStep: (index, step) => demo && demo.setHighlight(step.highlight),
    audioFolder: 'basics',
    waitsForTask: (index) => Boolean(STEPS[index].task) && !player.isDone(index),
  });

  // Lessons without a task count as done once shown.
  STEPS.forEach((step, index) => {
    if (!step.task && index === 0) {
      player.complete(0);
    }
  });

  demo = window.createPracticeCanvas(document.getElementById('practice'), {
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
    if (event.target.closest('#practice') || event.target.tagName === 'INPUT') {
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

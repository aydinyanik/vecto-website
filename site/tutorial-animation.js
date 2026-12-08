// Animation basics tutorial: narrated lessons next to the Animation demo. Each
// lesson ticks itself off when the reader does its task in the demo.

(() => {
  const STEPS = window.TOUR_STEPS;

  // Which demo events complete each lesson's task.
  const TASKS = {
    setkey: (name) => name === 'key',
    motion: (name, d) => name === 'key' && (d.prop === 'x' || d.prop === 'y') && d.distinct >= 2,
    // Space, and at least one of Shift+Space, Ctrl+Space or Ctrl+Shift+Space.
    play: (name, d) => name === 'play' && d.keys > 0 && d.used.includes('play') && d.used.length > 1,
    step: (name) => name === 'step',
    altkey: (name, d) => name === 'key' && d.prop === 'opacity',
    autokey: (name, d) => name === 'change' && d.auto && d.keyed && !d.wasAnimated,
    retime: (name) => name === 'retime',
    curves: (name, d) => name === 'view' && d.view === 'curves',
    interp: (name, d) => name === 'interp' && d.interp !== 'ease',
    ease: (name, d) => (name === 'interp' && d.interp === 'ease') || name === 'tangent',
    delete: (name) => name === 'delete',
  };

  let demo = null;

  const player = window.createTutorialPlayer({
    steps: STEPS,
    // Outline the controls the lesson mentions.
    onStep: (index, step) => demo && demo.setHighlight(step.highlight),
    audioFolder: 'animation',
    waitsForTask: (index) => Boolean(STEPS[index].task) && !player.isDone(index),
  });
  player.complete(0);

  demo = window.createAnimationDemo(document.getElementById('animation-demo'), {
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
    if (event.target.closest('#animation-demo') || event.target.tagName === 'INPUT') {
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

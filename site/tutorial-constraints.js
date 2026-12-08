// Constraints tutorial: narrated lessons next to the Constraints demo. Each
// lesson ticks itself off when the reader does its task in the demo.

(() => {
  const STEPS = window.TOUR_STEPS;
  const drives = (d, kinds) => Boolean(d.driven) && d.driven.some((k) => kinds.includes(k));
  const follows = (kinds) => (name, d) => (name === 'move' || name === 'play') && drives(d, kinds);

  // Which demo events complete each lesson's task.
  const TASKS = {
    addaim: (name, d) => name === 'add' && d.kind === 'aim',
    aimfollow: follows(['aim']),
    axis: (name, d) => name === 'axis' && d.axis !== '+X',
    transformfollow: follows(['transform', 'parent']),
    offset: (name) => name === 'offset',
    strength: (name, d) => name === 'strength' || (name === 'channel' && !d.on),
    weights: (name, d) => (name === 'weight' && d.targets >= 2) || (name === 'pin' && d.targets >= 2),
    reorder: (name) => name === 'reorder',
    spring: follows(['spring', 'delay']),
    ik: (name, d) => name === 'move' && drives(d, ['ik']),
    bake: (name) => name === 'bake',
  };

  let demo = null;

  const player = window.createTutorialPlayer({
    steps: STEPS,
    // Outline the controls the lesson mentions.
    onStep: (index, step) => demo && demo.setHighlight(step.highlight),
    audioFolder: 'constraints',
    waitsForTask: (index) => Boolean(STEPS[index].task) && !player.isDone(index),
  });
  player.complete(0);

  demo = window.createConstraintsDemo(document.getElementById('constraints-demo'), {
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
    if (event.target.closest('#constraints-demo') || event.target.tagName === 'INPUT') {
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

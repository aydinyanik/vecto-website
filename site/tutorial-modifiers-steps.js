// Modifiers tutorial lessons: the on-screen captions and the narration script.
// Each lesson's recorded voice lives in assets/audio/modifiers/NN.mp3 (NN = step number).
// After changing a title or text, regenerate the audio with scenes/tools/tts/narrate.py.
//
// task: what the reader does in the demo to tick the lesson off (see TASKS in
// tutorial-modifiers.js). highlight: CSS selectors of the controls the lesson mentions.

window.TOUR_STEPS = [
  {
    title: 'What is a modifier?',
    text: 'A modifier changes the shape of the objects it holds, without touching them. Let’s see what we ' +
      'can do when we modify our logo with modifiers, and how the order of operations works.',
  },
  {
    title: 'Add a Wave',
    highlight: ['[data-add="wave"]', '[data-sel="text"]'],
    task: 'add-wave',
    text: 'With the text selected, click Wave. Like every modifier, a plain click wraps the selection: in the ' +
      'Object Manager the text now sits inside the Wave.',
    tip: 'Hold Shift as you click to put the modifier inside the text instead. It then changes the object it sits in.',
  },
  {
    title: 'Shape the wave',
    highlight: ['.fd-num[data-target$=".amplitude"]', '.fd-num[data-target$=".frequency"]', '.fd-num[data-target$=".phase"]'],
    task: 'wave-param',
    text: 'Scrub Amplitude for the height of the waves and Frequency for how many there are. Phase slides the ' +
      'waves along. Animate it, and the text ripples.',
  },
  {
    title: 'Add a Bend',
    highlight: ['[data-add="bend"]', '.fd-num[data-target$=".strength"]'],
    task: 'add-bend',
    text: 'Click Bend. The Wave is still selected, so the Bend wraps the Wave. Its Strength, in degrees, curls ' +
      'everything inside it into an arc.',
  },
  {
    title: 'Order matters',
    highlight: ['.md-move'],
    task: 'reorder',
    text: 'Modifiers work from the inside out: the one closest to the text goes first. Right now the text is ' +
      'waved, then bent. Move the Bend down, inside the Wave, and the text is bent first, then waved: the ' +
      'waves now run straight up and down across the arc. In Vecto you drag modifiers in the Object Manager. ' +
      'Here, use the arrows.',
  },
  {
    title: 'Twist and Taper',
    highlight: ['[data-add="twist"]', '[data-add="taper"]'],
    task: 'add-more',
    text: 'Add a Twist to turn the outline around its length, or a Taper to narrow one end. Each modifier you ' +
      'add wraps the selection, so the stack keeps growing.',
  },
  {
    title: 'Switch a modifier off',
    highlight: ['.md-on'],
    task: 'toggle',
    text: 'Uncheck a modifier in the Object Manager to switch it off. Nothing is lost: the text underneath was ' +
      'never changed, so switching the modifier back on brings the effect back.',
  },
  {
    title: 'Limit it with a Field',
    highlight: ['.fd-tab[data-tab="fields"]', '[data-fieldbtn]'],
    task: 'bind',
    text: 'You know Fields from the last tutorial. Select a modifier, open its Fields tab and click the Field ' +
      'button in Deformation. Deformers read the Field at every point, so the effect fades in across the text, ' +
      'from nothing to full strength.',
  },
];

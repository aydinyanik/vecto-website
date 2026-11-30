// Generators tutorial lessons: the on-screen captions and the narration script.
// Each lesson's recorded voice lives in assets/audio/generators/NN.mp3 (NN = step number).
// After changing a title or text, regenerate the audio with scenes/tools/tts/narrate.py.
//
// task: what the reader does in the demo to tick the lesson off (see TASKS in
// tutorial-generators.js). highlight: CSS selectors of the controls the lesson mentions.
// The demo starts with Circle n1, Rectangle n2, Star n3 and Pentagon n4.

window.TOUR_STEPS = [
  {
    title: 'What is a generator?',
    text: 'A generator makes new shapes out of the objects inside it. Those objects stay editable, and when you ' +
      'switch the generator off, you see them again. Let’s look at three generators: Live Boolean, Repeat ' +
      'and the Cloner, and at Effectors, which change every copy a Cloner makes.',
  },
  {
    title: 'Live Boolean',
    highlight: ['[data-sel="n1"]', '[data-sel="n2"]', '[data-add="boolean"]'],
    task: 'boolean',
    text: 'Select the Circle and the Rectangle: click one in the Object Manager, then Shift-click the other. ' +
      'Now click Live Boolean. It wraps both and joins them into one shape.',
  },
  {
    title: 'Boolean modes',
    highlight: ['.fd-select:has([data-key="mode"])', '.md-move'],
    task: 'mode',
    text: 'Change the Boolean Mode. Difference takes the first child and cuts the others out of it, so the ' +
      'order of the children matters: use the arrows to swap them. Intersection keeps only the overlap, and ' +
      'Exclude keeps everything except the overlap.',
  },
  {
    title: 'Still editable',
    highlight: ['[data-kind="boolean"] .md-on'],
    task: 'bypass',
    text: 'The Circle and the Rectangle are still there, inside the Live Boolean. Select one and scrub its ' +
      'position, and the result follows. Uncheck the Live Boolean to switch it off, and you see both shapes ' +
      'again.',
  },
  {
    title: 'Repeat',
    highlight: ['[data-sel="n3"]', '[data-add="repeat"]', '[data-add="transform"]'],
    task: 'repeat',
    text: 'Repeat runs the modifiers placed directly under it several times, like a loop. Select the Star and ' +
      'click Repeat. Then, with Repeat selected, hold Shift and click Transform: it goes inside Repeat, next to ' +
      'the Star, and runs once per iteration. A plain click would wrap Repeat instead. With Accumulate, each ' +
      'iteration builds on the last, so the Star spirals away.',
    tip: 'Try Iterations and Keep on Repeat, and Rotation and Scale on the Transform.',
  },
  {
    title: 'Cloner',
    highlight: ['[data-sel="n4"]', '[data-add="cloner"]'],
    task: 'cloner',
    text: 'Select the Pentagon and click Cloner. A new Cloner lays out five copies in a row, fifty pixels apart. ' +
      'Scrub Count X, Count Y and the Spacing to make a grid.',
    tip: 'Put several objects inside one Cloner and it uses them in turn.',
  },
  {
    title: 'Radial',
    highlight: ['.fd-select:has([data-key="distribution"])'],
    task: 'radial',
    text: 'Set Distribution to Radial. Now the copies sit around a circle, set by Count and Radius.',
  },
  {
    title: 'Effectors',
    highlight: ['[data-kind="cloner"]', '[data-add="plain"]'],
    task: 'effector',
    text: 'Effectors change every copy a Cloner makes. With the Cloner selected, click Plain. ' +
      'The Effector goes inside the Cloner and is assigned to it. By default it moves every copy up fifty ' +
      'pixels. Try its Rotation Offset and Scale Offset too.',
  },
  {
    title: 'Color and opacity',
    highlight: ['.fd-num[data-key="hue"]', '.fd-num[data-key="sat"]', '.fd-num[data-key="light"]', '.fd-num[data-key="opacity"]'],
    task: 'color',
    text: 'Effectors change more than position. Scroll down to the Color outputs and scrub Hue, Saturation, ' +
      'Lightness and Opacity. Every copy changes color and fades together, and with a Field or a Random ' +
      'Effector, each copy gets its own amount.',
  },
  {
    title: 'Effectors and Fields',
    highlight: ['.fd-tab[data-tab="fields"]', '[data-field-assign]'],
    task: 'field',
    text: 'Like a modifier, an Effector has a Fields tab. Open the Plain Effector’s Fields tab and click ' +
      'Create and Assign. Now it acts only where the Linear Field is strong, so the copies rise one after ' +
      'another as the Field moves.',
  },
  {
    title: 'Random and Step',
    highlight: ['[data-kind="cloner"]', '.fd-tab[data-tab="effectors"]', '[data-create-assign]'],
    task: 'random',
    text: 'Select the Cloner and open its Effectors tab. Use Create and Assign to add a Random Effector: every ' +
      'copy gets its own offset, rotation and scale, set by its Seed, and with Speed above zero the values keep ' +
      'drifting. A Step Effector grows from Start to End across the copies, in order: here the hue shifts and ' +
      'the copies get bigger from the first to the last. With Animate on, its End plays like a keyframed value, ' +
      'so the ramp grows and shrinks. Each Effector has its own Strength here.',
  },
];

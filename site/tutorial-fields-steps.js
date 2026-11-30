// Fields tutorial lessons: the on-screen captions and the narration script.
// Each lesson's recorded voice lives in assets/audio/fields/NN.mp3 (NN = step number).
// After changing a title or text, regenerate the audio with scenes/tools/tts/narrate.py.
//
// task: what the reader does in the demo to tick the lesson off (see TASKS in
// tutorial-fields.js). Lessons without a task just play through.
// highlight: CSS selectors of the demo controls the lesson talks about.

window.TOUR_STEPS = [
  {
    title: 'What is a Field?',
    text: 'A Field is a value from zero to one hundred percent that changes across the canvas, from item to ' +
      'item, or over time. Connect it to a number, and that number follows the Field. Click inside the demo ' +
      'first so your keyboard shortcuts work there. Each lesson waits until you have tried it.',
  },
  {
    title: 'Drive the height',
    highlight: ['[data-fieldbtn="rect.height"]'],
    task: 'bind-height',
    text: 'Every number a Field can drive has a small Field button at its right edge. Click the one inside ' +
      'Height. Vecto creates a Linear Field and connects it. A new Field layer starts as a Mask: it scales ' +
      'the Height you set, so one hundred percent is the full height.',
  },
  {
    title: 'Move the Field',
    highlight: ['[data-drag="move"]'],
    task: 'move',
    text: 'A Linear Field ramps from zero on one side to one hundred percent on the other. Drag its round ' +
      'handle across the Rectangle. The whole Rectangle grows and shrinks, because it reads the Field once, ' +
      'at its origin.',
  },
  {
    title: 'Per Point',
    highlight: ['.fd-tab[data-tab="fields"]', '.fd-select:has([data-select="points:rect.height"])'],
    task: 'per-point',
    text: 'Open the Rectangle’s Fields tab. It lists every Field layer that drives the Rectangle. Set ' +
      'Points to Per Point. Now every corner reads the Field on its own, so the edges slope where the Field ' +
      'changes. Whole Object reads the Field once for the whole shape.',
  },
  {
    title: 'Shape the Field',
    highlight: ['[data-sel="field"]', '[data-drag="left"]', '[data-drag="right"]', '.fd-num[data-target="field.width"]',
      '.fd-tab[data-tab="remap"]', '.fd-check'],
    task: 'shape',
    text: 'Select the Linear Field in the Object Manager. Scrub its Width, or drag a square handle on the ' +
      'canvas, to make the ramp softer or steeper. The Field’s Remap tab has Invert, which swaps the ' +
      'zero and the one hundred percent side.',
  },
  {
    title: 'Mask or Value',
    highlight: ['[data-sel="rect"]', '.fd-tab[data-tab="fields"]', '.fd-select:has([data-select="mode:rect.height"])',
      '.fd-select:has([data-select="blend:rect.height"])', '.fd-num[data-target="layer:rect.height:from"]',
      '.fd-num[data-target="layer:rect.height:to"]'],
    task: 'value',
    text: 'So far the layer is a Mask: it scales the Height. Select the Rectangle, and in its Fields tab switch ' +
      'Mode to Value. A Value layer turns the Field into a number between From and To, and combines it with ' +
      'the Height using math: Add, Subtract, Multiply, Divide, Replace, Min or Max. With Add, the Field adds ' +
      'up to the To amount on top of the Height.',
  },
  {
    title: 'See the Field',
    highlight: ['.fd-heat'],
    task: 'heat',
    text: 'Press Q to show the Field Heat Map of the selected Field. It is clear where the Field is zero and ' +
      'red where it is at full strength. You also find it under View, Guides, Field Heat Map.',
  },
  {
    title: 'A bar chart with clones',
    highlight: ['[data-add="cloner"]:not(:disabled)', '[data-sel="rect"]', '.fd-tab[data-tab="fields"]',
      '.fd-select:has([data-select="clones:rect.height"])'],
    task: 'individual',
    text: 'Click Cloner to wrap the Rectangle and repeat it. At first every copy looks the same, because each ' +
      'clone reads the Field where the original sits. Select the Rectangle again, and in its Fields tab set ' +
      'Clones to Individual. Now every copy reads the Field at its own position, and you get a bar chart.',
  },
  {
    title: 'Random heights',
    highlight: ['[data-sel="field"]', '.fd-select:has([data-select="kind"])', '.fd-num[data-target="field.seed"]'],
    task: 'random',
    text: 'Select the Field and use a Random Field instead. It gives every item its own value, so each bar ' +
      'gets a different height, no matter where it sits. Change the Seed to get another set of values.',
  },
  {
    title: 'Drive a modifier',
    highlight: ['[data-add="rounding"]:not(:disabled)', '.fd-row-field', '.fd-num[data-target="rounding.radius"]',
      '.fd-tab[data-tab="fields"]', '.fd-select:has([data-select="clones:rounding.radius"])'],
    task: 'bind-rounding',
    text: 'Fields drive more than shape settings. Click Rounding to round the corners. Rounding is selected ' +
      'now, so drag the Field from the Object Manager onto its Radius. Then open Rounding’s Fields tab ' +
      'and set Clones to Individual, so every bar gets its own rounding.',
  },
  {
    title: 'Drive an FX',
    highlight: ['[data-add="glow"]:not(:disabled)', '.fd-row-field', '.fd-num[data-target="glow.radius"]'],
    task: 'bind-glow',
    text: 'FX numbers work the same way. Add an Outer Glow and drag the Field onto its Radius. One Field now ' +
      'drives the height, the rounding and the glow. Move it, and everything follows.',
  },
];

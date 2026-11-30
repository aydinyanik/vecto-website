// Typography tutorial lessons: the on-screen captions and the narration script.
// Each lesson's recorded voice lives in assets/audio/typography/NN.mp3 (NN = step number).
// After changing a title or text, regenerate the audio with scenes/tools/tts/narrate.py.
//
// task: what the reader does in the demo to tick the lesson off (see TASKS in
// tutorial-typography.js). highlight: CSS selectors of the controls the lesson mentions.
// The demo starts with an empty canvas and one Curve.

window.TOUR_STEPS = [
  {
    title: 'Text in Vecto',
    highlight: ['[data-tool="text"]', '[data-tool="curvetext"]'],
    text: 'Text in Vecto stays text. You can restyle it, wrap it, put it on a curve and animate it letter by ' +
      'letter, and it is still editable at every step. Two tools do the typing: Text, and Artistic Text on ' +
      'Curve. Click inside the demo so your keyboard shortcuts work there.',
  },
  {
    title: 'Point text',
    highlight: ['[data-tool="text"]'],
    task: 'point',
    text: 'Press T for the Text tool and click on the canvas. Type a word, then press Control Enter to finish. ' +
      'A click makes point text: one line that grows as you type.',
    tip: 'Escape cancels the edit. An empty text is removed.',
  },
  {
    title: 'Font, Weight and Size',
    highlight: ['[data-target="font"]', '.fd-num[data-target="weight"]', '.fd-num[data-target="size"]'],
    task: 'font',
    text: 'With the text selected, its Attributes show the Font group. Pick another Font, and scrub Weight and ' +
      'Size. Variable fonts change weight smoothly.',
    tip: 'In Vecto, View, Font Manager browses and installs fonts from Fontsource, Google Fonts and your own folders.',
  },
  {
    title: 'Spacing',
    highlight: ['.fd-num[data-target="letterSpacing"]', '.fd-num[data-target="lineHeight"]'],
    task: 'spacing',
    text: 'Letter spacing opens up or tightens every gap between the letters. Line height sets the distance ' +
      'between lines, as a multiple of the size. To see it work, double-click the text, press Enter and type ' +
      'a second line.',
  },
  {
    title: 'Area text',
    highlight: ['[data-tool="text"]'],
    task: 'area',
    text: 'Now drag with the Text tool to draw a frame, and type a sentence. A drag makes area text: it wraps ' +
      'at the edge of the frame. Finish with Control Enter.',
  },
  {
    title: 'Reflow and align',
    highlight: ['.td-width', '[data-target="align"]'],
    task: 'reflow',
    text: 'Drag the handle on the right edge of the frame. Resizing a frame reflows the text instead of ' +
      'stretching it. Then try the Alignment buttons: left, center and right.',
  },
  {
    title: 'Text on a curve',
    highlight: ['[data-tool="curvetext"]', '.td-curve'],
    task: 'path',
    text: 'Press Shift T for Artistic Text on Curve and click the curve. Type along it and finish with ' +
      'Control Enter. The text follows the curve, and stays linked to it.',
    tip: 'In Vecto you can also drag along a curve to set where the text starts and ends, and drag the bookend handles later.',
  },
  {
    title: 'Curve settings',
    highlight: ['.fd-tab[data-tab="curve"]', '.fd-num[data-target="curveStart"]', '.fd-num[data-target="normalOffset"]', '[data-target="flip"]'],
    task: 'curve',
    text: 'Path text has a Curve tab. Curve Start slides the text along the curve. Normal Offset lifts it ' +
      'off the line, and Flip Direction runs it the other way, under the curve.',
    tip: 'Deform Text, in Vecto, bends each letter along the curve instead of only turning it.',
  },
  {
    title: 'Type it on',
    highlight: ['[data-add="effector"]'],
    task: 'effector',
    text: 'Select one of your texts and click Text Effector. It lands in the text’s Effectors tab. Its Reveal ' +
      'shows the text up to Progress, and the Caret follows the last letter, like typing. In Vecto you key ' +
      'Progress from zero to one hundred percent. Here, Animate plays it.',
  },
  {
    title: 'Characters, words or lines',
    highlight: ['[data-target="affect"]'],
    task: 'affect',
    text: 'In the Effectors tab, Affect sets what the effector works on: Characters, Words or Lines. Switch it ' +
      'to Words, and the text appears a word at a time.',
    tip: 'Any effector works on text this way, so a Random or Noise effector can scatter the letters too.',
  },
  {
    title: 'Still text',
    task: 'edit',
    text: 'Double-click the animated text and change a word. The reveal follows the new text, because ' +
      'nothing was baked. When you really need outlines, Edit, Convert to Curves turns text into curves, ' +
      'but then it is no longer text.',
    tip: 'Convert Glyphs to Curves makes one curve per letter, named after its character.',
  },
];

// Effects and compositing tutorial lessons: the on-screen captions and the narration script.
// Each lesson's recorded voice lives in assets/audio/effects/NN.mp3 (NN = step number).
// After changing a title or text, regenerate the audio with scenes/tools/tts/narrate.py.
//
// task: what the reader does in the demo to tick the lesson off (see TASKS in
// tutorial-effects.js). highlight: CSS selectors of the controls the lesson mentions.
// object: which object the demo shows ('star' unless set). The Star lessons come first,
// then the demo hides the Star and shows the word POP. Neither starts with FX.

window.TOUR_STEPS = [
  {
    title: 'FX in Vecto',
    highlight: ['.xd-menu-btn'],
    text: 'FX are live raster effects, like shadows, blurs and color changes. Vecto draws the object first, then ' +
      'runs its FX on the picture, so the shape itself never changes. FX live on a Style tag. You add them from ' +
      'Create, FX, from Add FX in the Appearance stack, or from the plus Effect row in the Object Manager. In this ' +
      'demo, the FX button stands in for that menu.',
    tip: 'Hold the compare button to see the objects without their FX.',
  },
  {
    title: 'Add a Drop Shadow',
    highlight: ['[data-obj-row="star"]', '.xd-menu-btn'],
    task: 'addshadow',
    text: 'Select the Star, open FX and choose Drop Shadow. Because the Star had no FX yet, Vecto adds a Style tag ' +
      'to hold them, with the Drop Shadow as its first row. Drag Offset X, Offset Y and Radius sideways to move ' +
      'and soften the shadow.',
  },
  {
    title: 'Add a Stroke',
    highlight: ['[data-row-type="shadow"]', '.xd-menu-btn'],
    task: 'addstroke',
    text: 'Vecto has no separate outline effect. Stroke draws a band around the edge of whatever it gets. With ' +
      'the Drop Shadow selected, add a Stroke. A new FX goes right after the selected one, so the Stroke runs ' +
      'second. It outlines the Star and its shadow together, as one shape.',
  },
  {
    title: 'Order of operations',
    highlight: ['[data-row-type="stroke"]', '[data-row-type="shadow"]'],
    task: 'reorder',
    text: 'FX run from top to bottom. Each one works on the result of everything above it, and its own result ' +
      'is what the next FX gets. Drag the Stroke row above the Drop Shadow. Now the Stroke outlines only the ' +
      'Star, and the shadow is cast by the outlined Star.',
    tip: 'In Vecto, Alt-drag an FX row to copy it.',
  },
  {
    title: 'Compositing',
    highlight: ['.xd-tab-comp', '[data-field="opacity"]', '[data-setting="blend"]', '.xd-dot'],
    task: 'compositing',
    text: 'Select an FX and open its Compositing tab. Enabled bypasses the FX. You can also click the dot on its ' +
      'row. Opacity mixes the FX result with its input, which is the picture before this FX. Blending mode picks ' +
      'how the result combines with that input. Each FX does this before the next one runs.',
    tip: 'A Drop Shadow starts out with Multiply, so it darkens what is behind it.',
  },
  {
    title: 'Add a Gaussian Blur',
    highlight: ['[data-style-row="star"]', '.xd-menu-btn'],
    task: 'addblur',
    text: 'Select the Star\'s Style row and add a Gaussian Blur. With the Style row selected, the new FX goes at ' +
      'the end of the stack. The Blur gets everything above it, so the Star, its Stroke and its shadow all go ' +
      'soft together.',
  },
  {
    title: 'Branch with an FX Group',
    highlight: ['[data-row-type="blur"]', '.xd-menu-btn', '[data-setting="input"]'],
    task: 'groupblur',
    text: 'Select the Gaussian Blur and choose FX Group. The group wraps the Blur. A group is a branch. It runs ' +
      'its FX on its own Input, then combines the result with the stack. Input starts at Parent input, which at ' +
      'the top of the stack is the object before any FX. So the branch blurs the plain Star, and Composite ' +
      'branch lays that soft copy over the sharp result.',
    tip: 'Set the group\'s Blending mode to Multiply or lower its Opacity for a soft-focus look.',
  },
  {
    title: 'Input and Composition',
    highlight: ['[data-setting="input"]', '[data-setting="composition"]'],
    task: 'groupsetting',
    text: 'Set Input to Previous result. Now the group gets the combined picture, Stroke and shadow included, ' +
      'just like an ungrouped FX. Object original always reads the object before any FX, even inside nested ' +
      'groups. Then try Composition, Replace slash process. Instead of laying the branch on top, it swaps the ' +
      'source for the group\'s result. The Stroke and shadow above were part of that source, so they go too.',
    tip: 'To keep a shadow while the source is replaced, put the Drop Shadow in its own Composite branch group and set its Output to Effect only.',
  },
  {
    title: 'Add a Transform',
    object: 'pop',
    highlight: ['[data-obj-row="pop"]', '.xd-menu-btn', '[data-field="s.rot"]', '[data-field="s.scale"]'],
    task: 'transform',
    text: 'Now the Star makes way for the word POP. With POP selected, open FX and choose Transform. Drag ' +
      'Rotation to 35 degrees and Scale X to 150 percent. Link Scale is on, so the height follows. ' +
      'The Transform FX turns and scales the picture around the center of POP\'s text frame. ' +
      'The text itself stays as it was.',
  },
  {
    title: 'Repeat a group',
    object: 'pop',
    highlight: ['[data-row-type="transform"]', '.xd-menu-btn', '[data-field="s.iterations"]', '[data-setting="mode"]', '[data-setting="keep"]'],
    task: 'repeat',
    text: 'With the Transform selected, choose FX Group. In the group\'s Repeat settings, drag Iterations to 6, ' +
      'set Each Pass Starts From to From Source, and set Keep to All Passes. The group now runs six passes. ' +
      'Each one starts from the word, and the group keeps all six. Every pass gets the same Transform, so all ' +
      'six land in the same spot, and it still looks like one word.',
    tip: 'FX that look at other frames, like Echo and Motion Blur, can\'t repeat. Vecto bypasses them inside a repeating group and strikes them through.',
  },
  {
    title: 'An Index Field per pass',
    object: 'pop',
    highlight: ['[data-row-type="transform"]', '[data-fieldbtn="rot"]', '[data-fieldbtn="scale"]'],
    task: 'transformfield',
    text: 'Select the Transform and click the Field buttons next to Rotation and Scale X. Each adds an Index ' +
      'Field, which gives every pass its own share of the setting. The first pass gets none of it, so the word ' +
      'in front stays as it is. The last pass gets all of it: 35 degrees and 150 percent. The passes in between ' +
      'step evenly, 7 degrees and 10 percent at a time. Draw Order is Last Behind, so each copy goes behind ' +
      'the one before.',
  },
  {
    title: 'Add Hue / Saturation / Luminance',
    object: 'pop',
    highlight: ['[data-row-type="transform"]', '.xd-menu-btn', '[data-field="s.hue"]'],
    task: 'addhsl',
    text: 'With the Transform selected, add Hue, Saturation, Luminance. It lands right after the Transform, ' +
      'inside the group, so it runs in every pass. Drag Hue sideways. Every pass gets the same shift, so all ' +
      'the copies, and the word in front, change color together.',
  },
  {
    title: 'A new hue for every pass',
    object: 'pop',
    highlight: ['[data-fieldbtn="hue"]'],
    task: 'huefield',
    text: 'Now click the Field button next to Hue. Like Rotation and Scale X, Hue now grows from nothing on the ' +
      'first pass to the full shift on the last. The word in front keeps its own color, and each copy behind ' +
      'it takes one more step around the color wheel.',
    tip: 'In Vecto, a repeating group can hold Steps that take turns: with three Steps, the first runs passes one, four and seven.',
  },
  {
    title: 'Blur after the loop',
    object: 'pop',
    highlight: ['[data-style-row="pop"]', '.xd-menu-btn'],
    task: 'popblur',
    text: 'Select POP\'s Style row and add a Gaussian Blur. It goes at the end of the stack, outside the group, ' +
      'so it runs once, after all the passes. It blurs the whole fan.',
  },
  {
    title: 'FX Reference',
    object: 'pop',
    highlight: ['[data-style-row="pop"]', '.xd-menu-btn', '[data-setting="source"]'],
    task: 'reference',
    text: 'Select the Style row again and add FX Reference. Set its Source to the FX Group. A reference brings ' +
      'in the output of another FX or group, as it was before any later FX. So the sharp fan comes back on top ' +
      'of the blurred one, and you get a glow. The reference has its own Blending mode and Opacity. Try Screen, ' +
      'or lower the Opacity.',
    tip: 'In Vecto, a reference can also point at FX on other objects. Feedback loops are refused.',
  },
];

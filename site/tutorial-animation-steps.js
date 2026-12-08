// Animation basics tutorial lessons: the on-screen captions and the narration script.
// Each lesson's recorded voice lives in assets/audio/animation/NN.mp3 (NN = step number).
// After changing a title or text, regenerate the audio with scenes/tools/tts/narrate.py.
//
// task: what the reader does in the demo to tick the lesson off (see TASKS in
// tutorial-animation.js). highlight: CSS selectors of the controls the lesson mentions.
// The demo starts with one Circle, no keys and the timeline open on the Dope Sheet.

window.TOUR_STEPS = [
  {
    title: 'Animation in Vecto',
    highlight: ['.ad-timeline'],
    text: 'In Vecto you can animate almost any value: numbers, switches, modes and colors. A key stores a ' +
      'value at a frame, and Vecto fills in every frame between the keys. In the app, View, Animation Mode ' +
      'adds the timeline. Here it is already open. Click inside the demo so your shortcuts work there.',
    tip: 'Time is counted in frames. A new document runs at 30 frames per second.',
  },
  {
    title: 'Your first key',
    highlight: ['[data-action="setkey"]', '.ad-prs'],
    task: 'setkey',
    text: 'The playhead is at frame zero. With the circle selected, click Set Key. It keys the groups ' +
      'checked beside it: P for Position, R for Rotation and S for Scale. Diamonds appear in the Dope Sheet, ' +
      'and the keyed values get an orange frame in Attributes.',
  },
  {
    title: 'A second key',
    highlight: ['.ad-ruler', '.ad-obj'],
    task: 'motion',
    text: 'Drag in the ruler to move the playhead to frame sixty. Then drag the circle to another spot. ' +
      'Position already has keys, so Vecto keys the move at the current frame, even with Auto Key off. ' +
      'The dotted line on the canvas is the motion path.',
    tip: 'A filled orange frame in Attributes means a key sits on this frame; an outline means the value is animated.',
  },
  {
    title: 'Play it with Space',
    highlight: ['.ad-spacekeys', '[data-transport="play"]'],
    task: 'play',
    text: 'Space is the key you will press most. Press Space to play, and Space again to pause. Add Shift ' +
      'to play in reverse. Control Space plays to the next key and stops there, and Control Shift Space ' +
      'plays back to the previous key. Try Space, then at least one of the others.',
    tip: 'Hold Space instead of tapping it to preview: when you let go, the playhead jumps back to where it started.',
  },
  {
    title: 'Step through time',
    highlight: ['[data-transport="prev"]', '[data-transport="next"]', '[data-transport="prevkey"]', '[data-transport="nextkey"]'],
    task: 'step',
    text: 'To look at single frames, Page Up and Page Down step one frame, and Shift with them steps ten. ' +
      'J and K jump to the previous and next key. Loop playback is on, so plain Space repeats until you stop it.',
  },
  {
    title: 'Key one value',
    highlight: ['.fd-num[data-target="opacity"]'],
    task: 'altkey',
    text: 'Set Key covers Position, Rotation and Scale. To key any other value, Alt-click it in Attributes. ' +
      'Alt-click Opacity now. Right-click a value for its Animation menu: Set Keyframe, Clear Keyframe at ' +
      'Current Frame, and Show in F-Curve.',
  },
  {
    title: 'Auto Key',
    highlight: ['.ad-autokey', '.fd-num[data-target="stroke"]'],
    task: 'autokey',
    text: 'Turn on Auto Key, or press Alt Shift K. The canvas gets a red dashed border. Now scrub Stroke Width ' +
      'sideways. It had no keys, and with Auto Key on, the edit starts a track with a key at the current frame. ' +
      'Turn Auto Key off again when you are done, so stray edits do not get keyed.',
    tip: 'Without Auto Key, editing a value that has no keys changes it at every frame. Values that already have keys are keyed either way.',
  },
  {
    title: 'Retime in the Dope Sheet',
    highlight: ['.ad-view[data-view="dope"]', '.ad-graph'],
    task: 'retime',
    text: 'Each row of the Dope Sheet is one animated value, and the top row sums up the whole circle. ' +
      'Drag a key sideways to change when it happens. Drag a key in the top row to move every key on that ' +
      'frame. Shift-click adds keys to the selection, and the arrow keys nudge them one frame.',
    tip: 'Control-click an empty spot on a row to add a key there.',
  },
  {
    title: 'F-curves',
    highlight: ['.ad-view[data-view="curves"]'],
    task: 'curves',
    text: 'Switch to F-curves, or press Shift F3. Each curve is one value over time: where it is steep, the ' +
      'value changes fast, and where it is flat, it holds still. Pick a value in the list on the left to ' +
      'see its curve.',
  },
  {
    title: 'Spline, Linear and Step',
    highlight: ['.ad-interp'],
    task: 'interp',
    text: 'Click a key on the curve and try the interpolation buttons. Spline, the default, flows smoothly ' +
      'through the keys. Linear moves at an even speed. Step holds the value, then jumps at the next key, ' +
      'which suits blinks and snappy poses.',
  },
  {
    title: 'Easing',
    highlight: ['[data-action="flat"]', '.ad-tangent-handle'],
    task: 'ease',
    text: 'A selected Spline key shows tangent handles. Drag a handle to shape how the motion leaves and ' +
      'arrives. Easy Ease, or F9, flattens the tangents, so the motion slows into the key and out of it. ' +
      'You can also drag a key up or down to change its value.',
    tip: 'In Vecto, Shift F9 eases in only, and Control Shift F9 eases out only.',
  },
  {
    title: 'Delete keys',
    highlight: ['[data-action="delete"]'],
    task: 'delete',
    text: 'Select a key and press Delete. When the last key of a value goes, the value keeps what it had ' +
      'there. To remove every key of a value at once, right-click it and choose Clear Animation Track.',
    tip: 'Before the first key and after the last, a value holds still. In Vecto, the Animation Track settings can repeat or oscillate it instead.',
  },
];

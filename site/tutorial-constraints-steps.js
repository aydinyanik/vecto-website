// Constraints tutorial lessons: the on-screen captions and the narration script.
// Each lesson's recorded voice lives in assets/audio/constraints/NN.mp3 (NN = step number).
// After changing a title or text, regenerate the audio with scenes/tools/tts/narrate.py.
//
// task: what the reader does in the demo to tick the lesson off (see TASKS in
// tutorial-constraints.js). highlight: CSS selectors of the controls the lesson mentions.
// The demo starts with an animated Star, a Null, an Arrow, a Box, a Follower,
// a two-Bone arm and a Hand, and no constraints.

window.TOUR_STEPS = [
  {
    title: 'Constraints in Vecto',
    highlight: ['.cd-menu-btn'],
    text: 'A constraint is a tag that makes one object follow another. In Vecto you add one from Create, Tags, ' +
      'Constraints, or by right-clicking an object on the canvas or in the Object Manager. In this demo, the ' +
      'Constraints button stands in for that menu. Constraints never overwrite your keys. They start from the ' +
      'object\'s own animation and blend on top of it.',
    tip: 'Tags show up as rows under their object in the Object Manager. Each row has its own on and off switch.',
  },
  {
    title: 'Add an Aim tag',
    highlight: ['[data-sel="arrow"]', '.cd-menu-btn'],
    task: 'addaim',
    text: 'Select the Arrow, open Constraints and choose Aim. Vecto adds the tag at the bottom of the Arrow\'s ' +
      'stack and selects it, so its settings show in Attributes. A new tag starts with one empty target, so ' +
      'nothing moves yet.',
  },
  {
    title: 'Pick a target',
    highlight: ['.cd-target-field', '[data-sel="star"]'],
    task: 'aimfollow',
    text: 'Click the eyedropper next to Target 1, then click the Star. You can also drag the Star\'s row from the ' +
      'Object Manager onto the field. Now drag the Star around. The Arrow turns to face it. While the Arrow or its ' +
      'tag is selected, a line runs from the Arrow to its target.',
    tip: 'In Vecto, the plus button next to a target field creates a new Null for you to use as the target.',
  },
  {
    title: 'Choose the axis',
    highlight: ['[data-setting="axis"]'],
    task: 'axis',
    text: 'Aim only turns the object. Axis picks which side of the artwork points at the target. The Arrow is ' +
      'drawn along plus X, which is the default. Pick minus X or one of the Y axes, and the Arrow turns its back ' +
      'or its side to the Star.',
  },
  {
    title: 'Follow with Transform',
    highlight: ['[data-sel="box"]', '.cd-play'],
    task: 'transformfollow',
    text: 'Select the Box, add a Transform constraint and pick the Star as its target. The Box stays where it is, ' +
      'because Vecto stores the distance to the target as an offset. Drag the Star, or press Play to run its ' +
      'animation. The Box keeps the same distance.',
    tip: 'Parent works like Transform, but it also swings the offset around when the target rotates or scales, ' +
      'as a child would. Neither one changes the hierarchy.',
  },
  {
    title: 'Offsets',
    highlight: ['[data-action="reset-offset"]', '[data-action="set-offset"]'],
    task: 'offset',
    text: 'Reset Offset snaps the Box onto the Star. Set Offset stores where the Box is now as its new offset. ' +
      'You can also drag the Box itself. When a tag fully controls the position, dragging edits the tag\'s ' +
      'offset instead.',
  },
  {
    title: 'Channels and Strength',
    highlight: ['.cd-channels', '[data-field="strength"]'],
    task: 'strength',
    text: 'The checkboxes pick which channels the tag controls: Position X and Y, Rotation, and Scale X and Y. ' +
      'Turn off Rotation, and the Box stops spinning with the Star. Strength blends the tag\'s result with the ' +
      'pose that comes in. At fifty percent, the Box only goes halfway.',
    tip: 'In Vecto, a Field can drive Strength, so a constraint can fade in and out across the canvas.',
  },
  {
    title: 'Two targets',
    highlight: ['[data-action="add-target"]', '.cd-weight', '.cd-pin'],
    task: 'weights',
    text: 'Click Add Target, then use the new target\'s eyedropper to pick the Null. Now the Box follows a mix of both targets, by Weight. To hand it ' +
      'from one target to the other over time, animate the weights. The pin button follows only that target, ' +
      'without a jump.',
  },
  {
    title: 'How tags stack',
    highlight: ['.cd-tagrow'],
    task: 'reorder',
    text: 'With the Box selected, add a Limit constraint. It keeps the Box inside the dashed area around where ' +
      'it was, so drag the Star far away and the Box stops at the edge. Tags run from top to bottom, and each ' +
      'one starts from the result of the tag above. Drag the Limit row above Transform. Now Transform runs ' +
      'last, and the Box breaks out of the limit.',
    tip: 'Alt-click a tag row\'s switch to key it, so a constraint can turn on and off over time.',
  },
  {
    title: 'Spring and Delay',
    highlight: ['[data-sel="follower"]'],
    task: 'spring',
    text: 'Select the Follower, add a Spring and pick the Star as its target. Then drag the Star or press Play. ' +
      'The Follower chases it and overshoots. Frequency sets how fast it springs back, and Damping Ratio sets ' +
      'how soon it settles. Delay is the calm one: it repeats the target\'s motion a set time later.',
    tip: 'In Vecto, Spring simulates from the start of the playback range, so playback, scrubbing and export always match.',
  },
  {
    title: 'IK Chain',
    highlight: ['[data-sel="upperarm"]', '[data-sel="hand"]'],
    task: 'ik',
    text: 'IK Chain bends a chain of Bones so its end reaches a target. Select the Upper Arm, which is the root ' +
      'Bone, add IK Chain and pick the Hand as End Target. Drag the Hand, and the arm bends to reach it. Flip Bend ' +
      'bends the elbow the other way. Stretch to Reach lets the Bones grow when the target is too far away.',
    tip: 'In Vecto, Create, Objects, Rig, Add IK lets you click the root Bone, then the end Bone. A chain can have many Bones.',
  },
  {
    title: 'Bake Transforms',
    highlight: ['.cd-menu-btn', '[data-menu="bake"]', '.cd-dialog'],
    task: 'bake',
    text: 'To turn constraint motion into ordinary keys, select an object and choose Bake Transforms at the ' +
      'bottom of the Constraints menu. Check the Start and End frames, click Prepare Bake, then Apply Bake. ' +
      'Vecto writes Linear keys across the range and turns the constraints off, all in one undo step.',
  },
];

// Drawing tools tutorial lessons: the on-screen captions and the narration script.
// Each lesson's recorded voice lives in assets/audio/drawing/NN.mp3 (NN = step number).
// After changing a title or text, regenerate the audio with scenes/tools/tts/narrate.py.
//
// task: what the reader does in the demo to tick the lesson off (see TASKS in
// tutorial-drawing.js). highlight: CSS selectors of the controls the lesson mentions.
// The demo starts with a black Curve, a blue Rectangle and an orange Circle.

window.TOUR_STEPS = [
  {
    title: 'The drawing tools',
    highlight: ['.dd-rail'],
    text: 'The drawing tools sit on the tool rail on the left. Move and Node come first, then Corner. ' +
      'Next are Pen, Pencil, Stroke Width, Shape Builder and Shapes. Further down are Blend and one ' +
      'button that holds Blob Brush, Knife and Twirl. A small triangle in a corner means a button holds ' +
      'more tools: hover over it to see them. Click inside the demo so your keyboard shortcuts work there.',
    tip: 'The status bar at the bottom always lists what the mouse and the modifier keys do with the current tool.',
  },
  {
    title: 'Shapes',
    highlight: ['[data-tool="shape"]'],
    task: 'shape',
    text: 'Press U, or click the Shapes button, and drag on the canvas to draw a Rectangle. Hold Shift for ' +
      'a square, and Alt to draw from the center. Hover over the button to pick another shape. The button ' +
      'remembers your last choice. When you let go, Vecto switches back to the Move tool.',
    tip: 'In Vecto the Shapes menu holds many more shapes, from Arc and Spiral to Heart and Cloud.',
  },
  {
    title: 'Pen',
    highlight: ['[data-tool="pen"]'],
    task: 'pen',
    text: 'Press P for the Pen. Click to place corner points, or drag to pull out handles and make a curve. ' +
      'Place at least three points. Then click the first point to close the path, or press Escape to ' +
      'finish it open.',
    tip: 'Backspace removes the last point. Hold Shift to keep the next point at ninety degrees from the last one, or Ctrl to snap its angle.',
  },
  {
    title: 'Edit with the Pen',
    highlight: ['[data-tool="pen"]', '.dd-anchor'],
    task: 'penEdit',
    text: 'The Pen also edits the selected path. Click a segment to add a point, or drag a segment to bend ' +
      'it. Ctrl-click a point to delete it. Click an end of an open path to keep drawing from there.',
  },
  {
    title: 'Pencil',
    highlight: ['[data-tool="pencil"]', '[data-opt="stab"]', '[data-opt="mode"]', '[data-opt="lazy"]', '[data-opt="smooth"]', '[data-opt="close"]'],
    task: 'pencil',
    text: 'Press N for the Pencil and drag to draw freehand. Vecto turns your stroke into an editable curve. ' +
      'The Stabilizer, on by default, steadies the line. With Rope, the line trails behind the pointer by ' +
      'the Lazy Radius. With Window, it averages your recent movement. Smoothness sets how smooth the curve ' +
      'is, and Close Path closes it.',
  },
  {
    title: 'Node',
    highlight: ['[data-tool="node"]'],
    task: 'node',
    text: 'Press A for the Node tool and click a path to show its points. Drag a point, a handle or a segment ' +
      'to reshape it. Shift-click to select more points. Hold Alt while you drag a handle to move it on its ' +
      'own. Delete removes the selected points, and the arrow keys nudge them, ten times as far with Shift.',
  },
  {
    title: 'Corner',
    highlight: ['[data-tool="corner"]', '.dd-corner'],
    task: 'corner',
    text: 'The Corner tool rounds sharp corners. It has no shortcut, so click it on the rail. Select the ' +
      'Rectangle, then drag one of the round handles inside a corner to round it. Delete removes the rounding.',
  },
  {
    title: 'Stroke Width',
    highlight: ['[data-tool="width"]'],
    task: 'width',
    text: 'Press Shift and W for Stroke Width. Drag on a curve, like the black Curve, to make the stroke thicker ' +
      'or thinner at that spot. Each drag adds a width point. Hold Alt to change one side only, and Shift to ' +
      'keep the point in place. Delete removes the selected width point.',
  },
  {
    title: 'Shape Builder',
    highlight: ['[data-tool="builder"]', '.dd-mode'],
    task: 'builder',
    text: 'Shape Builder makes new shapes from overlapping ones. Select the Rectangle and the Circle, then ' +
      'press Shift and M. Drag across the regions you want, and hold Alt to remove paint. Right-click, or ' +
      'click empty canvas, to confirm. Intersect, the default, takes the painted regions out of the shapes ' +
      'into one new shape. Create keeps the shapes as they are, and Erase deletes the painted regions.',
    tip: 'Escape cancels. Shift-click another shape to add it to the ones you are working with.',
  },
  {
    title: 'Blob Brush',
    highlight: ['[data-tool="blobfly"]', '[data-pick="blob"]', '[data-opt="size"]', '[data-opt="color"]', '[data-opt="lock"]'],
    task: 'blob',
    text: 'Press Shift and B for the Blob Brush and paint. Each stroke becomes a filled shape. A stroke that ' +
      'touches a shape of the same color merges into it, so paint a second stroke across the first. Hold ' +
      'Ctrl to erase, Shift to smooth the edges, and Alt and drag to resize the brush. Size and Color are in ' +
      'the bar at the top. Lock to Selection keeps the brush on the selected shapes.',
    tip: 'It merges only with shapes that have just a fill in the brush color, and no stroke. Select such a shape and the brush takes its color.',
  },
  {
    title: 'Knife and Twirl',
    highlight: ['[data-tool="blobfly"]', '[data-pick="knife"]', '[data-pick="twirl"]', '[data-opt="cut"]'],
    task: 'cut',
    text: 'Blob Brush shares its button with Knife and Twirl. For the Knife, select some artwork, press Shift ' +
      'and K, and drag across it to cut. Initial Cut Width sets the gap, and zero slices without one. Twirl ' +
      'has no shortcut, so pick it from the button. Hold it over curves to twist them around the brush, and ' +
      'hold Ctrl to twist the other way.',
  },
  {
    title: 'Blend',
    highlight: ['[data-tool="blend"]', '[data-opt="spacing"]'],
    task: 'blend',
    text: 'The Blend tool makes steps between two objects. Press W, click one shape, then another. Or select ' +
      'two shapes first and press W. Like a generator, the Blend keeps its sources editable: move one and ' +
      'the steps follow. In Attributes, Spacing sets how the steps are placed. Specified Steps, the default, ' +
      'makes three.',
    tip: 'Specified Distance spaces the steps by a set distance, and Smooth Blend adds enough of them for a smooth transition.',
  },
];

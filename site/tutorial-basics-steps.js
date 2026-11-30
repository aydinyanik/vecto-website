// Basics tutorial lessons: the on-screen captions and the narration script.
// Each lesson's recorded voice lives in assets/audio/basics/NN.mp3 (NN = step number).
// After changing a title or text, regenerate the audio with scenes/tools/tts/narrate.py.
//
// task: what the reader does in the practice canvas to tick the lesson off
// (see TASKS in tutorial-basics.js). Lessons without a task just play through.

window.TOUR_STEPS = [
  {
    title: 'Welcome',
    highlight: ['.pc-rail', '.pc-tree'],
    text: 'This practice area works like a small Vecto window, with the tool rail on the left, the canvas in ' +
      'the middle and the Object Manager on the right. Click inside it first so your keyboard shortcuts work there. Each ' +
      'lesson waits until you have tried it, then moves on.',
    tip: 'Use a mouse and keyboard. On a Mac, use Command where the lessons say Control.',
  },
  {
    title: 'Draw a shape',
    highlight: ['.pc-tool[data-tool="shape"]'],
    task: 'draw',
    text: 'Hover over the Shapes button on the rail and its flyout opens. Pick Rectangle, then drag on the ' +
      'canvas to draw it. Hold Shift for a perfect square, or Alt to draw from the center. Escape cancels, ' +
      'and a click without dragging creates nothing.',
    tip: 'Press U to pick the current shape tool again.',
  },
  {
    title: 'Shape and Handles',
    highlight: ['.pc-mode', '.pc-param'],
    task: 'param',
    text: 'When you let go, Vecto switches back to the Move tool and shows the new shape in Handles mode. ' +
      'Handles change the shape’s own settings: on a rectangle, drag the handle on its right edge to change ' +
      'its width, the one on its top edge for its height, or the one in its top-right corner to round it. The switch at the left of the ' +
      'bottom toolbar, under the canvas, changes between Handles and the Shape box, and tapping V in the ' +
      'Move tool toggles them too.',
    tip: 'In Vecto, click Shape again to switch the box to Transform, which scales the object instead of ' +
      'changing its own size.',
  },
  {
    title: 'Select',
    highlight: ['.pc-tool[data-tool="move"]', '.pc-tree'],
    task: 'select-multi',
    text: 'Draw a second shape. You are back in the Move tool when you let go, so click a shape to select it. ' +
      'Shift-click adds ' +
      'another shape to the selection, and Control-click toggles a shape in or out. You can also click the ' +
      'rows in the Object Manager.',
  },
  {
    title: 'Box select',
    highlight: ['.pc-svg'],
    task: 'box',
    text: 'Drag across empty canvas to select with a box. Dragging from left to right selects only shapes ' +
      'that are fully inside the box. Dragging from right to left also catches every shape it touches. ' +
      'Shift and Control work here too.',
    tip: 'Control A selects everything, Control Shift A deselects, and Control Shift I inverts the selection.',
  },
  {
    title: 'Move and copy',
    highlight: ['.pc-svg'],
    task: 'copy',
    text: 'Drag a selected shape to move it, and hold Shift to keep it on one axis. Hold Alt as you drag to ' +
      'pull off a copy instead. In Vecto, Control Alt drag makes a linked copy that follows the original.',
  },
  {
    title: 'Resize with the handles',
    highlight: ['.pc-mode [data-mode="box"]', '.pc-handle'],
    task: 'resize',
    text: 'Click Shape in the bottom toolbar, or tap V, to show the Shape box. Drag one of its corner handles to ' +
      'resize the selection. The opposite corner stays where it is. Hold Shift to keep the proportions, or ' +
      'Alt to resize from the center. The shape keeps its own settings, so rounded corners stay round.',
  },
  {
    title: 'Sticky keys',
    highlight: ['.pc-status'],
    task: 'sticky',
    text: 'V, R and S are sticky. Hold one and drag anywhere to move, rotate or scale the selection, then let ' +
      'go and you are back in the tool you were using. Tap the key instead to switch to that tool and stay ' +
      'there, except V in the Move tool, which toggles Shape and Handles. Drag right or up to rotate or to ' +
      'enlarge, and press Escape to cancel.',
    tip: 'Z works the same way for zooming around the point you press.',
  },
  {
    title: 'Create in the hierarchy',
    highlight: ['[data-create="cloner"]', '.pc-create-hint'],
    task: 'create',
    text: 'New objects land relative to your selection. Select a shape and click Cloner: it wraps the ' +
      'selection and repeats it. Hold Shift while clicking to add the new object as a child, Alt to make it ' +
      'the parent, or Control to add it as a sibling next to the selection. The same keys work for groups, ' +
      'shapes, generators, modifiers and Fields.',
    tip: 'In Vecto’s Object Manager, drag a row to move it in the hierarchy, Alt-drag to copy it, or ' +
      'Control Alt drag to make a linked Instance.',
  },
  {
    title: 'Groups',
    highlight: ['[data-create="group"]', '.pc-tree'],
    task: 'group',
    text: 'Select two shapes and click Group. Now a click on either shape selects the whole group. ' +
      'Double-click a shape to step inside the group and pick it on its own, and press Escape to step back ' +
      'out.',
  },
  {
    title: 'Color',
    highlight: ['.pc-paint .pc-chip', '.pc-swatch-host > .pc-tool'],
    task: 'color',
    text: 'With shapes selected, click the Fill or Stroke swatch above the canvas to pick a color. Or hover ' +
      'over the swatches at the foot of the rail: click one for the fill, or Alt-click it for the stroke. ' +
      'You can also hold C and drag to shift the hue. Tap C to switch to saturation or lightness instead.',
    tip: 'In Vecto, drag from the Fill swatch to pick up any color on your screen.',
  },
  {
    title: 'Find your way around',
    highlight: ['.pc-status-zoom'],
    task: 'navigate',
    text: 'Scroll to zoom, and drag with the middle mouse button to pan. Press F to frame the selection, and ' +
      'double-click an empty spot to fit everything in view.',
    tip: 'Control 0 fits the canvas and Control 1 shows it at one hundred percent.',
  },
  {
    title: 'Undo, duplicate, delete',
    highlight: ['.pc-tree'],
    task: 'undo',
    text: 'Control Z undoes your last step, and Control Shift Z redoes it. Control D duplicates the selection, ' +
      'and Delete removes it. That’s the basics. Next, we look at Fields.',
  },
];

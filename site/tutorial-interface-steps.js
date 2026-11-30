// Interface tutorial steps: the on-screen captions and the narration script.
// Each step's recorded voice lives in assets/audio/interface/NN.mp3 (NN = step number).
// After changing a title or text, regenerate the audio with scenes/tools/tts/narrate.py.
//
// rect: highlighted area as percentages of the 2592 x 1458 screenshot [left, top, width, height].
// shot: 'animation' uses the screenshot with Animation Mode on; otherwise the default window.

window.TOUR_STEPS = [
  {
    title: 'Welcome to Vecto',
    rect: [0, 0, 100, 100],
    text: 'This is the Vecto window as it opens. The canvas sits in the middle, tools are on the left, ' +
      'and everything about your scene is on the right. Let’s walk through it, one area at a time.',
  },
  {
    title: 'Menu bar',
    rect: [0.4, 0.6, 20.8, 2.6],
    text: 'Open and save your files from the File menu. Render is where you export: set up the output in ' +
      'Render Settings, then render your artboards. Create holds every object, FX, physics item and tag, ' +
      'and View holds the layout switches you will try in part two.',
    tip: 'Each open document gets a tab next to the menus. A dot on the tab means unsaved changes.',
  },
  {
    title: 'Search everything',
    rect: [77.2, 0.6, 15.8, 2.8],
    text: 'Press Control K to search the scene and every tool by name. It is the fastest way to find a ' +
      'command when you do not know which menu it lives in.',
  },
  {
    title: 'Tool rail',
    rect: [0.2, 3.7, 2.5, 67.6],
    text: 'Selection, drawing, painting and interaction tools live in this slim rail. Tools with a small ' +
      'corner mark hold more tools: hover over one and its flyout opens, no click needed.',
  },
  {
    title: 'Context toolbar',
    rect: [2.9, 4.1, 68.4, 5.9],
    text: 'This bar changes with the active tool and the selection. Select an object and it shows its ' +
      'fill, stroke and other quick settings. With nothing selected, it stays empty.',
  },
  {
    title: 'Canvas and artboards',
    rect: [2.9, 10.2, 68.4, 82.6],
    text: 'The canvas can hold many artboards. Each artboard keeps its own size, background and render ' +
      'settings. Double-click an empty spot to fit everything in view, or press F to frame the selection.',
  },
  {
    title: 'Actions under the canvas',
    rect: [2.9, 92.9, 68.4, 4.2],
    text: 'Actions for the selection. The mask button turns each selected object into a live Mask: the ' +
      'shape stays editable and is simply hidden. Convert holds the conversions, and what it offers ' +
      'depends on the selection. Collapse turns a generated result into editable curves at the current ' +
      'frame, Merge Curves joins shapes into one, Split by Connectivity breaks a curve into its separate ' +
      'parts, Rasterize turns the selection into Paint Layers, and Make 3D turns filled shapes into 3D ' +
      'solids. Next to it are Booleans, Align, Transform and Pivot.',
    tip: 'Convert also has Convert Glyphs to Curves for text, Apply Scale, and Create Artboard from Selection.',
  },
  {
    title: 'Object Manager',
    rect: [71.5, 3.9, 28.3, 31.9],
    text: 'Your scene as a hierarchy. In Vecto the hierarchy is meaningful: a generator like the Cloner ' +
      'uses the objects nested inside it, and modifiers and Fields act on what they are placed with. ' +
      'Hide or bypass items without deleting anything.',
    tip: 'The tabs at the top switch between Objects, Brushes, Explorer, Swatches and References.',
  },
  {
    title: 'Creation toolbar',
    rect: [71.5, 36.3, 28.3, 2.7],
    text: 'Objects, Modifiers, Generators, Effectors, Fields and FX. Each button opens a menu of things to ' +
      'add. New items land in the hierarchy next to, or around, your selection.',
  },
  {
    title: 'Attributes',
    rect: [71.5, 39.5, 28.3, 57.4],
    text: 'Every setting of the selected objects, grouped in tabs. Select several different objects and ' +
      'you can edit their shared settings together. Motion, Color and Size Preview sit as tabs beside ' +
      'Attributes.',
    tip: 'Numeric fields are also sliders: drag sideways on a value to scrub it.',
  },
  {
    title: 'Animation Mode and the timeline',
    shot: 'animation',
    rect: [0.2, 62.6, 70.9, 10.4],
    text: 'Animation Mode is off when Vecto starts. Turn it on in the View menu to add the timeline. ' +
      'The ruler shows the whole scene; below it are the controls to play and step, Set Key and Auto Key, ' +
      'the frame rate and the playback cache.',
    tip: 'With Animation Mode off, the button at the foot of the tool rail opens the Node Graph on its own.',
  },
  {
    title: 'Animation editors',
    shot: 'animation',
    rect: [0.2, 73.2, 70.9, 23.8],
    text: 'The expanded timeline shows the dope sheet with keys for the selected objects. The icons on ' +
      'the left switch to F-curves, the Node Graph, Clips, the Xsheet and the Storyboard. Drag an icon ' +
      'to dock that editor at the side or float it on another screen.',
  },
  {
    title: 'Right Panel',
    shot: 'animation',
    rect: [71.4, 3.6, 28.5, 93.5],
    text: 'The right panel holds more than you see at first. The Object Manager shares its tabs with ' +
      'Brushes, Explorer, Swatches and References, and Attributes shares its tabs with Motion, Color and ' +
      'Size Preview. Panels that start hidden, like Assets, Materials and Material Preview, open from ' +
      'View, Panels. With Right Panel turned on in the View menu, the panel runs all the way down to the ' +
      'status bar.',
  },
  {
    title: 'Status bar',
    shot: 'animation',
    rect: [0, 97.4, 100, 2.6],
    text: 'The left side explains what the current tool does with each modifier key, like Shift to ' +
      'constrain or Alt to drag a copy. The right side shows evaluation time, memory and zoom.',
  },
];

// Every planned tutorial, grouped by track. A tutorial with a `href` is live;
// the rest show as coming soon. Add new tutorials here.

window.TUTORIAL_TRACKS = [
  { id: 'start', title: 'Start here', accent: '#A8F0CF', blurb: 'Find your way around and learn the moves you use every day.' },
  { id: 'design', title: 'Design', accent: '#CDBDFF', blurb: 'Vector illustration, procedural shapes, type, color and print.' },
  { id: 'motion', title: 'Motion', accent: '#FFE26A', blurb: 'Animate anything, drive it with Fields and add physics and sound.' },
  { id: 'paint', title: 'Paint and cel animation', accent: '#FFB8D9', blurb: 'Brushes, pixel art, frame-by-frame animation and storyboards.' },
  { id: 'vfx', title: '3D and VFX', accent: '#B4DCFF', blurb: '3D objects, particles, materials, effects and footage.' },
  { id: 'games', title: 'Games', accent: '#FFC3A0', blurb: 'Rig characters and export them for your game.' },
  { id: 'pipeline', title: 'Pipeline', accent: '#E6E1EC', blurb: 'Get files in and out, render, print and automate.' },
];

window.TUTORIALS = [
  {
    track: 'start', title: 'Interface', href: './tutorial-interface.html', level: 'Beginner', minutes: 6,
    text: 'A narrated tour of the window: tool rail, Object Manager, Attributes, Animation Mode and docking.',
  },
  {
    track: 'start', title: 'Basics: create, select, transform', href: './tutorial-basics.html', level: 'Beginner', minutes: 10,
    text: 'Practice drawing, selecting, sticky keys, creating in the hierarchy and color in a live canvas.',
  },
  {
    track: 'start', title: 'Fields', href: './tutorial-fields.html', level: 'Beginner', minutes: 8,
    text: 'Drive a rectangle, build a bar chart from clones and steer a modifier and an FX with one Field.',
  },

  {
    track: 'design', title: 'Modifiers', href: './tutorial-modifiers.html', level: 'Beginner', minutes: 6,
    text: 'Wave, bend, twist and taper, stack modifiers, change their order and limit them with a Field.',
  },
  {
    track: 'design', title: 'Generators', href: './tutorial-generators.html', level: 'Intermediate', minutes: 10,
    text: 'Live Booleans, Repeat and Cloners, and Effectors that change every copy.',
  },
  {
    track: 'design', title: 'Drawing tools', href: './tutorial-drawing.html', level: 'Beginner', minutes: 12,
    text: 'Shapes, Pen, Pencil, Node and Corner, Stroke Width, Shape Builder, Blob Brush, Knife, Twirl and Blend.',
  },
  {
    track: 'design', title: 'Typography', href: './tutorial-typography.html', level: 'Beginner', minutes: 8,
    text: 'Point and area text, fonts and spacing, text on a curve and type-on animation with the Text Effector.',
  },
  { track: 'design', title: 'Color, swatches and patterns', level: 'Beginner', text: 'Swatch libraries, ASE files, global swatches, gradients and Pattern fills.' },
  { track: 'design', title: 'Node graphs and materials', level: 'Advanced', text: 'Procedural materials, the shader graph and texture maps, step by step.' },

  {
    track: 'motion', title: 'Animation basics', href: './tutorial-animation.html', level: 'Beginner', minutes: 10,
    text: 'Set Key, Auto Key and playback, retiming in the Dope Sheet, and Spline, Linear and Step in F-curves.',
  },
  {
    track: 'motion', title: 'Constraints', href: './tutorial-constraints.html', level: 'Intermediate', minutes: 12,
    text: 'Aim, Transform and Parent tags, offsets and weights, how tags stack, Spring, IK Chain and Bake Transforms.',
  },
  { track: 'motion', title: '2D physics', level: 'Intermediate', text: 'Rigid and soft bodies, forces and joints.' },
  { track: 'motion', title: 'Audio', level: 'Intermediate', text: 'Audio FX tags and Fields driven by sound.' },
  {
    track: 'motion', title: 'Effects and compositing', href: './tutorial-effects.html', level: 'Intermediate', minutes: 14,
    text: 'The order FX run in, Compositing, FX Groups as branches, Repeat with an Index Field and FX Reference.',
  },

  { track: 'paint', title: 'Painting', level: 'Beginner', text: 'Brushes, the Color Mixer, Color Sets and the Fill tool.' },
  { track: 'paint', title: 'Pixel illustration and cel animation', level: 'Intermediate', text: 'Pixel art, Drawing Layers and the Xsheet.' },
  { track: 'paint', title: 'Storyboarding', level: 'Beginner', text: 'Shots, the Storyboard editor and storyboard export.' },

  { track: 'vfx', title: '3D', level: 'Intermediate', text: 'Primitives, 3D splines, lights, cameras and glTF import.' },
  { track: 'vfx', title: 'Particles', level: 'Intermediate', text: 'GPU particles with millions of points, trails and depth of field.' },
  { track: 'vfx', title: 'Footage and VFX', level: 'Advanced', text: 'Motion tracking, camera solves, optical flow, depth and Gaussian splats.' },

  { track: 'games', title: 'Character rigging', level: 'Intermediate', text: 'Bones, IK and skinning for 2D characters.' },
  { track: 'games', title: 'Game export', level: 'Intermediate', text: 'Get rigged characters and their animations into your game.' },

  { track: 'pipeline', title: 'Importing', level: 'Beginner', text: 'SVG, images, video and glTF in one place.' },
  { track: 'pipeline', title: 'Exporting with Render Settings', level: 'Beginner', text: 'Images, video and batches of artboards.' },
  { track: 'pipeline', title: 'Print', level: 'Intermediate', text: 'PDF export with CMYK, spot colors and PDF/X-4.' },
  { track: 'pipeline', title: 'Scripting', level: 'Advanced', text: 'Automate Vecto with the Python API and the MCP bridge.' },
];

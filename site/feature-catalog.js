// Feature descriptions checked against Vecto's source catalogs, production help and implementation status.
// Each row is Name | short description. Group headings start with #.
const createFeatureCategory = (id, name, color, intro, tagline, source) => ({ id, name, color, intro, tagline,
  groups: source.trim().split(/^# /m).filter(Boolean).map(block => {
    const [name, ...rows] = block.trim().split('\n');
    return { name, items: rows.filter(Boolean).map(row => {
      const [name, description] = row.split('|').map(text => text.trim());
      return { name, description };
    }) };
  })
});
const vectoFeatureCategories = [
createFeatureCategory('tools', 'Tools', '#A8F0CF', 'From the first point to the finishing touch.', 'ways to make your mark', `
# Select & refine
Move / Select | Select artwork and position it directly on the canvas.
Node | Adjust curve anchors and handles for precise path editing.
Live Corner | Shape corners interactively while keeping their rounding editable.
Pixel Select | Select pixels with geometric, color and painted selections.
# Draw & paint
Pen | Place anchors and handles to draw precise Bézier curves.
Pencil | Draw freehand strokes as fitted, editable vector curves.
Paint Brush | Paint brush strokes onto a Paint Layer.
Fill | Fill paint regions, with gap closing for line art.
Blob Brush | Paint filled shapes that merge with touching, matching artwork.
Knife | Draw a live cut through selected artwork.
Twirl | Brush over curves to twist them around a center.
# Shape & style
Shapes | Draw parametric primitives, from rectangles to mathematical curves.
Shape Builder | Combine or remove regions of intersecting shapes interactively.
Stroke Width | Drag along a curve to vary its stroke width.
Gradient | Position a gradient directly on your artwork.
Blend | Create an editable blend between two geometry objects.
Point Cloud Paint | Paint points for point-based procedural workflows.
# Text
Text | Create and edit text on the canvas.
Artistic Text on Curve | Arrange editable text along a curve.
Font Manager | Browse and manage fonts for your typography.
Text Frames | Arrange editable paragraphs inside a resizable text frame.
Character & Paragraph Styling | Refine spacing, alignment and character styling while keeping text editable.
`),
createFeatureCategory('editors', 'Editors', '#B4DCFF', 'Connect properties, edit timing and organize drawings in dedicated editors.', 'ways to fine-tune your vision', `
# Procedural connections
Node Graph | Build procedural geometry and property drivers with typed nodes, native modifiers, reusable groups and loops.
# Animation & drawings
Dope Sheet | Select, move and retime keyframes across property tracks in one timeline.
F-Curve Editor | Shape interpolation with editable animation curves and tangent handles. Adjust key values and timing together.
Clips | Arrange animation, video and composition clips in lanes per object, with repeat, inherit and source editing.
Storyboard | Lay out shots as cards, reorder and time them, and print the storyboard.
Xsheet | Organize drawing exposures for frame-by-frame animation and control how long each drawing is held.
`),
createFeatureCategory('node-graphs', 'Node Graphs', '#B4DCFF', 'Build the process, then keep every step editable.', 'ways to connect the possibilities', `
# Geometry & properties
Property Drivers | Read properties, combine math, time and noise, and drive explicit targets without overwriting their base values.
Primitive Geometry | Generate parametric shapes inside a graph and connect them to geometry operations.
Modifier & Generator Nodes | Use native modifiers and generators, including Bend, Boolean, Cloner, Packing, Image Trace and Automata, inside a graph.
Field & Effector Lists | Assemble Field and Effector inputs for procedural Cloner setups.
Point & Curve Editing | Read geometry attributes and edit point positions while preserving curve handles and structure.
Set Appearance | Give geometry inside a graph its own fills and strokes.
Field Sampling | Sample a Field at a chosen position to drive graph values.
Raycast | Query geometry for hits and positions to build surface-driven relationships.
# Reuse & iteration
Reusable Node Groups | Package connected nodes with named, typed inputs and outputs, then reuse or make individual copies unique.
Group Interfaces | Expose internal controls with editable defaults, ranges and animation on each group placement.
Loop Zones | Repeat a graph operation or visit points, feed geometry between iterations and optionally collect each result.
Node Viewers | Inspect intermediate graph results, including individual loop iterations, while building a setup.
Node FX Presets | Add editable wiggle, oscillation, remapping, timing, Field-driven and audio-reactive property effects from the property menu.
`),
createFeatureCategory('primitives', 'Primitives', '#FFE26A', 'A starting shape for almost anything.', 'ways to start something great', `
# Basic geometry
Rectangle | Start with a rectangle and adjust its dimensions.
Circle | Create a round shape with editable dimensions.
Arc | Draw a partial circle with adjustable angular extent.
Pie | Create a filled circular sector with an adjustable sweep.
Polygon | Build a regular polygon with a chosen side count.
Line | Create a straight path between two endpoints.
# Symbols & shapes
Star | Build pointed shapes with adjustable inner and outer radii.
Donut | Create a ring with an editable inner opening.
Arrow | Make an arrow shape for diagrams and directional graphics.
Capsule | Create an elongated shape with rounded ends.
Cross | Build a cross-shaped symbol with editable proportions.
Gear | Generate a toothed wheel for technical or decorative artwork.
Trapezoid | Create a four-sided shape with unequal parallel edges.
Parallelogram | Make a slanted quadrilateral with parallel opposing sides.
Speech Bubble | Create a callout shape for dialogue and annotations.
Heart | Add a parametric heart-shaped symbol.
Cloud | Create a cloud silhouette for illustrations and diagrams.
Crescent | Build a curved crescent silhouette.
Teardrop | Create a drop-shaped silhouette with a pointed end.
Tetromino | Build shapes from four connected square cells.
# Mathematical curves
Spiral | Generate a curve winding around a center.
Rose | Create a repeating petal curve from a mathematical pattern.
Maurer Rose | Connect samples of a rose curve into intricate patterns.
Lissajous | Generate looping curves from combined oscillations.
Hypocycloid | Trace patterns formed by a circle rolling inside another.
Fractal Curve | Build recursively patterned curves with adjustable detail.
# Grids & utilities
Pattern Grid | Create a procedural grid-based pattern.
Line Grid | Generate a grid of intersecting lines.
QR Code | Turn encoded content into a QR code graphic.
Background | Fill the artboard behind sibling artwork, following artboard size.
`),
createFeatureCategory('modifiers', 'Modifiers', '#CDBDFF', 'Reshape your artwork. Keep the source.', 'ways to bend the rules', `
# Deformation
Transform | Apply an editable transformation within a procedural stack.
Bend | Curve artwork around an adjustable bend.
Twist | Progressively twist geometry along an axis.
Taper | Gradually narrow or widen artwork along an axis.
Bulge / Pinch | Expand or contract artwork around a chosen region.
Inflate | Push geometry outward to create an inflated shape.
Wave | Deform geometry with a repeating wave.
Zig Zag | Add alternating peaks and valleys along geometry.
Noise | Disturb geometry with procedural noise.
Curl | Curl geometry into flowing, curved forms.
Envelope | Reshape artwork through an enclosing deformation envelope.
Perspective | Distort geometry to suggest perspective.
Grid Warp | Reshape artwork using an editable deformation grid.
Spline | Deform artwork using a controlling spline.
Fit to Curve | Fit source geometry along a target curve.
Circle Inversion | Remap geometry through a circle inversion.
Möbius | Apply a Möbius transformation to geometry.
Julia | Deform geometry using a Julia mapping.
Spirograph | Remap geometry into spirograph-like forms.
Grid Snap | Snap geometry to a configurable grid.
Angle Snap | Constrain geometry using angular snapping.
Stroke Width | Procedurally adjust the width of strokes.
Slice Extend | Extend selected regions while retaining surrounding shape structure.
Rig Binding | Deform artwork with its bound bone rig.
# Path
Path Offset | Create an editable offset from the source path.
Path Outline | Generate outline geometry from a path.
Rounding | Round corners without rewriting the source geometry.
Vertex Bevel | Replace sharp vertices with beveled transitions.
Extend Curve | Lengthen a curve beyond its endpoints.
Trim | Reveal or hide portions along a curve.
Overlap Trim | Trim geometry where paths overlap.
Cross Cut | Cut paths at crossings.
Subdivide | Add subdivisions to source geometry.
Segmentize | Break curves into a segmented representation.
Resampler | Redistribute samples along a curve.
Weld | Join nearby geometry points.
Bridge | Connect separate geometry with bridging segments.
Close Gaps | Close small openings between path endpoints.
# Structure
Symmetry | Mirror artwork while keeping the source editable.
Extrude | Extend shapes to create extruded geometry.
SDF Blend | Blend shapes through a signed-distance representation.
Grid Split | Divide geometry using a grid.
Edge Highlight | Generate geometry that follows highlighted edges.
Flow Trails | Generate flowing trails from source geometry.
Triangulate | Divide geometry into triangles.
Delaunay | Build Delaunay triangulation from source points.
Convex Hull | Create the smallest convex outline enclosing source geometry.
`),
createFeatureCategory('generators', 'Generators', '#FFB8D9', 'Build more from a few good ingredients.', 'ways to turn less into more', `
# Cloning & layout
Cloner | Arrange repeated instances of child or referenced artwork.
Cloner 3D | Arrange clones in depth inside a 3D Layer, with Z offsets, tilt, Scale Z and Count Z.
Repeat | Generate repeated copies of source artwork.
Packing | Fit source shapes into a procedural arrangement.
Circle Packing | Generate a packing of circles.
# Shapes & paths
Boolean | Combine source shapes with editable Boolean operations.
Live Paint | Build editable painted regions from source boundaries.
Live Fill | Fill inked line art by position, so fills follow the face beneath them as the drawing changes.
Blend | Generate intermediate shapes between source objects.
Morph | Interpolate source geometry into changing forms.
Bezier Handles | Turn the anchors and handles of source curves into points and lines you can style.
# Points & connections
Manual Point Cloud | Store editable points for procedural construction.
Point Generator | Generate points for distribution and connection workflows.
Point Loom | Weave connections from source points.
Connect Nearest | Connect nearby points into a network.
# Patterns & images
Pattern | Repeat source artwork as a pattern.
Halftone | Build dot-based graphics from source input.
Speed Lines | Generate directional lines for graphic motion accents.
Image Trace | Convert image content into vector geometry.
# Simulation & motion
Automata | Generate evolving patterns using cellular rules.
Particle System | Generate particle-based procedural motion.
Trail | Create trails that follow motion over time.
# Growth & networks
Minimum Spanning Tree | Connect points with a minimum-length spanning network.
Shortest Path | Find a shortest route through a network.
Space Colonization | Grow branching structures toward attraction points.
Diffusion-Limited Aggregation | Grow clustered forms through particle aggregation.
Differential Growth | Evolve contours through locally varying growth.
Physarum | Generate networks inspired by slime-mold behavior.
Eden Growth | Grow clustered patterns by adding neighboring cells.
# Games
Maze | Generate a procedural maze.
Maze Solution | Generate a route through a maze.
`),
createFeatureCategory('fx', 'Visual FX', '#A8F0CF', 'A different look, without a point of no return.', 'ways to steal the spotlight', `
# Organization & baking
FX Group | Organize effects into a shared processing group.
FX Branch Sources | Feed the live output of an FX group into another effect as an image or matte.
FX Reference | Reuse a filter or group output in another branch with independent compositing.
FX Stage Preview | Inspect intermediate results and compare two stages of an effect stack in place.
FX Baker | Cache the effects above it so playback, scrubbing and export can reuse their result.
# Shadow & glow
Drop Shadow | Cast an offset shadow behind artwork.
Inner Shadow | Shade inside artwork edges to suggest depth.
Outer Glow | Add a glow around the outside of artwork.
Inner Glow | Add a glow inside artwork edges.
Bevel / Emboss | Shade edges to suggest raised or recessed surfaces.
Projected Shadow | Create a projected shadow from source artwork.
Tone / Highlight | Shape tonal shading and highlights.
# Blur & sharpen
High Pass | Isolate fine detail and high-frequency contrast.
Gaussian Blur | Soften artwork with a smooth Gaussian blur.
Motion Blur | Add blur associated with motion.
Directional Blur | Smear detail along a chosen direction.
Flow Blur | Blur along a flow pattern.
Radial Blur | Blur around a center for spinning or zooming looks.
Lens Blur | Soften detail with a lens-style blur.
Depth of Field | Use a render depth pass or a Depth (AI) Field to control focus and lens-based defocus. Currently available on Linux with Vulkan.
Path Blur | Spread detail along a path.
Texture Maps | Generate Distance, Curvature, Ambient Occlusion and Flood Fill maps from artwork as FX.
NaN Cleanup | Repair pixels a render engine wrote as NaN or infinite values.
Compression Cleanup | Reduce visible compression artifacts.
Video Denoise | Reduce unwanted noise in video.
Deflicker | Reduce distracting brightness flicker across frames.
Sharpen | Increase local edge definition.
# Color correction
Hue / Saturation / Luminance | Adjust color hue, intensity and luminance.
Brightness / Contrast / Gamma | Balance overall brightness, contrast and midtones.
Levels | Set tonal endpoints and adjust the midrange.
Curves | Shape tonal response with editable curves.
Shadows / Highlights | Adjust dark and bright image regions separately.
Temperature / Tint | Shift color balance along temperature and tint axes.
HSV Curves | Control hue, saturation and value through curves.
Auto Gain | Adjust gain using analyzed source levels.
# Color management
OCIO Color Space Transform | Convert between color spaces with OpenColorIO.
OCIO LUT / File Transform | Apply a file-based color transform or LUT.
OCIO Look / Named Transform | Apply a configured OpenColorIO look or named transform.
OCIO Display / View Transform | Preview color through an OpenColorIO display and view.
ASC CDL | Apply slope, offset, power and saturation color adjustments.
# Color mapping
Color Overlay | Apply a color overlay to artwork.
Gradient Map | Map tonal values to a gradient of colors.
Color Replace | Replace a selected range of colors.
Posterize | Reduce tonal gradations into distinct steps.
Invert Colors | Invert color values for a negative-style result.
Color Palette / Quantize | Reduce colors to a limited palette.
Channel Shuffle | Rearrange channels to create alternate color combinations.
# Light & lens
Bloom | Spread bright areas into a soft luminous halo.
Lens Flare | Add glows, anamorphic streaks, ghost chains and lens dirt from a light source or image highlights, with editable looks and occlusion.
Vignette | Shade or brighten the edges of the image.
Exponential Glow | Build a glow with exponential falloff.
Light Rays | Extend light into visible rays.
Spectral Refraction | Create refracted color separation and spectral light effects.
Streaks | Stretch bright details into light streaks.
Halation | Add light spill around bright image regions.
Light Wrap | Wrap surrounding light around foreground edges.
Chromatic Aberration | Offset color channels for lens-like color fringes.
# Distortion
Transform | Transform the rendered image within the effect stack.
Corner Pin | Position image corners to fit a quadrilateral.
ST Map | Remap an image through UV coordinates from an image, video or live FX branch.
Swirl | Twist pixels around a center.
Lens Distortion | Warp the image with lens-style distortion.
Noise Deform | Displace image detail using procedural noise.
Coordinate Space | Remap image coordinates for spatial effects.
Kaleidoscope | Reflect and repeat imagery into symmetrical patterns.
Recursive Repeat | Build nested portals, continuous Droste spirals, branching repeats and hyperbolic patterns.
Slice | Divide and manipulate image slices.
Organic Flow | Create fluid-looking, organic image distortion.
# Matte & edge
Delta Keyer | Separate a subject from a keyed background.
Refine Matte | Refine the boundaries of a transparency matte.
Un-multiply | Remove a background contribution from color values.
Seamless Blend | Blend image edges for a more seamless result.
Erode / Dilate | Shrink or expand image regions.
Edge Smoothing | Smooth irregular or harsh image edges.
SDF Blend | Blend image shapes using signed-distance processing.
# Transition & time
Transition | Create an adjustable transition between image states.
Echo | Layer repeated temporal images into an echo effect.
Temporal Shift | Offset image sampling in time.
# Stylization
Kuwahara | Simplify image regions into a painterly appearance.
Display | Style imagery with display-like rendering effects.
Crosshatch | Represent image shading with crossing lines.
Ink Lines | Draw ink-like lines from image detail.
Color Simplify | Simplify color regions in an image.
Remove Small Details | Suppress small visual details for cleaner shapes.
Mosaic | Turn imagery into geometric or Voronoi tiles with adjustable gaps.
Contour Lines | Generate lines that follow image contours.
Neighborhood Filter | Process pixels using their surrounding neighborhood.
Ink Bleed | Spread edges into an ink-like bleeding effect.
Speed Lines | Add graphic lines that emphasize movement.
# Texture
Film Grain | Add a film-like grain texture.
Noise | Generate procedural noise texture.
Surface Map | Shade imagery using surface information.
Normal Map | Generate normal-map information from image content.
Rain Drops | Simulate window condensation and drops that run, merge and leave tracks as a reusable height map.
# Pixel & glitch
Pixelate | Reduce imagery into visible pixel blocks.
Dither | Approximate tones with patterned pixel distributions.
Game Palettes | Quantize artwork with game-inspired palettes or colors imported from an ASE library.
Fragment Shift | Offset image fragments for broken-up compositions.
Pixel Sort | Rearrange pixels into sorted streaks and patterns.
Databending | Create data-inspired image distortions.
Datamosh | Create motion-dependent compression-style distortions.
`),
createFeatureCategory('effectors', 'Effectors', '#FFE26A', 'Direct the variation. Let the system do the rest.', 'ways to shake things up', `
# Effectors
Plain | Apply a consistent adjustment to affected elements.
Random | Vary affected elements with randomized values.
Step | Progressively vary elements through their sequence.
Noise | Drive variation with procedural noise.
Target | Direct affected elements toward a target.
Spline | Guide affected elements with a spline.
Sampler | Drive adjustments from sampled input.
Sound | Drive changes using audio-derived values.
Text | Apply procedural changes to text elements.
Delete | Remove affected members procedurally.
`),
createFeatureCategory('fields', 'Fields', '#CDBDFF', 'Choose where, when and how strongly things happen.', 'ways to shape the influence', `
# Spatial
Linear | Vary influence along a direction.
Radial | Vary influence with distance from a center.
Ellipse | Define influence using an elliptical region.
Rectangle | Define influence using a rectangular region.
Path | Shape influence around a path.
Point | Shape influence around a point.
Curvature | Derive influence from the curvature of geometry.
Growth | Spread reveals and traveling fronts through connected artwork to drive FX parameters.
# Data & hierarchies
Particle Property | Use particle data to drive field values.
Automata Data | Turn cell-state changes into delayed, eased Field responses that follow each cell as effectors move it.
Object | Derive influence from a source object.
Selection Set | Use a saved selection to define influence.
Index | Vary influence by element index.
# Noise & random
Noise | Generate spatially varying procedural noise values.
Random | Generate randomized field influence.
# Image & paint
Image | Sample image content as field values.
Color Range | Define influence from a chosen range of colors.
Optical Flow | Use movement detected in video as field input.
Depth (AI) | Estimate depth from images or video for Fields and defocus. Uses separately downloaded models; currently verified on Linux.
Paint | Paint field influence directly.
# Time & sound
Time | Drive field influence with time.
Sound | Convert audio information into field influence.
`),
createFeatureCategory('materials', 'Materials & Color', '#FFB8D9', 'Build the surface without changing the path beneath it.', 'ways to set the mood', `
# Appearance
Fill & Stroke Stacks | Keep editable fills, strokes and their materials separate from the source geometry.
Vector Brushes | Apply brush treatments along editable paths, with width, cap, join and dash controls.
Gradients | Shape color transitions with editable stops and on-canvas placement.
Procedural Materials | Use mapped solid, gradient, noise, distance and path-based materials on appearance entries.
Material Nodes | Build surface materials in a node graph with image textures, procedural noise, normals, occlusion and displacement.
Image Texture Sequences | Play numbered image sequences in materials, with frame ranges and reload.
Clone Info | Read each clone's color and Effector shifts inside a material graph.
Pattern Fills | Use repeating artwork as a Pattern fill while retaining its editable source.
# Color workflows
Swatches & ASE Libraries | Reuse colors and gradients through swatches and exchange Adobe Swatch Exchange palettes.
ICC Color Profiles | Assign or convert document color profiles and choose separate artboard output profiles.
Soft Proofing | Preview a saved proof setup and inspect gamut warnings before output.
Linear Blend Math | Composite groups in linear light, including reconstructed EXR render passes.
Float Compositing | Choose half-float or full-float precision for compositing and effect stacks.
`),
createFeatureCategory('audio', 'Audio FX', '#FFB8D9', 'Give the soundtrack its own finishing touches.', 'ways to find your sound', `
# Chains & control
Audio FX Chains | Stack, reorder and bypass audio effects, share settings across clips, or make a chain unique.
Audio Curve Probes | Move a sampling point along a curve in clip time or to a beat map, letting Fields modulate audio effects.
# Level & tone
Gain | Raise or lower audio level.
Filter | Shape audio by filtering frequency ranges.
Stereo | Adjust the stereo presentation of audio.
EQ | Balance audio across frequency bands.
Compressor | Reduce dynamic range by controlling louder signals.
Gate | Reduce signals below a chosen level.
# Space & character
Delay | Repeat audio after an adjustable time interval.
Reverb | Add a sense of acoustic space.
Distortion | Introduce nonlinear coloration and grit.
# Modulation
Wah | Sweep a resonant filter for a wah effect.
Chorus | Add modulated voices for a thicker sound.
Tremolo | Modulate audio volume rhythmically.
Phaser | Create moving phase-based tonal notches.
Vibrato | Modulate pitch over time.
`),
createFeatureCategory('paint', 'Paint', '#FFB8D9', 'Brushwork and editable vectors in the same document.', 'ways to get carried away with color', `
# Painting
Paint Layers | Keep raster brushwork alongside vector artwork in the hierarchy.
Paint Brush | Paint with textured tips, brush dynamics and wet edges.
Wet Color Mixer | Mix colors for brushwork using pigment-like blending.
Pencil & Marker Brushes | Draw with graphite pencils that build up grain and storyboard tone markers.
Color Sets | Keep a set of colors on the Paint Brush and cycle through them with X.
Merge Paint Layers | Combine Paint Layers into one from the Convert menu.
Smudging | Blend and spread existing paint with brush strokes.
Gap-closing Fill | Fill paint regions even when line art has small openings.
# Drawing animation
Drawing Layers | Organize drawings into frame-by-frame cels.
Onion Skins | See neighboring drawings while working on the current frame.
Scanned Drawings | Import numbered paper drawings as cels, clean them live and align them by their registration marks.
`),
createFeatureCategory('animation', 'Animation', '#B4DCFF', 'Edit the timing as carefully as the artwork.', 'ways to bring ideas to life', `
# Keys & timing
Keyframes | Animate authored properties over time with editable keys.
Animation Curves | Shape interpolation and timing in the curve editor.
Auto Key | Record property changes as keys while Auto Key is active.
Timeline Markers | Mark important moments on the timeline.
Motion Paths | Inspect and edit movement along a visible path.
Xsheet | Organize drawing exposures for frame-by-frame animation.
Shape Tweens | Morph one vector cel into the next with live in-betweens that update when either drawing changes.
Tween Timing | Control ease and hold in-betweens for one, two or three frames directly on a tween span.
Storyboards & Animatics | Arrange shot cards, preview their timing and keep alternative Drawing Layer takes.
Property Links | Drive one object's property from another through an editable mapping.
Clip Trim Handles | Trim video and audio clips on the timeline and fit the render range from timeline menus.
# Playback & reuse
Timed Artboard Instances | Reuse animated artboards with separate time offsets and speeds.
Video Retime | Adjust the timing of footage within the document.
Playback Cache | Retain evaluated frames for playback and reuse 3D particle simulation after appearance-only edits.
Motion Blur | Add motion blur to animated imagery.
`),
createFeatureCategory('rigging', 'Rigging', '#CDBDFF', 'Keep the character and its controls together.', 'ways to pull the strings', `
# Bones & binding
Bones | Build a hierarchy of bones to pose artwork.
FK / IK | Pose bone chains directly or with inverse-kinematics targets.
Rig Mesh Binding | Bind artwork to a mesh for smooth deformation.
Binding Weights | Adjust how strongly bones influence bound artwork.
Mirrored Rigs | Mirror rig structures for symmetrical characters.
Rig Symmetry | Keep paired bone settings, weights and paths in sync while editing a symmetric rig.
Rig Templates | Start with editable limbs, tails, hair, biped, quadruped, creature and face setups.
Cel Replacement | Replace a bound drawing or transfer painted weights without rebinding the character by hand.
# Controls & poses
Rig Control Shapes | Build canvas controls with circles, arrows, eyes, pins, sliders, 2D regions and live numeric readouts.
Custom Properties | Give objects keyable numbers, switches, choices and colors for rig controls and drivers.
Pose Blending | Store poses on a rig and combine them with animatable weights.
Pose Library | Save reusable poses and apply them to matching characters, mirrored or to selected parts.
# Constraints & secondary motion
Spring Chains | Add secondary motion to chains such as hair or tails.
Aim Constraints | Direct an object toward a target.
Path Follow | Guide an object along a path.
Spring Constraints | Add spring-like following behavior to constrained motion.
Delay Constraints | Offset following behavior in time.
Parent & Transform Constraints | Follow explicit targets with editable offsets, switch targets and bake the result to keys.
IK Chain Constraints | Solve a bone chain toward a target through an editable constraint tag.
`),
createFeatureCategory('3d-scenes', '3D Scenes', '#CDBDFF', 'Compose artwork and imported animation in a shared 3D scene. Imported-scene rendering currently requires Linux.', 'ways to add another dimension', `
# Scene & camera
3D Layers | Organize native artwork and imported 3D content under a shared scene, camera and environment.
3D Cards | Position and rotate 2D artwork in 3D while retaining its editable source.
Cameras | Frame a scene with a native output camera and animate its placement.
Animated 3D References | Place glTF or GLB scenes, choose animations, retime playback and update or relink their source files.
# Lighting & composition
Environment Lighting | Light a 3D Layer from its environment and adjust the scene's lighting setup.
Area Lights | Add native area lights to illuminate imported 3D scenes.
Shadow Catcher Materials | Turn any surface into a shadow catcher through its material output.
Camera View | See cameras in the 3D view with their field of view and focus plane, and click to select them.
Shadow Catchers | Receive scene shadows on a ground surface for compositing.
Surface Materials | Adjust surface-material settings on imported 3D content.
`),
createFeatureCategory('particles-3d', '3D Particles', '#FFC3A0', 'GPU particle simulation inside 3D Layers. Currently available on Linux with Vulkan.', 'ways to spark something spectacular', `
# Emit & shape
3D Particle Systems | Keep emitters, particle groups and operators in one editable simulation hierarchy.
Shape Emitters | Emit from points, lines, rectangles, discs, spheres and boxes with editable birth rate, direction and lifespan.
Image Emitters | Emit from images or paint layers using alpha, luminance or darkness, and inherit their colors.
Object Emitters | Emit from model surfaces, edges, vertices or closed volumes, including animated glTF meshes, native Solids and 2D artwork.
Secondary Emission | Spawn particles from other particles continuously or in bursts, with inherited velocity and color.
Collision & Death Events | Trigger secondary emission when a particle collides or dies, using conditions to control the burst.
# Forces & behavior
Particle Forces | Apply directional, acceleration, wind, drag, attractor and vortex forces to a system or group.
GPU Field Influence | Shape force strength and particle conditions with supported spatial, noise, path and particle-property Fields in 3D.
Collisions | Bounce, stick or kill particles against movable planes, boxes, spheres and capsules.
Speed, Spin & Align | Set or limit speed, tumble particles and align them with their direction of travel.
Follow Path | Steer a stream along nested paths, shapes or text with editable speed, tube radius and end behavior.
Flock & Repel | Create swarms with separation, alignment and cohesion, or attract and repel neighboring particles.
Conditions & Groups | Gate operators by age, life, speed, position, velocity or chance, then move particles between behavior groups.
# Appearance & rendering
Artwork Sprites | Render nested artwork as camera-facing or oriented particles, with per-particle frame timing and shape variation.
Particle Streaks | Stretch particles along their movement for sparks, rain and fast trails.
Particle Trails | Draw editable trails with width, opacity and color changes along their length, including a fading tail after a particle dies.
Appearance over Life | Shape size, color, opacity and intensity over a particle's life without replaying its motion.
Object Particles | Render nested 3D objects as path-traced copies on every particle.
Camera Blur | Render particles with camera depth of field and shutter-based motion blur, with sampled final output.
`),
createFeatureCategory('tracking', 'Tracking', '#FFC3A0', 'Connect your artwork to movement in footage.', 'ways to follow the action', `
# Motion tracking
Point Tracking | Follow image features through footage.
Surface Tracking | Track a surface to attach artwork to it.
Camera Tracking | Recover camera motion from footage for placement workflows.
Corner Pin | Fit artwork to a tracked quadrilateral.
# Footage tools
Stabilization | Use tracked motion to stabilize a shot.
Dense Point Cloud | Build a dense, colored point cloud from a solved camera track, then select its points or mesh them.
Lens Calibration | Account for lens distortion in tracking workflows.
Optical Flow Field | Turn pixel movement in video into field influence.
`),
createFeatureCategory('simulation', 'Simulation', '#FFB8D9', 'Let the scene move, then edit the result.', 'ways to set things in motion', `
# Bodies & materials
Rigid Bodies | Simulate solid objects moving and colliding.
Joints | Connect rigid bodies with simulated joints.
Fracture | Break artwork into pieces for rigid-body simulation.
Ropes | Simulate flexible rope-like structures.
Soft Bodies | Simulate deformable bodies.
Liquids | Simulate liquid motion interacting with scene artwork.
Grains | Simulate granular material.
Particles | Build particle-based motion in the document.
# Motion workflows
Bake to Keys | Turn simulated motion into ordinary editable keyframes.
Sound-driven Motion | Use audio-derived values to drive changes in the scene.
`),
createFeatureCategory('workflow', 'Workflow & Assets', '#A8F0CF', 'Keep projects organized and turn finished setups into reusable tools.', 'ways to stay in your creative flow', `
# Projects & selection
Project Tabs | Keep several projects open in one window and switch between them from the header.
Auto-save & Backups | Keep timestamped backup copies and restore a backup into a new project tab.
File & Folder Projects | Save an editable project as a single .vecto file or an extracted .vectoproject folder.
Selection Objects | Maintain a live path-based collection of objects without changing their hierarchy.
Canvas Isolation | Focus on selected objects or their hierarchy without changing saved document visibility.
Fit Artboards & Trim Images | Resize an artboard to selected content, or trim image and Paint Layer pixels to its bounds or bleed.
# Reusable setups
Asset Library | Organize reusable content in libraries with collections, categories and tags.
Setup Presets | Save a hierarchy, its FX and referenced dependencies, then place it using selected artwork as its inputs.
Preset Interfaces | Expose keyable controls, map one control to several parameters and organize conditional groups in a reusable setup.
Edit Assets | Open a library asset as a project, edit it and save the updated preset back to its library.
# Automation
Python SDK | Script the running desktop through the vecto package, with offline tutorials and an SDK reference.
MCP Bridge | Let connected assistants operate the desktop through typed commands shared with the Python API.
`),
createFeatureCategory('export', 'Import & Export', '#FFE26A', 'Find the file formats for your next handoff. Import and export support are listed separately.', 'ways to keep ideas moving', `
# Export
SVG | .svg — Export vector artwork with embedded images and raster fallbacks for unsupported effects.
Raster Images | .png, .jpeg, .tiff, .exr — Render still images in PNG, JPEG, TIFF or OpenEXR format.
Lottie | .json — Export animation as Lottie JSON.
PDF / PDF-X4 | .pdf — Export print documents, including PDF/X-4 output.
CMYK & Spot Colors | .pdf — Preserve CMYK and spot colors in professional print output.
Video | .mp4, .webm, .mov, .mkv, .avi, .nut — Available containers depend on the selected codec and installed FFmpeg build. AV1 output offers .mp4 and .webm.
Image Sequences | .png, .jpeg, .tiff, .exr — Render animation as numbered image files, with one file per frame.
Exposure Sheets & Cels | .pdf, .csv, .xdts for exposure sheets; .png for drawing-layer sequences and individual cels.
Render Queue | Configure rendered output and queue jobs using the selected export format.
Review Burn-ins | Add timecode and other review labels to rendered video in the selected output container.
Game Characters | Export rigged characters with Actions, skins, events and attach points for game engines, with a preview, drift report and a Godot addon.
Print Preview | Arrange mixed artboards on one paper size and preview printing without changing the artwork.
# Import
SVG Import | .svg, .svgz — Open or place SVG artwork, including compressed SVG files.
Raster Image Import | .png, .jpg, .jpeg, .tif, .tiff, .exr, .tga, .dds — Place images as linked media.
Layered Photoshop Import | .psd, .psb — Bring layered Photoshop documents into Vecto.
Video Import | .mp4, .mov, .webm, .mkv, .avi, .ivf, .m4v, .ogv, .mpeg, .mpg, .mxf, .mts, .m2ts — Place footage; decoding depends on the installed FFmpeg build and the file's codec.
Audio Import | .wav, .wave, .flac, .ogg, .oga, .opus — Place audio clips; decoding depends on the installed FFmpeg build.
Multichannel EXR | .exr — Rebuild a CG beauty from its render passes, then grade passes independently in a live hierarchy.
EXR Sequences | .exr — Place numbered OpenEXR files as one timed clip with render passes available across frames.
Animated glTF / GLB | .gltf, .glb — Place linked animated 3D scenes with their hierarchy, materials and source animation. Rendering currently requires Linux.
Alembic Cameras | .abc — Import camera and transform references from Alembic archives.
Screen Recording | .webm — Record screen footage and place the recording back into the document; Vecto recording takes also use a take.json manifest.
# Exchange & project files
OpenTimelineIO | .otio — Import and export editable timeline structure.
Color Palettes | .ase — Import and export Adobe Swatch Exchange palettes. Gradient swatches are not representable in ASE.
Vecto Projects | .vecto files or .vectoproject folders — Open and save editable native projects.
`)

];

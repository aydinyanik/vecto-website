// Named tools and production menu entries, checked against Vecto's source catalogs.
// Each row is Name | short description. Group headings start with #.
const category = (id, name, color, intro, source) => ({ id, name, color, intro,
  groups: source.trim().split(/^# /m).filter(Boolean).map(block => {
    const [name, ...rows] = block.trim().split('\n');
    return { name, items: rows.filter(Boolean).map(row => {
      const [name, description] = row.split('|').map(text => text.trim());
      return { name, description };
    }) };
  })
});
export const categories = [
category('tools', 'Tools', '#A8F0CF', 'From the first point to the finishing touch.', `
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
`),
category('primitives', 'Primitives', '#FFE26A', 'A starting shape for almost anything.', `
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
category('modifiers', 'Modifiers', '#CDBDFF', 'Reshape your artwork. Keep the source.', `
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
category('generators', 'Generators', '#FFB8D9', 'Build more from a few good ingredients.', `
# Cloning & layout
Cloner | Arrange repeated instances of child or referenced artwork.
Repeat | Generate repeated copies of source artwork.
Packing | Fit source shapes into a procedural arrangement.
Circle Packing | Generate a packing of circles.
# Shapes & paths
Boolean | Combine source shapes with editable Boolean operations.
Live Paint | Build editable painted regions from source boundaries.
Blend | Generate intermediate shapes between source objects.
Morph | Interpolate source geometry into changing forms.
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
category('fx', 'Visual FX', '#A8F0CF', 'A different look, without a point of no return.', `
# Organization & baking
FX Group | Organize effects into a shared processing group.
FX Baker | Store an effect result for reuse in the stack.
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
Path Blur | Spread detail along a path.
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
Swirl | Twist pixels around a center.
Lens Distortion | Warp the image with lens-style distortion.
Noise Deform | Displace image detail using procedural noise.
Coordinate Space | Remap image coordinates for spatial effects.
Kaleidoscope | Reflect and repeat imagery into symmetrical patterns.
Recursive Repeat | Repeat imagery recursively for nested visual structures.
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
Contour Lines | Generate lines that follow image contours.
Neighborhood Filter | Process pixels using their surrounding neighborhood.
Ink Bleed | Spread edges into an ink-like bleeding effect.
Speed Lines | Add graphic lines that emphasize movement.
# Texture
Film Grain | Add a film-like grain texture.
Noise | Generate procedural noise texture.
Surface Map | Shade imagery using surface information.
Normal Map | Generate normal-map information from image content.
# Pixel & glitch
Pixelate | Reduce imagery into visible pixel blocks.
Dither | Approximate tones with patterned pixel distributions.
Fragment Shift | Offset image fragments for broken-up compositions.
Pixel Sort | Rearrange pixels into sorted streaks and patterns.
Databending | Create data-inspired image distortions.
Datamosh | Create motion-dependent compression-style distortions.
`),
category('effectors', 'Effectors', '#FFE26A', 'Direct the variation. Let the system do the rest.', `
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
category('fields', 'Fields', '#CDBDFF', 'Choose where, when and how strongly things happen.', `
# Spatial
Linear | Vary influence along a direction.
Radial | Vary influence with distance from a center.
Ellipse | Define influence using an elliptical region.
Rectangle | Define influence using a rectangular region.
Path | Shape influence around a path.
Point | Shape influence around a point.
Curvature | Derive influence from the curvature of geometry.
# Data & hierarchies
Particle Property | Use particle data to drive field values.
Automata Data | Read cellular automata data as field influence.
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
Paint | Paint field influence directly.
# Time & sound
Time | Drive field influence with time.
Sound | Convert audio information into field influence.
`),
category('audio', 'Audio FX', '#FFB8D9', 'Give the soundtrack its own finishing touches.', `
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
`)
];

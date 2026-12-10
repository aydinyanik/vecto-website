# Vecto homepage copy (draft 3, for the Claude Design export)

This text follows the sections of `Vecto Homepage Development.zip` (`Home.dc.html`) in order. Each section says whether to **keep**, **change**, **remove** or **add** it, followed by the new text and any changes to its interactive demo. Paste a section into Claude Design as is.

Rules for the whole page:

- Say what you can do. No slogans, no lists of settings.
- Screenshots come from the real app and are captured in the **Light** interface theme. Scene backgrounds are light, vibrant pastels with tone-on-tone organic shapes and black artwork: no gradients, no paper tones, no dark backgrounds.
- Visual direction for the redesign (later): vibrant and playful, like aardvarkbookclub.com, with a chunky display font and big pastel cards.

---

## 1. Header — keep

`Vecto` · `Beta` · Non-destructive · Features · Devlog · FAQ · **Download**

---

## 2. Hero — change the subline only

**Eyebrow:** Vector design + motion · Open beta

**Headline:** Fully Procedural (as in the 2026-10-22 export)

**Subline:** Draw, generate, paint, rig, simulate and animate in one document. Every shape, modifier, effect, clone and keyframe stays editable until you export.

**Button:** Download the open beta · Windows · macOS · Linux · Free and open source

**Background:** looping landing video (muted, no controls). The live modifier stack on the wordmark now has its own Modifiers section right below the hero.

---

## 3. "The source stays the source" — change (shorter, plus a screenshot)

**Heading:** Every step stays editable.

**Link:** How non-destructive works →

**01 / Stack.** Modifiers, effects, clones and booleans are live layers above your artwork, not operations applied to it. The original shape is always underneath, so any step can be changed, reordered or removed late in a project.

**02 / Style.** Fills, strokes and effects are stored apart from the geometry. A restyle never edits a path, and one look can move between shapes.

**03 / Keys.** Animation is layered on top of the values you set instead of replacing them, so the base design stays intact while every setting moves.

**Screenshot `[S02]`:** an Object Manager with a real stack (Cloner › Rounding › source, plus an FX row) next to the canvas.

---

## 4. Fields — change

**Eyebrow:** Fields

**Heading:** One field. Drives anything.

**Text:** A Field is an area of influence: a gradient, a falloff, noise, an image, a painted mask, a sound or the motion in a video. Connect it to any number and that number changes across the canvas. That works for clone transforms, and also for:

- **Shape settings:** the sweep of a pie, the points of a star, the corner radius of a box.
- **Modifiers:** rounding, outline width, wave strength, read per corner or per point.
- **Effects:** glow size, blur radius or any other effect number.

**Screenshot `[S03]`:** one Linear Field driving a row of pies, a row of glowing outlined boxes and a wave. The field is selected so its axis shows (`screenshots/S03-one-field-light.png`, `S03-one-field-neutral-dark.png`). Caption: *One Linear Field drives shapes, a Rounding modifier, a Path Outline, a glow and a wave.*

**Remove:** the "Combine: add · multiply · min · max · remap · clamp" chips and the "Field types" list.

**Interactive demo changes:**

- Clones are **squares, sharp by default**.
- Replace the **Bend modifier** chip with **Rounding modifier**: the field rounds each square's corners, from sharp at 0 to a circle at full strength.
- Chips become: Clone scale · Clone rotation · Rounding modifier · Material color · Glow FX.
- Keep "move the pointer" and the field strength readout.

---

## 5. Instancing — change (linked colors and instanced objects)

**Eyebrow:** Instancing

**Heading:** Edit the master. Everything follows.

**Text:** Two kinds of links keep repeated work in sync.

**Linked colors.** A Global swatch is one color or gradient shared by every object that uses it, across the whole document. Change the swatch and every fill, stroke and gradient stop that uses it updates at once, so recoloring a full illustration or a set of brand colors takes one edit. Gradient swatches stay linked stop by stop, and any object can be unlinked to make its color unique.

**Instanced objects.** An Instance is a live copy of any object: a single shape, a group of artwork, or a whole Cloner or generator setup. It points to its master instead of duplicating it, so one edit to the master updates every Instance. Each Instance can override individual parameters locally, such as a different corner radius, clone count, color, stroke or gradient, while everything else keeps following the master. Overrides can be animated and reset to the master's value, and Instances can sit inside their own modifiers, so the same master can bend in one place and twist in another. Whole animated artboards can be reused the same way, each with its own time offset and speed.

**Demo:** keep "Try it: pick a new master fill." (this shows the linked colors). Add one local override to the row of Instances, for example a badge `radius 24 px · override` on one copy, next to the existing `+ Twist 22°` and `no override` labels.

---

## 6. Branching FX — change the example

**Eyebrow:** Branching FX

**Heading:** One object. Many looks. No copies.

**Text:** Split one object's effects into branches. Each branch starts from the same object, runs its own effects with its own masks, and composites back in order. Change the path and every branch follows.

**Diagram (replaces Glow/Blur, Pixel sort, Ink bleed/Bevel, which don't belong together):**

- **Source:** neon-sign — one rounded stroke.
- **A · Tube:** original stroke, pale core color.
- **B · Halo:** Gaussian Blur → Exponential Glow · effect only, behind the tube.
- **C · Haze:** Light Rays · mask: fade to bottom.
- **Composite:** A + B + C → Halation → Film Grain.

**Screenshots `[S07a–d]`:** the same frame at four stages (tube; + halo; + haze; + finish), crossfading beside the diagram. The Object Manager shows the FX branches growing.

---

## 7. Node graph — change (fix the wrong claim)

**Eyebrow:** Node graph

**Heading:** Wire anything to anything.

**Text:** The node graph reads any property in the document as you set it, as animated, at another time, or as the final result. It combines values with math, time and noise, and writes the result to any property. It can also build geometry. The graph never overwrites your values: they stay stored, so the graph can keep reading the original and building on it.

**Demo changes:** the button labels stay. Notes become:

- On: `Graph on · reads Rounding.radius (12 px) · writes 12 px × noise`
- Off: `Graph off · Rounding uses its own 12 px`

(The current note "Turn the graph off and your authored values come back" implies they were lost. They never are.)

---

## 8. Compare — change back to the generic table, updated

No product names. Same layout as the original export: **When you… · Typical tools · Vecto**.

**Heading:** Where other tools stop.

| When you… | Typical tools | Vecto |
|---|---|---|
| Apply a modifier | Often expand or flatten the path to commit the change. | The modifier stays a live layer you can tweak, bypass or reorder at any time. |
| Drive things with a field | Usually limited to clones. | Drives shape settings, modifiers, effects and clones, read per object, per corner or per point. |
| Reuse artwork | Copies drift apart once duplicated. | Instances follow their master and keep local overrides; Global swatches link colors across the document. |
| Give one object several looks | Duplicate the object once per look. | FX branches with their own masks, composited back into one object. |
| Animate | Some settings and modes can't be keyed. | Numbers, toggles, modes and colors on every object, modifier, effect and Field can be keyed. |
| Add procedural logic | Logic that overwrites the values you set. | A node graph that reads your original values and builds on them without overwriting them. |
| Rig a character | Needs add-on scripts or a separate app. | Bones, IK, mesh binding and spring chains are built in. |
| Simulate physics | Needs a separate app or plugin. | Rigid bodies, ropes, soft bodies, liquids and grains, baked to editable keys. |
| Paint | Raster painting lives in a separate app. | Paint Layers with a wet paint mixer sit next to live vectors. |
| Draw frame by frame | Needs a separate animation app. | Drawing Layers with onion skins and an Xsheet. |
| Attach artwork to footage | Track in one app, design in another. | Point, surface and camera tracking in the same file; video motion can drive a Field. |
| Export Lottie | Needs a plugin. | Built in. |

---

## 9. "Made in Vecto" — remove

Replace it with section 10.

---

## 10. More than shapes — add (four screenshot cards)

**Heading:** Paint, rig, track and simulate in the same file.

- **Paint.** A full brush engine with textured tips, dynamics, smudging and wet edges, plus a wet paint mixer that blends colors like real pigment. Paint sits in the same hierarchy as live vectors, generators and effects. `[S08]`
- **Rig.** Bones with FK and IK, mesh binding that bends artwork smoothly, mirrored rigs and spring chains that make hair and tails follow on their own. `[S10]`
- **Track.** Point, surface and 3D camera tracking that attaches artwork to footage, stabilizes shots and turns a video's motion into a Field that can move anything. `[S11]`
- **Simulate.** Rigid bodies, ropes, soft bodies, liquids and grains that react to your artwork, and bake to ordinary keyframes you can keep editing. `[S13]`

---

## 11. Feature cards — change (nine cards)

**Heading:** Everything stays live. Everywhere. · All features →

Each card: name · one line · short list · screenshot (replaces the "screen recording" placeholder).

1. **Draw.** Pen, pencil and a library of parametric shapes that stay editable. Shape Builder, Live Paint, vector brushes, width strokes, live type, selection sets, swatches.
2. **Paint.** A brush engine next to your vectors. Paint Layers, wet paint mixer, fill tool with gap closing, frame-by-frame Drawing Layers.
3. **Generate.** Cloners, packing, blends and a deep modifier library. Cloner, Repeat, Blend, Circle Packing, Trail, Halftone, effectors and Fields, live booleans, instances, node graphs.
4. **Animate.** Keys on every setting. Curves, Auto Key, Xsheet, markers, motion paths, motion blur, nested timed artboards, video retime, playback cache.
5. **Rig.** Bones and constraints. FK/IK, Rig Mesh binding, weights, mirroring, spring chains, aim, path follow, spring and delay constraints.
6. **Track.** Footage that drives artwork. Point, surface and camera tracking, Corner Pin, stabilization, lens calibration, Optical Flow Field.
7. **Simulate.** Physics that bakes to keys. Rigid bodies with joints and fracture, ropes, soft bodies, liquids, grains, particles, sound-driven motion.
8. **Look.** A deep library of live GPU effects. Glow, blur, bevel, light rays, halation, pixel sort, datamosh, ink bleed, kaleidoscope, lens distortion; FX branches and masks; 3D solids; HDR color.
9. **Ship.** Out of the live file. Lottie, PDF/X-4 with CMYK and spot colors, video and image sequences, layered PSD import.

Removed from the old cards (not ready to claim): lens flares, cameras and 3D cards, Alembic, OpenTimelineIO, screen recording, perspective grid.

---

## 12. Final call to action — add

**Heading:** Try the open beta.

**Text:** Free and open source, on Windows, macOS and Linux. Expect rough edges, and tell us what breaks.

**Button:** Download the open beta

---

## 13. Footer — keep

Features · Download · FAQ · Devlog · Release notes · Send feedback · © 2026 Vecto

---

## Other pages (unchanged from draft 2)

**FAQ**

- **What is Vecto?** A desktop app for vector design and motion graphics. Drawing, generators, effects, painting, rigging, physics and animation work in one document.
- **Which platforms?** Windows, macOS and Linux.
- **Is it free?** Yes. Vecto is free and open source under the GPL-3.0.
- **Which files?** Native `.vecto` and SVG; layered PSD import. Export to Lottie, PDF (including PDF/X-4), video, and PNG or EXR sequences.
- **How stable is it?** It's a beta, so expect rough edges. Please report what breaks.

**Download:** Windows, macOS and Linux cards; "beta, expect rough edges"; links to release notes and feedback.

---

## Shot list

Every shot: Vecto at 2560 × 1600 in the **Light** interface theme.

| ID | Section | Scene | Status |
|---|---|---|---|
| S02 | 3 | Object Manager with a Cloner › Rounding › source stack and an FX row | to do |
| S03 | 4 | Your one-field scene (`scenes/web/fields-pie-grid.vecto`), Linear Field selected | **captured** |
| S07a–d | 6 | Neon sign at four FX stages | to do |
| S08 | 10, 11 | Paint Brush with the mixing strip on a Paint Layer | to do |
| S10 | 10, 11 | Character with bones, IK and curves | to do |
| S11 | 10, 11 | Footage with a surface track and pinned artwork | to do |
| S13 | 10, 11 | Liquid or rigid-body scene | to do |
| Cards | 11 | One shot per card: Draw, Paint, Generate, Animate, Rig, Track, Simulate, Look, Ship. Use different shots from section 10 so the page doesn't repeat images | to do |

## Check before publishing

- **Built but not committed, and not yet tried by you:** painting stages B1–B5, the paint mixer, Fill tool, instance overrides (effects and settings inside grouped masters can't be overridden yet), rigging stages 5–11, patterns, grains and fracture, the liquid Data fill, motion tracking.
- **Partial (kept off the page):** cameras, perspective grid, PDF/X slices 3 and 5, OpenTimelineIO, screen recording, Lottie acceptance.
- **Planned only:** lens flares.

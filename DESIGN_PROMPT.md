Design a marketing website for **Vecto**, a professional vector design and motion application for desktop. The app is in open beta. I want a polished visual design (homepage first, then key inner pages) that I can later hand to a developer.

## The product

Vecto is a non-destructive vector design and motion app. Its core promise: **nothing is ever baked.** Every shape, modifier, effect, clone and keyframe stays live and editable, at any step and any frame, right up to export.

What makes it unique, in order of importance:

1. **Non-destructive everything (the headline).** Your artwork is the source; modifiers, FX, generators, booleans and instances are live layers in a hierarchy that you can reorder, bypass and tweak at any time. Appearance (fills, strokes, materials, FX) stays separate from geometry. Animation samples values without overwriting the authored ones.
2. **Fields drive everything.** One field can drive the strength of any modifier, any FX, generator settings, material color and blend weights, not just clones. Fields stack and combine (add, multiply, min, max, remap, clamp) and every field setting can be animated. Field types include linear, radial, box, spline, noise, index, point, object mask, image, color range, paint, sound and particle property.
3. **Instancing.** Instances reference a master instead of copying it. Edit the master once and every instance updates, while each instance keeps its own modifiers. Whole timed artboards can be instanced too, each with its own time offset and speed.
4. **Branching FX.** One object's appearance can split into several independently processed FX branches, each with its own masks, then composite back together, with no duplicated objects.
5. **Advanced node graph.** For extra power, a typed node graph reads and writes properties across the document, combines them with math, time and noise, and can generate geometry. Turning the graph off restores the authored values.
6. **Animate every property.** Numbers, toggles, modes and colors on objects, modifiers, FX, fields and generators can all be keyed.

Other feature areas (for a features section and inner pages):

- **Animate:** keyframes on every property, Auto Key, timeline and curves, Xsheet, markers, lip-sync timing, motion paths, motion blur, nested timed compositions, video retime, playback cache.
- **Generate:** Cloner, Circle Packing, Blend, effectors and fields, a deep modifier library (bend, twist, wave, taper, bulge, envelope, grid warp, trim, zig-zag, Möbius, Julia, circle inversion and more), live booleans, instances, node graphs.
- **Simulate:** rigid bodies, ropes and soft bodies, fluids, particles, sound-driven motion.
- **Look:** live GPU FX stack (glow, blur, bevel, pixel sort, datamosh, ink bleed, kaleidoscope, lens distortion and dozens more), FX branches and masks, materials, gradients and noise, 3D cards, solids and cameras, lens flares, color management and HDR.
- **Draw:** pen, pencil, Shape Builder, vector brushes, paint layers, live typography, perspective grid, editing many different objects at once, swatches and libraries.
- **Ship:** Lottie export, professional PDF/X-4 with CMYK, spot colors and overprint, video and image sequences, Alembic and OpenTimelineIO, built-in screen recording.

## Audience

**Motion designers** first; illustrators and designers second. Speak their language: procedural, live, art-directable, fast iteration. The tone is confident, direct and a bit playful, never hype-heavy.

## Hard rules

- **Never name other commercial products or trademarked terms** in any copy, headings, comparisons or image text. Refer to them generically as "competitors", "other tools" or "typical tools".
- **No pricing, payment or plans.** Pricing isn't decided. The primary call to action is **Download the open beta**.
- **Platforms:** Windows, macOS and Linux. Show all three equally.
- **No waitlist or email capture.**
- Don't claim things beyond the list above, and don't invent testimonials, customer logos, user counts or reviews.

## Visual direction

**Light, high-contrast and vibrant.** It's based on the app's Light interface theme (warm paper tones), pushed louder for marketing. No dark-mode-first design; dark sections are fine as contrast moments (for example the footer and the final call to action).

Starting palette (feel free to refine, but keep the character):

| Role | Color |
|---|---|
| Paper background | `#F7F2EA` |
| Paper, alternate band | `#EFE7DB` |
| Card / white | `#FFFFFF` |
| Ink (text, dark sections) | `#16120E` |
| Secondary text | `#4A4038` |
| Lines | `#DDD2C3` |
| Primary accent: vermilion (evolved from the app's `#A84428`) | `#FF4A1C` |
| Pillar colors | cobalt `#2E4BFF`, magenta `#F0287E`, teal `#00A896`, violet `#7B3FF2`, sun `#FFB000` |
| Highlight / "live" color | acid lime `#C4F000` |

- Ensure text meets WCAG AA contrast. Use ink text on vermilion, lime and sun fills.
- **Typography:** a bold geometric grotesk for display that matches the wordmark's squared, rounded-corner letterforms, a clean sans for body text, and a monospace for small UI-style labels.
- The look should feel like a creative tool: subtle dot or grid canvas textures, UI-like panels, layer rows, numeric fields, node wires. It should be crisp and precise rather than glossy.
- Give each feature pillar its own color.

**Brand:** use only the wordmark below (black on transparent; recolor as needed). Don't design a new logo or symbol. A simple "V" from the wordmark is fine for a favicon.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 430 80" role="img" aria-label="Vecto">
  <g fill="#000000">
    <path d="M0 0H23L46 57L69 0H91L60 74Q58 80 52 80H40Q34 80 32 74Z"/>
    <path d="M113 0H174V18H117Q113 18 113 22V31H170V49H113V58Q113 62 117 62H174V80H113Q94 80 94 61V19Q94 0 113 0Z"/>
    <path d="M198 0H260V18H201Q197 18 197 22V58Q197 62 201 62H260V80H198Q178 80 178 60V20Q178 0 198 0Z"/>
    <path d="M264 0H343V19H314V80H293V19H264Z"/>
    <path fill-rule="evenodd" d="M367 0H410Q430 0 430 20V60Q430 80 410 80H367Q347 80 347 60V20Q347 0 367 0ZM372 18Q368 18 368 22V58Q368 62 372 62H405Q409 62 409 58V22Q409 18 405 18Z"/>
  </g>
</svg>
```

## Attached files

- `brand/vecto-wordmark.svg`: the wordmark (the only brand mark to use).
- `lottie/*.json`: Lottie animations exported from Vecto (the wordmark run through the Bend, Twist, Möbius, Wave-along-a-field-axis, Circle Inversion, Taper, Bulge/Pinch and Grid Warp modifiers). 640×360, 30 fps, 3 seconds, peach on transparent; recolor freely.
- `lottie-frames/*.svg`: still frames from those animations (start, middle, end), for previewing without a Lottie player.

## Media

The final site uses **screen recordings** of the real app (short muted loops) and **Lottie animations** exported from Vecto for vector content. One existing set of Lottie animations shows the wordmark being bent, twisted, waved and inverted by Vecto's modifiers; it could be a strong brand motif. In the design, use clearly marked placeholders for recordings, and stylized vector illustrations where a diagram explains a concept better (live stack, field driving many targets, master → instances, FX branches, node graph).

Ideas for interactive moments, for the developer to build later:

- **Hero:** the wordmark under a live modifier stack (for example Wave, Bend, Twist, Taper) with layer rows you can toggle, reorder and scrub, plus a field band that sweeps across it. The source outline stays visible, showing the source is unchanged.
- **Fields:** a grid of clones reacting to a field under the pointer, with toggles for what the field drives (clone scale, clone rotation, bend modifier, material color, glow FX).

## Pages to design

1. **Home** (highest priority):
   - hero ("Nothing is ever baked." plus a download call to action and the live stack)
   - three-point "non-destructive" summary
   - fields section
   - instancing, branching FX and node graph sections
   - a "Where other tools stop" comparison (typical tools vs. Vecto, no names)
   - "Made in Vecto" Lottie showcase
   - six feature pillars
   - final download call to action
   - footer
2. **Non-destructive:** the deeper explanation of the principles and the five unique systems.
3. **Features overview** and **one feature-pillar page** as a template.
4. **Download:** open beta; Windows, macOS and Linux cards; a "beta, expect rough edges" note; links for release notes and feedback.
5. **FAQ:** what Vecto is, platforms, file formats, and whether it's free. Answer: free during the open beta; future pricing hasn't been decided, and neither has open source.
6. **Devlog:** a post list and a post template.

## Layout requirements

- Desktop (1440 px) and mobile (390 px) for the homepage at least.
- Mobile needs 16 px side gutters, no horizontal scrolling, a collapsible navigation menu, and stacked sections.
- Sticky header with the wordmark, a small "beta" tag, navigation (Non-destructive, Features, Devlog, FAQ) and a Download button.
- Accessible: visible focus states, sufficient contrast, and reduced-motion friendly animation.

Please start with the homepage at desktop and mobile widths, then the remaining pages.

# Website scenes

Source `.vecto` documents for the website's animations, screenshots and recordings.

## Folders

| Folder | Contents |
|---|---|
| `01-open-beta-sign/` | "OPEN BETA" sign swinging on ropes, bumped by falling shapes (Lottie) |
| `02-googly-crowd/` | Cloner of googly-eyed blobs doing a wave as a field sweeps through (Lottie) |
| `03-splash/` | Square scene: colorful primitives and the individual wordmark letters thrown into a liquid shown as dots (Lottie) |
| `yours/` | Your own scenes. Name each one `NN-short-name.vecto`, or use a subfolder |
| `exports/lottie/` | Exported `.json` Lottie files |
| `exports/video/` | Rendered loops (fluid and FX scenes can't be Lottie) |
| `exports/screenshots/` | UI screenshots and crops |

## Workflow

1. Claude builds a **base scene**: layout, objects, rigs, physics and rough motion.
2. You time it, adjust it and save it in the same folder. Keep the file name so the export step finds it.
3. Claude exports it and puts it on the website.

## Conventions

- **Artboard:** 1600 × 900 (16:9) at 30 fps unless a scene needs otherwise. Loops should be seamless, about 3 to 6 seconds.
- **Colors:** import `vecto-website-palette.ase` and use only those swatches, so recoloring on the site stays consistent.
- **Background:** transparent for Lottie scenes; the site supplies the paper color.
- **Lottie limits:** raster FX (glow, blur and so on) and fluid surfaces don't export to Lottie. Put those in video scenes.
- **No text** other than the wordmark and short labels. The site adds captions.

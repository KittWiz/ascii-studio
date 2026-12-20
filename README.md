# ASCII Studio

Desktop real-time **ASCII, Halftone, Dither & Shader Studio** for images, animated GIFs, and videos — built with **Tauri v2 + React + TypeScript + Canvas** (~1.3 MB installer / ~3.5 MB portable).

![ASCII Studio — Halftone Preview](docs/preview-halftone.jpg)

![ASCII Studio — Animated GIF Matrix Rain Preview](docs/preview-matrix-gif.jpg)

## Features

- **20 Real-time Styles** across 4 categories:
  - *ASCII & Text:* `Characters` (17 character sets + custom ramp), `Block`, `Dots`, `Braille` (2×4 subpixels), `Mixed`, `Matrix Rain`
  - *Pixel & Blocks:* `Pixel Art`, `Mosaic`, `LEGO`, `Iso Voxel`, `LED Matrix`
  - *Print & Paper:* `Halftone`, `Dither` (Bayer 4×4), `Stippling`, `Crosshatch`, `Posterize`
  - *Geometric & Signal:* `Lines`, `Cross Grid`, `CRT Phosphor`, `Edge Glow`
- **Images, Animated GIFs & Video**:
  - Drag-and-drop or file upload for PNG, JPG, WebP, animated GIF (frame-accurate WebCodecs `ImageDecoder` playback + frame scrubber), and MP4/WebM video
  - 6 built-in procedural animated scenes
- **Studio Controls & Navigation**:
  - Mouse-wheel zoom toward cursor, middle-click or `Space + LMB` hand panning, Before/After split compare, Crop & Rotate, Text Overlay, Undo/Redo (`Ctrl+Z` / `Ctrl+Y`)
  - Click any slider number to type exact values via keyboard
  - RU / EN interface localization + preview resolution & FPS settings
- **Full Color Grading & Post FX**:
  - Color presets, 9 Gradient Maps (`Fire`, `Ice`, `Viridis`, `Magma`, `Matrix`, etc.), Tint, Saturation, Hue, Grayscale, Invert
  - Stackable Post FX: Bloom, Vignette, Scan Lines, Chromatic Aberration, Glitch Slices, Film Grain, CRT Frame Curvature
- **Multi-format Export**:
  - **Images:** `PNG`, `JPG` (`1×`–`4×` scale)
  - **Animated GIF:** full original GIF loop or custom duration/FPS/resolution (`480p` / `720p` / `1080p`)
  - **Video (`WebM`):** selectable bitrate (`2–24 Mbps`), FPS (`24 / 30 / 60`), and duration
  - **Code:** `TXT`, `HTML`, `SVG`, `Markdown` (save or copy to clipboard)

## Download

Grab the latest **Windows** (`~1.3 MB` installer or `~3.5 MB` portable `.exe`) and **Linux** (`.AppImage` / `.deb`) builds from the **[Releases](../../releases)** page.

## Development

```bash
npm install
npm run build
npm start
```

Build Windows NSIS installer:

```bash
npm run dist
```

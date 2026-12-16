import { CharsetId, ColorPresetId, GradientMapId, StyleCategory, StyleId } from '../types/editor';

export interface StyleDefinition {
  id: StyleId;
  name: string;
  category: Exclude<StyleCategory, 'All'>;
  glyph: string;
  accent: string;
  description: string;
}

export const STYLES: StyleDefinition[] = [
  // ASCII & Text
  { id: 'characters', name: 'Characters', category: 'ASCII & Text', glyph: '@#%', accent: '#f4f4f5', description: 'Classic character ramp ASCII art' },
  { id: 'block', name: 'Block', category: 'ASCII & Text', glyph: '█▓▒', accent: '#e4e4e7', description: 'Unicode shaded block density' },
  { id: 'dots', name: 'Dots', category: 'ASCII & Text', glyph: '●◉·', accent: '#38bdf8', description: 'Sized circular dot matrix' },
  { id: 'braille', name: 'Braille', category: 'ASCII & Text', glyph: '⣿⣶⣤', accent: '#a78bfa', description: 'High-res 2×4 Braille subpixel art' },
  { id: 'mixed', name: 'Mixed', category: 'ASCII & Text', glyph: '▓#:', accent: '#fbbf24', description: 'Hybrid blocks and typographic symbols' },
  { id: 'matrix', name: 'Matrix Rain', category: 'ASCII & Text', glyph: 'ｦｱ0', accent: '#22c55e', description: 'Phosphor digital rain & katakana' },

  // Pixel & Blocks
  { id: 'pixel', name: 'Pixel Art', category: 'Pixel & Blocks', glyph: '▪▫■', accent: '#fb7185', description: 'Crisp quantized pixel mosaic' },
  { id: 'mosaic', name: 'Mosaic', category: 'Pixel & Blocks', glyph: '◫◪◩', accent: '#f97316', description: 'Gapped ceramic tile grid' },
  { id: 'lego', name: 'LEGO', category: 'Pixel & Blocks', glyph: '◎◎◎', accent: '#ef4444', description: '3D lit brick studs per cell' },
  { id: 'voxel', name: 'Iso Voxel', category: 'Pixel & Blocks', glyph: '⬡⬢⬡', accent: '#06b6d4', description: 'Extruded height-shaded blocks' },
  { id: 'led', name: 'LED Matrix', category: 'Pixel & Blocks', glyph: '◉◉◉', accent: '#4ade80', description: 'Glowing round RGB LED diodes' },

  // Print & Paper
  { id: 'halftone', name: 'Halftone', category: 'Print & Paper', glyph: '⬤●•', accent: '#ffffff', description: 'Print halftone dot screen' },
  { id: 'dither', name: 'Dither', category: 'Print & Paper', glyph: '░▒▓', accent: '#d4d4d8', description: 'Ordered 4×4 Bayer dithering' },
  { id: 'stippling', name: 'Stippling', category: 'Print & Paper', glyph: '∴∵·', accent: '#cbd5e1', description: 'Organic ink stipple density' },
  { id: 'crosshatch', name: 'Crosshatch', category: 'Print & Paper', glyph: '╳╱╲', accent: '#e2e8f0', description: 'Pen & ink multi-angle hatching' },
  { id: 'posterize', name: 'Posterize', category: 'Print & Paper', glyph: '◐◑◒', accent: '#f43f5e', description: 'Screenprint banded tone levels' },

  // Geometric & Signal
  { id: 'lines', name: 'Lines', category: 'Geometric & Signal', glyph: '≡═─', accent: '#60a5fa', description: 'Variable-width horizontal scan bars' },
  { id: 'cross', name: 'Cross Grid', category: 'Geometric & Signal', glyph: '┼╋+', accent: '#c084fc', description: 'Architectural plus/cross lattice' },
  { id: 'crt', name: 'CRT Phosphor', category: 'Geometric & Signal', glyph: 'RGB', accent: '#2dd4bf', description: 'RGB subpixel aperture grille' },
  { id: 'edge', name: 'Edge Glow', category: 'Geometric & Signal', glyph: '◈◇◈', accent: '#818cf8', description: 'Sobel contour wireframe neon' },
];

export const STYLE_CATEGORIES: StyleCategory[] = [
  'All',
  'ASCII & Text',
  'Pixel & Blocks',
  'Print & Paper',
  'Geometric & Signal',
];

export const CHARSETS: Record<CharsetId, { label: string; chars: string }> = {
  standard: { label: 'Standard', chars: '@#S08Xx+=-;:. ' },
  classic: { label: 'Classic ASCII', chars: '$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,"^`\'. ' },
  ink: { label: 'Ink', chars: 'MWN#@%8&*+=-:. ' },
  minimal: { label: 'Minimal', chars: '#+=:. ' },
  forensic: { label: 'Forensic', chars: '█▓▒░#@+=:-. ' },
  blocks: { label: 'Blocks', chars: '█▓▒░ ' },
  bars: { label: 'Bars', chars: '█▇▆▅▄▃▂▁ ' },
  quadrants: { label: 'Quadrants', chars: '█▛▙▜▟▀▄▌▐▞▚▘▝▖▗ ' },
  braille: { label: 'Braille', chars: '⣿⣾⣽⣻⢿⡿⣟⣯⣷⣶⣤⣀⠂ ' },
  numeric: { label: 'Numeric', chars: '8965432107:. ' },
  binary: { label: 'Binary', chars: '10· ' },
  hacker: { label: 'Hacker', chars: '01#$%&*+=-:. ' },
  alpha: { label: 'Alpha', chars: 'MWQROKAHXVCZSLTIJ:. ' },
  dots: { label: 'Dots', chars: '●◉◎○◦•· ' },
  geometric: { label: 'Geometric', chars: '■▪▲▼◆◇○· ' },
  math: { label: 'Math', chars: '∞∑∏∫√≈≠±×÷+=-· ' },
  katakana: { label: 'Katakana', chars: 'ｦｱｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ:. ' },
};

export const COLOR_PRESETS: { id: ColorPresetId; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'bw', label: 'B&W' },
  { id: 'sepia', label: 'Sepia' },
  { id: 'warm', label: 'Warm' },
  { id: 'cool', label: 'Cool' },
  { id: 'vintage', label: 'Vintage' },
  { id: 'fade', label: 'Fade' },
  { id: 'cyber', label: 'Cyber' },
];

export const GRADIENT_MAPS: { id: GradientMapId; label: string; stops: [number, number, number][] }[] = [
  { id: 'none', label: 'None', stops: [] },
  {
    id: 'mono',
    label: 'Mono',
    stops: [[8, 8, 12], [128, 128, 136], [250, 250, 255]],
  },
  {
    id: 'fire',
    label: 'Fire',
    stops: [[10, 4, 16], [130, 18, 24], [235, 95, 16], [255, 225, 96], [255, 255, 230]],
  },
  {
    id: 'ice',
    label: 'Ice',
    stops: [[6, 12, 28], [18, 64, 128], [56, 189, 248], [186, 230, 253], [248, 252, 255]],
  },
  {
    id: 'sepia',
    label: 'Sepia',
    stops: [[22, 14, 8], [102, 70, 42], [188, 146, 102], [246, 226, 196]],
  },
  {
    id: 'viridis',
    label: 'Viridis',
    stops: [[68, 1, 84], [59, 82, 139], [33, 145, 140], [94, 201, 98], [253, 231, 37]],
  },
  {
    id: 'magma',
    label: 'Magma',
    stops: [[0, 0, 4], [81, 18, 124], [183, 55, 121], [251, 136, 97], [252, 253, 191]],
  },
  {
    id: 'sunset',
    label: 'Sunset',
    stops: [[20, 12, 46], [116, 26, 96], [224, 72, 82], [252, 166, 72], [255, 238, 178]],
  },
  {
    id: 'matrix',
    label: 'Matrix',
    stops: [[2, 10, 4], [8, 56, 20], [22, 163, 74], [134, 239, 172], [236, 253, 245]],
  },
];

// Precompute 256-entry RGB lookup tables for each gradient map
const lutCache = new Map<GradientMapId, Uint8Array>();

export function getGradientLut(id: GradientMapId): Uint8Array | null {
  if (id === 'none') return null;
  const cached = lutCache.get(id);
  if (cached) return cached;

  const map = GRADIENT_MAPS.find((g) => g.id === id);
  if (!map || map.stops.length < 2) return null;

  const lut = new Uint8Array(256 * 3);
  const stops = map.stops;
  const segCount = stops.length - 1;

  for (let i = 0; i < 256; i++) {
    const t = (i / 255) * segCount;
    const idx = Math.min(Math.floor(t), segCount - 1);
    const frac = t - idx;
    const a = stops[idx];
    const b = stops[idx + 1];
    lut[i * 3] = Math.round(a[0] + (b[0] - a[0]) * frac);
    lut[i * 3 + 1] = Math.round(a[1] + (b[1] - a[1]) * frac);
    lut[i * 3 + 2] = Math.round(a[2] + (b[2] - a[2]) * frac);
  }

  lutCache.set(id, lut);
  return lut;
}

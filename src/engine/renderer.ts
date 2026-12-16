import { AspectRatioId, EditorState, MediaSource } from '../types/editor';
import { CHARSETS, getGradientLut } from './charsets';
import { getGifFrameAtTime } from './gifDecoder';
import { getSampleScene } from './samples';

// 4x4 Bayer threshold matrix normalized to 0..1
const BAYER_4X4 = [
  [0 / 16, 8 / 16, 2 / 16, 10 / 16],
  [12 / 16, 4 / 16, 14 / 16, 6 / 16],
  [3 / 16, 11 / 16, 1 / 16, 9 / 16],
  [15 / 16, 7 / 16, 13 / 16, 5 / 16],
];

// Offscreen reusable buffers to avoid GC pressure at 60fps
const sourceCanvas = document.createElement('canvas');
const sourceCtx = sourceCanvas.getContext('2d')!;
const sampleCanvas = document.createElement('canvas');
const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true })!;
const pixelLayerCanvas = document.createElement('canvas');
const pixelLayerCtx = pixelLayerCanvas.getContext('2d')!;
const postCanvas = document.createElement('canvas');
const postCtx = postCanvas.getContext('2d')!;

// Reusable pixel output buffer for zero-allocation Uint32Array rendering
let pixelImgData: ImageData | null = null;
let pixelU32: Uint32Array | null = null;

function getPixelBuffer(w: number, h: number): { imgData: ImageData; u32: Uint32Array } {
  if (!pixelImgData || pixelImgData.width !== w || pixelImgData.height !== h) {
    pixelLayerCanvas.width = w;
    pixelLayerCanvas.height = h;
    pixelImgData = pixelLayerCtx.createImageData(w, h);
    pixelU32 = new Uint32Array(pixelImgData.data.buffer);
  }
  return { imgData: pixelImgData, u32: pixelU32! };
}

function clamp(v: number, min = 0, max = 255): number {
  return v < min ? min : v > max ? max : v;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  if (Number.isNaN(num)) return [255, 255, 255];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

// Little-endian ABGR packed 32-bit color
function packRGBA(r: number, g: number, b: number, a = 255): number {
  return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
}

export function getTargetDimensions(media: MediaSource, aspectRatio: AspectRatioId, rotation: number, maxDim = 1100): { width: number; height: number } {
  const rotated = rotation === 90 || rotation === 270;
  const rawW = rotated ? media.height : media.width;
  const rawH = rotated ? media.width : media.height;

  let targetAspect = rawW / Math.max(1, rawH);
  if (aspectRatio !== 'free') {
    const [aw, ah] = aspectRatio.split(':').map(Number);
    if (aw && ah) targetAspect = aw / ah;
  }

  let w: number;
  let h: number;
  if (targetAspect >= 1) {
    w = Math.min(maxDim, Math.max(480, rawW));
    h = Math.round(w / targetAspect);
  } else {
    h = Math.min(maxDim, Math.max(480, rawH));
    w = Math.round(h * targetAspect);
  }
  return { width: Math.max(64, w), height: Math.max(64, h) };
}

/**
 * Draws the raw media (sample / image / video / animated gif) with crop & rotate into `sourceCanvas`
 */
export function drawSourceFrame(
  media: MediaSource,
  state: EditorState,
  width: number,
  height: number,
  time: number,
  gifFrameOverride?: number
): HTMLCanvasElement {
  if (sourceCanvas.width !== width || sourceCanvas.height !== height) {
    sourceCanvas.width = width;
    sourceCanvas.height = height;
  }

  sourceCtx.save();
  sourceCtx.clearRect(0, 0, width, height);

  if (media.kind === 'sample') {
    const scene = getSampleScene(media.sampleId);
    const rot = state.crop.rotation;
    if (rot !== 0) {
      sourceCtx.translate(width / 2, height / 2);
      sourceCtx.rotate((rot * Math.PI) / 180);
      const sw = rot === 90 || rot === 270 ? height : width;
      const sh = rot === 90 || rot === 270 ? width : height;
      sourceCtx.translate(-sw / 2, -sh / 2);
      scene.render(sourceCtx, sw, sh, time);
    } else {
      scene.render(sourceCtx, width, height, time);
    }
  } else if (media.kind === 'gif' && media.gifFrames && media.gifFrames.length > 0) {
    const frame =
      gifFrameOverride !== undefined
        ? media.gifFrames[Math.min(media.gifFrames.length - 1, Math.max(0, gifFrameOverride))]
        : getGifFrameAtTime(media.gifFrames, media.gifTotalMs || 1000, time * 1000);
    const bmp = frame.bitmap;
    const elW = bmp.width || media.width;
    const elH = bmp.height || media.height;
    const rot = state.crop.rotation;
    const effW = rot === 90 || rot === 270 ? elH : elW;
    const effH = rot === 90 || rot === 270 ? elW : elH;

    const scale = Math.max(width / Math.max(1, effW), height / Math.max(1, effH));
    const drawW = elW * scale;
    const drawH = elH * scale;

    sourceCtx.translate(width / 2, height / 2);
    if (rot !== 0) sourceCtx.rotate((rot * Math.PI) / 180);
    sourceCtx.drawImage(bmp, -drawW / 2, -drawH / 2, drawW, drawH);
  } else {
    const el = media.kind === 'video' ? media.video : media.image;
    if (el) {
      const elW = media.kind === 'video' ? (el as HTMLVideoElement).videoWidth || media.width : (el as HTMLImageElement).naturalWidth || media.width;
      const elH = media.kind === 'video' ? (el as HTMLVideoElement).videoHeight || media.height : (el as HTMLImageElement).naturalHeight || media.height;
      const rot = state.crop.rotation;
      const effW = rot === 90 || rot === 270 ? elH : elW;
      const effH = rot === 90 || rot === 270 ? elW : elH;

      const scale = Math.max(width / Math.max(1, effW), height / Math.max(1, effH));
      const drawW = elW * scale;
      const drawH = elH * scale;

      sourceCtx.translate(width / 2, height / 2);
      if (rot !== 0) sourceCtx.rotate((rot * Math.PI) / 180);
      sourceCtx.drawImage(el, -drawW / 2, -drawH / 2, drawW, drawH);
    }
  }

  sourceCtx.restore();
  return sourceCanvas;
}

// Mutable scratch globals for zero-allocation pixel grading inside tight loops
let gr = 0;
let gg = 0;
let gb = 0;
let glum = 0;

function gradePixelInPlace(
  r: number,
  g: number,
  b: number,
  bOff: number,
  cFactor: number,
  preset: EditorState['colorPreset'],
  cosHue: number,
  sinHue: number,
  hasHue: boolean,
  sat: number,
  gs: number,
  invertImg: boolean,
  tintAlpha: number,
  tintR: number,
  tintG: number,
  tintB: number,
  gradLut: Uint8Array | null
): void {
  r = clamp(cFactor * (r + bOff - 128) + 128);
  g = clamp(cFactor * (g + bOff - 128) + 128);
  b = clamp(cFactor * (b + bOff - 128) + 128);

  if (preset !== 'none') {
    switch (preset) {
      case 'bw': {
        const l = 0.299 * r + 0.587 * g + 0.114 * b;
        r = g = b = l;
        break;
      }
      case 'sepia': {
        const nr = clamp(0.393 * r + 0.769 * g + 0.189 * b);
        const ng = clamp(0.349 * r + 0.686 * g + 0.168 * b);
        const nb = clamp(0.272 * r + 0.534 * g + 0.131 * b);
        r = nr; g = ng; b = nb;
        break;
      }
      case 'warm':
        r = clamp(r * 1.12 + 10);
        g = clamp(g * 1.03);
        b = clamp(b * 0.86);
        break;
      case 'cool':
        r = clamp(r * 0.88);
        g = clamp(g * 1.02);
        b = clamp(b * 1.16 + 8);
        break;
      case 'vintage':
        r = clamp(r * 1.05 + 14);
        g = clamp(g * 0.98 + 8);
        b = clamp(b * 0.82 + 18);
        break;
      case 'fade':
        r = clamp(r * 0.85 + 28);
        g = clamp(g * 0.85 + 26);
        b = clamp(b * 0.88 + 30);
        break;
      case 'cyber':
        r = clamp(r * 1.15);
        g = clamp(g * 0.85 + 12);
        b = clamp(b * 1.25 + 16);
        break;
    }
  }

  if (hasHue) {
    const nr = clamp(
      (0.213 + cosHue * 0.787 - sinHue * 0.213) * r +
        (0.715 - cosHue * 0.715 - sinHue * 0.715) * g +
        (0.072 - cosHue * 0.072 + sinHue * 0.928) * b
    );
    const ng = clamp(
      (0.213 - cosHue * 0.213 + sinHue * 0.143) * r +
        (0.715 + cosHue * 0.285 + sinHue * 0.14) * g +
        (0.072 - cosHue * 0.072 - sinHue * 0.283) * b
    );
    const nb = clamp(
      (0.213 - cosHue * 0.213 - sinHue * 0.787) * r +
        (0.715 - cosHue * 0.715 + sinHue * 0.715) * g +
        (0.072 + cosHue * 0.928 + sinHue * 0.072) * b
    );
    r = nr; g = ng; b = nb;
  }

  if (sat !== 1) {
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    r = clamp(lum + (r - lum) * sat);
    g = clamp(lum + (g - lum) * sat);
    b = clamp(lum + (b - lum) * sat);
  }

  if (gs > 0) {
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    r = r * (1 - gs) + lum * gs;
    g = g * (1 - gs) + lum * gs;
    b = b * (1 - gs) + lum * gs;
  }

  if (invertImg) {
    r = 255 - r;
    g = 255 - g;
    b = 255 - b;
  }

  if (tintAlpha > 0) {
    r = r * (1 - tintAlpha) + tintR * tintAlpha;
    g = g * (1 - tintAlpha) + tintG * tintAlpha;
    b = b * (1 - tintAlpha) + tintB * tintAlpha;
  }

  if (gradLut) {
    const lumIdx = clamp(Math.round(0.299 * r + 0.587 * g + 0.114 * b), 0, 255) * 3;
    r = gradLut[lumIdx];
    g = gradLut[lumIdx + 1];
    b = gradLut[lumIdx + 2];
  }

  gr = r | 0;
  gg = g | 0;
  gb = b | 0;
  glum = (0.299 * gr + 0.587 * gg + 0.114 * gb) / 255;
}

function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

// Fast integer rect fill into Uint32Array
function fillRectU32(u32: Uint32Array, w: number, h: number, x0: number, y0: number, rw: number, rh: number, color: number) {
  const sx = x0 < 0 ? 0 : x0 | 0;
  const sy = y0 < 0 ? 0 : y0 | 0;
  const ex = x0 + rw > w ? w : (x0 + rw) | 0;
  const ey = y0 + rh > h ? h : (y0 + rh) | 0;
  for (let y = sy; y < ey; y++) {
    const rowOff = y * w;
    u32.fill(color, rowOff + sx, rowOff + ex);
  }
}

// Fast integer filled circle into Uint32Array (15-30x faster than ctx.arc!)
function fillCircleU32(u32: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, color: number) {
  if (r <= 0.6) {
    const ix = cx | 0;
    const iy = cy | 0;
    if (ix >= 0 && ix < w && iy >= 0 && iy < h) u32[iy * w + ix] = color;
    return;
  }
  const r2 = r * r;
  const minY = Math.max(0, Math.floor(cy - r));
  const maxY = Math.min(h - 1, Math.ceil(cy + r));
  for (let y = minY; y <= maxY; y++) {
    const dy = y - cy;
    const dxMax = Math.sqrt(Math.max(0, r2 - dy * dy));
    const minX = Math.max(0, Math.ceil(cx - dxMax));
    const maxX = Math.min(w - 1, Math.floor(cx + dxMax));
    if (maxX >= minX) {
      const rowOff = y * w;
      u32.fill(color, rowOff + minX, rowOff + maxX + 1);
    }
  }
}

/**
 * Main real-time render pipeline
 */
export function renderFrame(
  targetCanvas: HTMLCanvasElement,
  media: MediaSource,
  state: EditorState,
  time: number,
  scaleMultiplier = 1,
  maxPreviewDim = 1080,
  gifFrameOverride?: number
): void {
  const baseDim = getTargetDimensions(media, state.crop.aspectRatio, state.crop.rotation, maxPreviewDim);
  const width = Math.round(baseDim.width * scaleMultiplier);
  const height = Math.round(baseDim.height * scaleMultiplier);

  if (targetCanvas.width !== width || targetCanvas.height !== height) {
    targetCanvas.width = width;
    targetCanvas.height = height;
  }

  const ctx = targetCanvas.getContext('2d')!;
  const animTime = state.animated ? time * state.animationSpeed : 0;

  // 1. Draw raw source frame
  const sourceTime = media.kind === 'gif' ? time * state.animationSpeed : animTime;
  drawSourceFrame(media, state, width, height, sourceTime, gifFrameOverride);

  // Downsample into a tiny sample buffer so GPU->CPU getImageData readback is <0.2ms
  const rawCell = Math.max(3, Math.round(state.cellSize * scaleMultiplier));
  const style = state.style;

  // For interactive Canvas2D text styles, cap cell count to ~10,500 in live preview so small cellSize stays smooth (exports always render full density)
  const isTextDrawStyle =
    style === 'characters' ||
    style === 'block' ||
    style === 'mixed' ||
    style === 'matrix' ||
    style === 'braille' ||
    style === 'crosshatch' ||
    style === 'lego' ||
    style === 'voxel';

  let cell = rawCell;
  if (scaleMultiplier === 1 && isTextDrawStyle) {
    const maxLiveCells = 10500;
    const estCells = (width / cell) * (height / cell);
    if (estCells > maxLiveCells) {
      cell = Math.ceil(Math.sqrt((width * height) / maxLiveCells));
    }
  }

  const fineFactor =
    style === 'braille' || style === 'dither' || style === 'posterize' || style === 'edge'
      ? Math.max(1, Math.floor(cell / 4))
      : Math.max(1, Math.floor(cell / 2));
  const sampleW = Math.max(16, Math.ceil(width / fineFactor));
  const sampleH = Math.max(16, Math.ceil(height / fineFactor));
  if (sampleCanvas.width !== sampleW || sampleCanvas.height !== sampleH) {
    sampleCanvas.width = sampleW;
    sampleCanvas.height = sampleH;
  }
  sampleCtx.drawImage(sourceCanvas, 0, 0, sampleW, sampleH);
  const srcData = sampleCtx.getImageData(0, 0, sampleW, sampleH).data;
  const scaleX = sampleW / width;
  const scaleY = sampleH / height;

  // Precompute grading constants once per frame
  const bOff = state.brightness * 2.55;
  const cFactor = (259 * (state.contrast * 2.55 + 255)) / (255 * (259 - state.contrast * 2.55));
  const preset = state.colorPreset;
  const hasHue = state.hue !== 0;
  const rad = (state.hue * Math.PI) / 180;
  const cosHue = hasHue ? Math.cos(rad) : 1;
  const sinHue = hasHue ? Math.sin(rad) : 0;
  const sat = state.saturation / 100;
  const gs = state.grayscale / 100;
  const invertImg = state.invertImage;
  const tintAlpha = state.tintOpacity / 100;
  const [tintR, tintG, tintB] = hexToRgb(state.tintColor);
  const [monoR, monoG, monoB] = hexToRgb(state.fgColor);
  const [bgR, bgG, bgB] = hexToRgb(state.bgColor || '#050507');
  const gradLut = getGradientLut(state.gradientMap);
  const hideShadowThreshold = state.hideShadows / 100;
  const coverageLimit = state.coverage / 100;

  const sampleAt = (px: number, py: number) => {
    const x = clamp((px * scaleX) | 0, 0, sampleW - 1);
    const y = clamp((py * scaleY) | 0, 0, sampleH - 1);
    const i = (y * sampleW + x) * 4;
    gradePixelInPlace(
      srcData[i], srcData[i + 1], srcData[i + 2],
      bOff, cFactor, preset, cosHue, sinHue, hasHue, sat, gs, invertImg,
      tintAlpha, tintR, tintG, tintB, gradLut
    );
  };

  // Fast-path Uint32Array styles (blazing fast even at cellSize = 4px -> 50,000 cells in ~2-4ms!)
  const isFastPixelStyle =
    style === 'halftone' ||
    style === 'dots' ||
    style === 'led' ||
    style === 'pixel' ||
    style === 'mosaic' ||
    style === 'dither' ||
    style === 'posterize' ||
    style === 'stippling' ||
    style === 'lines' ||
    style === 'cross' ||
    style === 'crt' ||
    style === 'edge';

  const cols = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);

  // 2. Backdrop pass
  const directU32Bg =
    isFastPixelStyle &&
    state.backdropMode === 'black' &&
    state.blendMode === 'source-over' &&
    state.charOpacity === 100;

  if (!directU32Bg) {
    ctx.save();
    ctx.clearRect(0, 0, width, height);
    if (state.backdropMode === 'black') {
      ctx.fillStyle = state.bgColor || '#050507';
      ctx.fillRect(0, 0, width, height);
    } else if (state.backdropMode === 'original') {
      ctx.globalAlpha = state.backdropOpacity / 100;
      ctx.drawImage(sourceCanvas, 0, 0, width, height);
    } else if (state.backdropMode === 'blurred') {
      ctx.fillStyle = state.bgColor || '#050507';
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = state.backdropOpacity / 100;
      if (state.backdropSoftness > 0) {
        ctx.filter = `blur(${Math.round(state.backdropSoftness * scaleMultiplier)}px)`;
      }
      ctx.drawImage(sourceCanvas, 0, 0, width, height);
      ctx.filter = 'none';
    }
    ctx.restore();
  }

  // 3. Main style pass
  if (isFastPixelStyle) {
    const { imgData, u32 } = getPixelBuffer(width, height);
    u32.fill(directU32Bg ? packRGBA(bgR, bgG, bgB, 255) : 0);

    if (style === 'halftone' || style === 'dots' || style === 'led') {
      const shimmerSeed = state.animated && state.animationMode === 'shimmer' ? Math.floor(animTime * 10) : 0;
      const isWave = state.animated && state.animationMode === 'wave';
      const isShimmer = state.animated && state.animationMode === 'shimmer';

      for (let row = 0; row < rows; row++) {
        const cy = row * cell + cell * 0.5;
        const stagger = style === 'halftone' && (row & 1) === 1 ? cell * 0.5 : 0;
        for (let col = 0; col < cols; col++) {
          const cx = col * cell + cell * 0.5 + stagger;
          if (cx >= width) continue;
          sampleAt(cx, cy);
          let lum = glum;
          if (isShimmer) {
            lum = clamp(lum + (hash2d(col, row, shimmerSeed) - 0.5) * 0.06, 0, 1);
          } else if (isWave) {
            lum = clamp(lum + Math.sin(col * 0.2 + row * 0.15 + animTime * 3) * 0.08, 0, 1);
          }
          if (lum < hideShadowThreshold) continue;
          if (coverageLimit < 1 && hash2d(col, row, 2) > coverageLimit) continue;

          const fr = state.monoColor ? monoR : gr;
          const fg = state.monoColor ? monoG : gg;
          const fb = state.monoColor ? monoB : gb;

          if (style === 'led') {
            const outerR = cell * 0.42;
            const innerR = cell * 0.25;
            fillCircleU32(u32, width, height, cx, cy, outerR, packRGBA((fr * 0.45) | 0, (fg * 0.45) | 0, (fb * 0.45) | 0, 255));
            fillCircleU32(u32, width, height, cx, cy, innerR, packRGBA(clamp(fr + 40), clamp(fg + 40), clamp(fb + 40), 255));
          } else {
            const sizeLum = state.invertMapping ? 1 - lum : lum;
            const radius = sizeLum * cell * (style === 'halftone' ? 0.54 : 0.46);
            fillCircleU32(u32, width, height, cx, cy, radius, packRGBA(fr, fg, fb, 255));
          }
        }
      }
    } else if (style === 'pixel' || style === 'mosaic') {
      const gap = style === 'mosaic' ? Math.max(1, Math.round(cell * 0.16)) : 0;
      const halfGap = (gap * 0.5) | 0;
      const box = Math.max(1, cell - gap);
      for (let row = 0; row < rows; row++) {
        const y = row * cell;
        for (let col = 0; col < cols; col++) {
          const x = col * cell;
          sampleAt(x + cell * 0.5, y + cell * 0.5);
          if (glum < hideShadowThreshold) continue;
          const color = state.monoColor ? packRGBA(monoR, monoG, monoB, 255) : packRGBA(gr, gg, gb, 255);
          fillRectU32(u32, width, height, x + halfGap, y + halfGap, box, box, color);
        }
      }
    } else if (style === 'dither' || style === 'posterize') {
      const step = Math.max(2, Math.round(cell * 0.45));
      for (let y = 0; y < height; y += step) {
        const by = Math.floor(y / step) & 3;
        for (let x = 0; x < width; x += step) {
          const bx = Math.floor(x / step) & 3;
          sampleAt(x + step * 0.5, y + step * 0.5);
          if (style === 'dither') {
            const threshold = BAYER_4X4[by][bx];
            const pass = state.invertMapping ? glum < threshold : glum > threshold;
            if (!pass) continue;
            const color = state.monoColor ? packRGBA(monoR, monoG, monoB, 255) : packRGBA(gr, gg, gb, 255);
            fillRectU32(u32, width, height, x, y, step, step, color);
          } else {
            const qr = Math.round((gr / 255) * 4) * 63.75;
            const qg = Math.round((gg / 255) * 4) * 63.75;
            const qb = Math.round((gb / 255) * 4) * 63.75;
            fillRectU32(u32, width, height, x, y, step, step, packRGBA(qr | 0, qg | 0, qb | 0, 255));
          }
        }
      }
    } else if (style === 'stippling') {
      const seed = state.animated ? Math.floor(animTime * 4) : 1;
      const dotSz = Math.max(1, Math.round(cell * 0.16));
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const cx = col * cell + cell * 0.5;
          const cy = row * cell + cell * 0.5;
          sampleAt(cx, cy);
          if (glum < hideShadowThreshold) continue;
          const count = Math.round((state.invertMapping ? 1 - glum : glum) * 6);
          const color = state.monoColor ? packRGBA(monoR, monoG, monoB, 255) : packRGBA(gr, gg, gb, 255);
          for (let k = 0; k < count; k++) {
            const jx = (hash2d(col * 7 + k, row, seed) - 0.5) * cell;
            const jy = (hash2d(col, row * 11 + k, seed + 3) - 0.5) * cell;
            fillRectU32(u32, width, height, (cx + jx) | 0, (cy + jy) | 0, dotSz, dotSz, color);
          }
        }
      }
    } else if (style === 'lines' || style === 'cross') {
      const thick = Math.max(1, Math.round(cell * 0.16));
      for (let row = 0; row < rows; row++) {
        const cy = row * cell + cell * 0.5;
        for (let col = 0; col < cols; col++) {
          const cx = col * cell + cell * 0.5;
          sampleAt(cx, cy);
          if (glum < hideShadowThreshold) continue;
          const v = state.invertMapping ? 1 - glum : glum;
          const color = state.monoColor ? packRGBA(monoR, monoG, monoB, 255) : packRGBA(gr, gg, gb, 255);
          if (style === 'lines') {
            const barH = Math.max(1, Math.round(v * cell * 0.85));
            fillRectU32(u32, width, height, col * cell, (cy - barH * 0.5) | 0, cell, barH, color);
          } else {
            const arm = Math.round(v * cell * 0.48);
            fillRectU32(u32, width, height, (cx - arm) | 0, (cy - thick * 0.5) | 0, arm * 2, thick, color);
            fillRectU32(u32, width, height, (cx - thick * 0.5) | 0, (cy - arm) | 0, thick, arm * 2, color);
          }
        }
      }
    } else if (style === 'crt') {
      const subW = Math.max(1, Math.floor(cell / 3));
      const hBar = Math.max(1, cell - 2);
      for (let row = 0; row < rows; row++) {
        const y = row * cell;
        for (let col = 0; col < cols; col++) {
          const x = col * cell;
          sampleAt(x + cell * 0.5, y + cell * 0.5);
          if (glum < hideShadowThreshold) continue;
          fillRectU32(u32, width, height, x, y, subW, hBar, packRGBA(gr, 0, 0, 255));
          fillRectU32(u32, width, height, x + subW, y, subW, hBar, packRGBA(0, gg, 0, 255));
          fillRectU32(u32, width, height, x + subW * 2, y, subW, hBar, packRGBA(0, 0, gb, 255));
        }
      }
    } else if (style === 'edge') {
      const step = Math.max(2, Math.round(cell * 0.55));
      for (let y = step; y < height - step; y += step) {
        for (let x = step; x < width - step; x += step) {
          sampleAt(x - step, y);
          const lLum = glum;
          sampleAt(x + step, y);
          const rLum = glum;
          sampleAt(x, y - step);
          const uLum = glum;
          sampleAt(x, y + step);
          const dLum = glum;
          const mag = Math.min(1, Math.hypot(rLum - lLum, dLum - uLum) * 3.2);
          if (mag < 0.14) continue;
          sampleAt(x, y);
          const fr = state.monoColor ? monoR : gr;
          const fg = state.monoColor ? monoG : gg;
          const fb = state.monoColor ? monoB : gb;
          fillRectU32(
            u32,
            width,
            height,
            x,
            y,
            step,
            step,
            packRGBA(clamp((fr * 1.25 * mag) | 0), clamp((fg * 1.25 * mag) | 0), clamp((fb * 1.25 * mag) | 0), 255)
          );
        }
      }
    }

    if (state.dotGridOverlay) {
      const dotColor = packRGBA(255, 255, 255, 42);
      for (let gy = 0; gy < height; gy += cell) {
        const rowOff = gy * width;
        for (let gx = 0; gx < width; gx += cell) {
          u32[rowOff + gx] = dotColor;
        }
      }
    }

    if (directU32Bg) {
      ctx.putImageData(imgData, 0, 0);
    } else {
      pixelLayerCtx.putImageData(imgData, 0, 0);
      ctx.save();
      ctx.globalCompositeOperation = state.blendMode;
      ctx.globalAlpha = state.charOpacity / 100;
      ctx.drawImage(pixelLayerCanvas, 0, 0);
      ctx.restore();
    }
  } else {
    // Canvas2D vector/text styles (characters, block, mixed, matrix, braille, lego, voxel, crosshatch)
    ctx.save();
    ctx.globalCompositeOperation = state.blendMode;
    ctx.globalAlpha = state.charOpacity / 100;

    const activeChars = (state.customChars && state.customChars.length > 0
      ? state.customChars
      : CHARSETS[state.charset]?.chars || '@#S08Xx+=-;:. ');

    let lastFill = '';
    const setFill = (r: number, g: number, b: number) => {
      // Quantize to multiples of 4 to increase fillStyle cache hits
      const key = `rgb(${r & 252},${g & 252},${b & 252})`;
      if (key !== lastFill) {
        lastFill = key;
        ctx.fillStyle = key;
      }
    };

    if (style === 'characters' || style === 'block' || style === 'mixed' || style === 'matrix') {
      const ramp =
        style === 'block'
          ? '█▓▒░ '
          : style === 'mixed'
          ? '█▓▒#@%*=+:-. '
          : style === 'matrix'
          ? 'ｦｱｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄ0123456789:. '
          : activeChars;

      ctx.font = `600 ${Math.round(cell * 1.08)}px "JetBrains Mono", "Cascadia Mono", Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const frameSeed = state.animated ? Math.floor(animTime * 8) : 0;
      if (state.monoColor && style !== 'matrix') {
        setFill(monoR, monoG, monoB);
      }

      for (let row = 0; row < rows; row++) {
        const cy = row * cell + cell * 0.5;
        for (let col = 0; col < cols; col++) {
          const cx = col * cell + cell * 0.5;
          sampleAt(cx, cy);
          let lum = glum;

          if (state.animated && state.animationMode === 'wave') {
            lum = clamp(lum + Math.sin(col * 0.25 + animTime * 3.5) * 0.08, 0, 1);
          } else if (state.animated && state.animationMode === 'pulse') {
            lum = clamp(lum * (0.9 + 0.18 * Math.sin(animTime * 2.5)), 0, 1);
          }

          if (lum < hideShadowThreshold) continue;
          if (coverageLimit < 1 && hash2d(col, row, 1) > coverageLimit) continue;

          let mapped = state.invertMapping ? lum : 1 - lum;
          if (state.randomizeChars) {
            mapped = clamp(mapped + (hash2d(col, row, frameSeed) - 0.5) * 0.28, 0, 0.999);
          }

          let charIdx = Math.min(ramp.length - 1, Math.max(0, Math.floor(mapped * ramp.length)));

          if (style === 'matrix') {
            const dropY = (animTime * 14 + hash2d(col, 0, 7) * rows) % rows;
            const dist = (row - dropY + rows) % rows;
            const trail = Math.max(0, 1 - dist / 14);
            charIdx = Math.floor(hash2d(col, row, Math.floor(animTime * 6)) * (ramp.length - 2));
            const boost = trail > 0.85 ? 255 : Math.min(255, gg * 1.3 + trail * 130);
            if (trail > 0.9) setFill(220, 255, 230);
            else setFill((gr * 0.2) | 0, boost | 0, (gb * 0.35 + trail * 45) | 0);
          } else if (!state.monoColor) {
            setFill(gr, gg, gb);
          }

          const ch = ramp[charIdx];
          if (ch !== ' ') {
            ctx.fillText(ch, cx, cy);
          }
        }
      }
    } else if (style === 'braille') {
      const bW = Math.max(4, cell);
      const bH = Math.round(bW * 1.65);
      ctx.font = `${Math.round(bH * 0.95)}px "Segoe UI Symbol", "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const dotBits = [
        [0, 0, 0x01],
        [0, 1, 0x02],
        [0, 2, 0x04],
        [1, 0, 0x08],
        [1, 1, 0x10],
        [1, 2, 0x20],
        [0, 3, 0x40],
        [1, 3, 0x80],
      ];
      const threshold = Math.max(0.18, hideShadowThreshold + 0.18);
      if (state.monoColor) setFill(monoR, monoG, monoB);

      for (let y = 0; y < height; y += bH) {
        for (let x = 0; x < width; x += bW) {
          let mask = 0;
          let ar = 0, ag = 0, ab = 0, count = 0;
          for (let d = 0; d < 8; d++) {
            const [dx, dy, bit] = dotBits[d];
            sampleAt(x + (dx + 0.5) * (bW / 2), y + (dy + 0.5) * (bH / 4));
            const active = state.invertMapping ? glum < threshold : glum >= threshold;
            if (active) {
              mask |= bit;
              ar += gr; ag += gg; ab += gb; count++;
            }
          }
          if (mask === 0) continue;
          if (!state.monoColor) setFill((ar / count) | 0, (ag / count) | 0, (ab / count) | 0);
          ctx.fillText(String.fromCharCode(0x2800 + mask), x + bW / 2, y + bH / 2);
        }
      }
    } else if (style === 'lego' || style === 'voxel') {
      for (let row = 0; row < rows; row++) {
        const y = row * cell;
        for (let col = 0; col < cols; col++) {
          const x = col * cell;
          sampleAt(x + cell * 0.5, y + cell * 0.5);
          if (glum < hideShadowThreshold) continue;
          const fr = state.monoColor ? monoR : gr;
          const fg = state.monoColor ? monoG : gg;
          const fb = state.monoColor ? monoB : gb;

          if (style === 'lego') {
            ctx.fillStyle = `rgb(${fr},${fg},${fb})`;
            ctx.fillRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
            ctx.fillStyle = 'rgba(255,255,255,0.18)';
            ctx.fillRect(x + 0.5, y + 0.5, cell - 1, Math.max(1, cell * 0.12));
            ctx.fillStyle = 'rgba(0,0,0,0.28)';
            ctx.fillRect(x + 0.5, y + cell - Math.max(1, cell * 0.14), cell - 1, Math.max(1, cell * 0.14));
            const sr = cell * 0.28;
            ctx.fillStyle = `rgb(${clamp(fr + 24)},${clamp(fg + 24)},${clamp(fb + 24)})`;
            ctx.beginPath();
            ctx.arc(x + cell * 0.5, y + cell * 0.5, sr, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const lift = Math.round(glum * cell * 0.9);
            const wBox = cell - 1;
            ctx.fillStyle = `rgb(${(fr * 0.45) | 0},${(fg * 0.45) | 0},${(fb * 0.45) | 0})`;
            ctx.fillRect(x, y - lift + wBox * 0.3, wBox, lift + wBox * 0.7);
            ctx.fillStyle = `rgb(${clamp((fr * 1.15) | 0)},${clamp((fg * 1.15) | 0)},${clamp((fb * 1.15) | 0)})`;
            ctx.fillRect(x, y - lift, wBox, wBox * 0.85);
          }
        }
      }
    } else if (style === 'crosshatch') {
      ctx.lineWidth = Math.max(1, cell * 0.12);
      for (let row = 0; row < rows; row++) {
        const y = row * cell;
        for (let col = 0; col < cols; col++) {
          const x = col * cell;
          sampleAt(x + cell * 0.5, y + cell * 0.5);
          const v = state.invertMapping ? 1 - glum : glum;
          if (v < hideShadowThreshold + 0.08) continue;
          const fr = state.monoColor ? monoR : gr;
          const fg = state.monoColor ? monoG : gg;
          const fb = state.monoColor ? monoB : gb;
          ctx.strokeStyle = `rgb(${fr},${fg},${fb})`;
          ctx.beginPath();
          if (v > 0.18) { ctx.moveTo(x, y + cell); ctx.lineTo(x + cell, y); }
          if (v > 0.42) { ctx.moveTo(x, y); ctx.lineTo(x + cell, y + cell); }
          if (v > 0.68) { ctx.moveTo(x, y + cell * 0.5); ctx.lineTo(x + cell, y + cell * 0.5); }
          if (v > 0.86) { ctx.moveTo(x + cell * 0.5, y); ctx.lineTo(x + cell * 0.5, y + cell); }
          ctx.stroke();
        }
      }
    }

    if (state.dotGridOverlay) {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      for (let gy = 0; gy < height; gy += cell) {
        for (let gx = 0; gx < width; gx += cell) {
          ctx.fillRect(gx, gy, 1, 1);
        }
      }
    }

    ctx.restore();
  }

  // 4. Text overlay
  if (state.textOverlay.enabled && state.textOverlay.text.trim()) {
    ctx.save();
    ctx.globalAlpha = state.textOverlay.opacity / 100;
    ctx.fillStyle = state.textOverlay.color;
    ctx.font = `700 ${Math.round(state.textOverlay.fontSize * scaleMultiplier)}px "JetBrains Mono", Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 14 * scaleMultiplier;
    ctx.fillText(
      state.textOverlay.text,
      (state.textOverlay.x / 100) * width,
      (state.textOverlay.y / 100) * height
    );
    ctx.restore();
  }

  // 5. Post FX stack
  applyPostFx(ctx, targetCanvas, state, animTime, scaleMultiplier);
}

function applyPostFx(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  state: EditorState,
  time: number,
  scale: number
) {
  const { postFx } = state;
  const w = canvas.width;
  const h = canvas.height;

  const needsBuffer = postFx.bloom || postFx.chromatic || postFx.glitch;
  if (needsBuffer) {
    if (postCanvas.width !== w || postCanvas.height !== h) {
      postCanvas.width = w;
      postCanvas.height = h;
    }
    postCtx.clearRect(0, 0, w, h);
    postCtx.drawImage(canvas, 0, 0);
  }

  if (postFx.bloom && postFx.bloomAmount > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = (postFx.bloomAmount / 100) * 0.75;
    ctx.filter = `blur(${Math.round(12 * scale)}px)`;
    ctx.drawImage(postCanvas, 0, 0);
    ctx.restore();
  }

  if (postFx.chromatic && postFx.chromaticAmount > 0) {
    const shift = Math.round(postFx.chromaticAmount * scale);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.42;
    ctx.drawImage(postCanvas, -shift, 0);
    ctx.drawImage(postCanvas, shift, 0);
    ctx.restore();
  }

  if (postFx.glitch && postFx.glitchAmount > 0) {
    const sliceCount = Math.max(2, Math.round((postFx.glitchAmount / 100) * 14));
    const seed = Math.floor(time * 12) + 1;
    for (let i = 0; i < sliceCount; i++) {
      const sy = Math.floor(hash2d(i, 1, seed) * h);
      const sh = Math.max(4, Math.floor(hash2d(i, 2, seed) * (h * 0.06)));
      const dx = Math.round((hash2d(i, 3, seed) - 0.5) * postFx.glitchAmount * 1.4 * scale);
      ctx.drawImage(postCanvas, 0, sy, w, sh, dx, sy, w, sh);
    }
  }

  if (postFx.scanlines && postFx.scanlinesAmount > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${(postFx.scanlinesAmount / 100) * 0.65})`;
    const step = Math.max(2, Math.round(3 * scale));
    for (let y = 0; y < h; y += step) {
      ctx.fillRect(0, y, w, Math.max(1, Math.round(scale)));
    }
    ctx.restore();
  }

  if (postFx.filmGrain && postFx.filmGrainAmount > 0) {
    ctx.save();
    const count = Math.round((w * h) / 280);
    const alpha = (postFx.filmGrainAmount / 100) * 0.22;
    const seed = Math.floor(time * 24) + 1;
    for (let i = 0; i < count; i++) {
      const gx = hash2d(i, 11, seed) * w;
      const gy = hash2d(i, 23, seed) * h;
      ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
      ctx.fillRect(gx, gy, Math.max(1, scale), Math.max(1, scale));
    }
    ctx.restore();
  }

  if (postFx.crtCurvature) {
    ctx.save();
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.lineWidth = Math.max(16, w * 0.035);
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, Math.min(w, h) * 0.08);
    ctx.stroke();
    ctx.restore();
  }

  if (postFx.vignette && postFx.vignetteAmount > 0) {
    ctx.save();
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.26, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${(postFx.vignetteAmount / 100) * 0.92})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

/**
 * Generates pure text / colored grid cells for TXT, HTML, SVG, and Markdown exports
 */
export interface ExportCell {
  ch: string;
  r: number;
  g: number;
  b: number;
}

export function extractAsciiGrid(media: MediaSource, state: EditorState, time: number): { cols: number; rows: number; grid: ExportCell[][] } {
  const { width, height } = getTargetDimensions(media, state.crop.aspectRatio, state.crop.rotation, 960);
  drawSourceFrame(media, state, width, height, state.animated ? time : 0);

  const cell = Math.max(4, state.cellSize);
  const cols = Math.floor(width / cell);
  const rows = Math.floor(height / (cell * 1.45));

  if (sampleCanvas.width !== cols || sampleCanvas.height !== rows) {
    sampleCanvas.width = cols;
    sampleCanvas.height = rows;
  }
  sampleCtx.drawImage(sourceCanvas, 0, 0, cols, rows);
  const srcData = sampleCtx.getImageData(0, 0, cols, rows).data;

  const bOff = state.brightness * 2.55;
  const cFactor = (259 * (state.contrast * 2.55 + 255)) / (255 * (259 - state.contrast * 2.55));
  const hasHue = state.hue !== 0;
  const rad = (state.hue * Math.PI) / 180;
  const cosHue = hasHue ? Math.cos(rad) : 1;
  const sinHue = hasHue ? Math.sin(rad) : 0;
  const sat = state.saturation / 100;
  const gs = state.grayscale / 100;
  const tintAlpha = state.tintOpacity / 100;
  const [tintR, tintG, tintB] = hexToRgb(state.tintColor);
  const [monoR, monoG, monoB] = hexToRgb(state.fgColor);
  const gradLut = getGradientLut(state.gradientMap);

  const ramp =
    state.style === 'block'
      ? '█▓▒░ '
      : state.style === 'braille'
      ? '⣿⣾⣽⣻⢿⡿⣟⣯⣷⣶⣤⣀⠂ '
      : state.style === 'dots' || state.style === 'halftone'
      ? '●◉◎○◦•· '
      : state.customChars || CHARSETS[state.charset]?.chars || '@#S08Xx+=-;:. ';

  const grid: ExportCell[][] = [];
  for (let row = 0; row < rows; row++) {
    const line: ExportCell[] = [];
    for (let col = 0; col < cols; col++) {
      const i = (row * cols + col) * 4;
      gradePixelInPlace(
        srcData[i], srcData[i + 1], srcData[i + 2],
        bOff, cFactor, state.colorPreset, cosHue, sinHue, hasHue, sat, gs, state.invertImage,
        tintAlpha, tintR, tintG, tintB, gradLut
      );
      const mapped = state.invertMapping ? glum : 1 - glum;
      const idx = Math.min(ramp.length - 1, Math.max(0, Math.floor(mapped * ramp.length)));
      line.push({
        ch: glum < state.hideShadows / 100 ? ' ' : ramp[idx],
        r: state.monoColor ? monoR : gr,
        g: state.monoColor ? monoG : gg,
        b: state.monoColor ? monoB : gb,
      });
    }
    grid.push(line);
  }
  return { cols, rows, grid };
}

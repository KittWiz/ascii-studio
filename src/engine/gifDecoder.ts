import { parseGIF, decompressFrames } from 'gifuct-js';

export interface DecodedGifFrame {
  bitmap: ImageBitmap;
  durationMs: number;
}

export interface DecodedGif {
  frames: DecodedGifFrame[];
  totalDurationMs: number;
  width: number;
  height: number;
}

/**
 * Pure-JS fallback GIF decoder using gifuct-js (ensures full animated GIF support on Linux WebKitGTK / Safari).
 */
async function decodeGifWithGifuct(buffer: ArrayBuffer): Promise<DecodedGif | null> {
  try {
    const parsed = parseGIF(buffer);
    const rawFrames = decompressFrames(parsed, true);
    if (!rawFrames || rawFrames.length <= 1) return null;

    const width = parsed.lsd.width || rawFrames[0].dims.width || 640;
    const height = parsed.lsd.height || rawFrames[0].dims.height || 480;

    const compCanvas = document.createElement('canvas');
    compCanvas.width = width;
    compCanvas.height = height;
    const compCtx = compCanvas.getContext('2d')!;

    const patchCanvas = document.createElement('canvas');
    const patchCtx = patchCanvas.getContext('2d')!;

    const maxFrames = Math.min(rawFrames.length, 300);
    const frames: DecodedGifFrame[] = [];
    let totalDurationMs = 0;

    for (let i = 0; i < maxFrames; i++) {
      const f = rawFrames[i];
      const { left, top, width: fw, height: fh } = f.dims;

      if (i > 0 && rawFrames[i - 1].disposalType === 2) {
        const prev = rawFrames[i - 1].dims;
        compCtx.clearRect(prev.left, prev.top, prev.width, prev.height);
      }

      if (fw > 0 && fh > 0 && f.patch) {
        patchCanvas.width = fw;
        patchCanvas.height = fh;
        const imgData = new ImageData(new Uint8ClampedArray(f.patch), fw, fh);
        patchCtx.putImageData(imgData, 0, 0);
        compCtx.drawImage(patchCanvas, left, top);
      }

      const bitmap = await createImageBitmap(compCanvas);
      const durationMs = Math.max(20, Math.round(f.delay || 100));
      frames.push({ bitmap, durationMs });
      totalDurationMs += durationMs;
    }

    return { frames, totalDurationMs, width, height };
  } catch (err) {
    console.warn('gifuct-js decode failed:', err);
    return null;
  }
}

/**
 * Decodes all frames of an animated GIF.
 * Uses native WebCodecs ImageDecoder when available (Windows WebView2 / Chromium),
 * and automatically falls back to pure-JS gifuct-js (Linux WebKitGTK / macOS WKWebView).
 */
export async function decodeAnimatedGif(file: File): Promise<DecodedGif | null> {
  const buffer = await file.arrayBuffer();

  const ImageDecoderCtor = (window as unknown as {
    ImageDecoder?: new (init: { data: BufferSource; type: string }) => {
      tracks: { ready: Promise<void>; selectedTrack?: { frameCount: number } };
      decode: (opts: { frameIndex: number }) => Promise<{
        image: VideoFrame & {
          duration?: number | null;
          displayWidth?: number;
          displayHeight?: number;
          codedWidth?: number;
          codedHeight?: number;
          close: () => void;
        };
      }>;
      close: () => void;
    };
  }).ImageDecoder;

  if (ImageDecoderCtor) {
    const decoder = new ImageDecoderCtor({ data: buffer, type: file.type || 'image/gif' });
    try {
      await decoder.tracks.ready;
      const frameCount = decoder.tracks.selectedTrack?.frameCount ?? 1;
      if (frameCount <= 1) {
        decoder.close();
        return null;
      }

      const maxFrames = Math.min(frameCount, 300);
      const frames: DecodedGifFrame[] = [];
      let totalDurationMs = 0;
      let width = 0;
      let height = 0;

      for (let i = 0; i < maxFrames; i++) {
        const result = await decoder.decode({ frameIndex: i });
        const vf = result.image;
        if (i === 0) {
          width = vf.displayWidth || vf.codedWidth || 640;
          height = vf.displayHeight || vf.codedHeight || 480;
        }
        const rawMs = vf.duration ? vf.duration / 1000 : 100;
        const durationMs = Math.max(20, Math.round(rawMs));
        const bitmap = await createImageBitmap(vf);
        vf.close();

        frames.push({ bitmap, durationMs });
        totalDurationMs += durationMs;
      }

      decoder.close();
      return { frames, totalDurationMs, width, height };
    } catch (err) {
      try {
        decoder.close();
      } catch {
        // ignore
      }
      console.warn('ImageDecoder failed, falling back to gifuct-js:', err);
    }
  }

  return decodeGifWithGifuct(buffer);
}

export function getGifFrameAtTime(
  frames: DecodedGifFrame[],
  totalDurationMs: number,
  elapsedMs: number
): { index: number; bitmap: ImageBitmap } {
  if (frames.length === 0) {
    throw new Error('Empty GIF frames');
  }
  const t = ((elapsedMs % totalDurationMs) + totalDurationMs) % totalDurationMs;
  let acc = 0;
  for (let i = 0; i < frames.length; i++) {
    acc += frames[i].durationMs;
    if (t < acc) {
      return { index: i, bitmap: frames[i].bitmap };
    }
  }
  return { index: frames.length - 1, bitmap: frames[frames.length - 1].bitmap };
}

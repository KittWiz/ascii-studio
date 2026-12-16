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
 * Decodes all frames of an animated GIF using the browser/Electron native WebCodecs ImageDecoder API.
 * Returns null if the GIF only has 1 frame or ImageDecoder is unavailable.
 */
export async function decodeAnimatedGif(file: File): Promise<DecodedGif | null> {
  const ImageDecoderCtor = (window as unknown as {
    ImageDecoder?: new (init: { data: BufferSource; type: string }) => {
      tracks: { ready: Promise<void>; selectedTrack?: { frameCount: number } };
      decode: (opts: { frameIndex: number }) => Promise<{
        image: VideoFrame & { duration?: number | null; displayWidth?: number; displayHeight?: number; codedWidth?: number; codedHeight?: number; close: () => void };
      }>;
      close: () => void;
    };
  }).ImageDecoder;

  if (!ImageDecoderCtor) return null;

  const buffer = await file.arrayBuffer();
  const decoder = new ImageDecoderCtor({ data: buffer, type: file.type || 'image/gif' });

  try {
    await decoder.tracks.ready;
    const frameCount = decoder.tracks.selectedTrack?.frameCount ?? 1;
    if (frameCount <= 1) {
      decoder.close();
      return null;
    }

    // Cap extreme GIFs at 300 frames to keep RAM usage healthy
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
      // WebCodecs VideoFrame.duration is in microseconds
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
    console.warn('Animated GIF decode fallback:', err);
    return null;
  }
}

export function getGifFrameAtTime(frames: DecodedGifFrame[], totalDurationMs: number, elapsedMs: number): { index: number; bitmap: ImageBitmap } {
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

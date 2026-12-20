import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import { EditorState, MediaSource } from '../types/editor';
import { extractAsciiGrid, renderFrame } from './renderer';

function isTauriEnv(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function saveText(defaultPath: string, extName: string, ext: string, content: string): Promise<boolean> {
  if (isTauriEnv()) {
    const { save } = await import('@tauri-apps/plugin-dialog');
    const { writeTextFile } = await import('@tauri-apps/plugin-fs');
    const filePath = await save({
      defaultPath,
      filters: [{ name: extName, extensions: [ext] }],
    });
    if (!filePath) return false;
    await writeTextFile(filePath, content);
    return true;
  }
  if (window.electronAPI?.saveTextFile) {
    const res = await window.electronAPI.saveTextFile({
      defaultPath,
      filters: [{ name: extName, extensions: [ext] }],
      content,
    });
    return res.saved;
  }
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = defaultPath;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}

async function saveBlob(defaultPath: string, extName: string, ext: string, blob: Blob): Promise<boolean> {
  if (isTauriEnv()) {
    const { save } = await import('@tauri-apps/plugin-dialog');
    const { writeFile } = await import('@tauri-apps/plugin-fs');
    const filePath = await save({
      defaultPath,
      filters: [{ name: extName, extensions: [ext] }],
    });
    if (!filePath) return false;
    const bytes = new Uint8Array(await blob.arrayBuffer());
    await writeFile(filePath, bytes);
    return true;
  }
  if (window.electronAPI?.saveBinaryFile) {
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        resolve(result.split(',')[1] || '');
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    const res = await window.electronAPI.saveBinaryFile({
      defaultPath,
      filters: [{ name: extName, extensions: [ext] }],
      base64,
    });
    return res.saved;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = defaultPath;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}

export async function exportImage(
  media: MediaSource,
  state: EditorState,
  time: number,
  format: 'png' | 'jpg',
  scale: 1 | 2 | 3 | 4
): Promise<boolean> {
  const offscreen = document.createElement('canvas');
  renderFrame(offscreen, media, state, time, scale);

  const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const blob = await new Promise<Blob | null>((resolve) =>
    offscreen.toBlob((b) => resolve(b), mime, format === 'jpg' ? 0.94 : undefined)
  );
  if (!blob) return false;

  const baseName = (media.name || 'ascii-studio').replace(/\.[^.]+$/, '');
  return saveBlob(`${baseName}-${state.style}-${scale}x.${format}`, format.toUpperCase(), format, blob);
}

export interface GifExportOptions {
  maxDim: 480 | 720 | 1080;
  fps: 10 | 15 | 20 | 24;
  durationSec: number;
  fullGifLoop: boolean;
}

export async function exportAnimatedGif(
  media: MediaSource,
  state: EditorState,
  opts: GifExportOptions,
  onProgress?: (pct: number) => void
): Promise<boolean> {
  const offscreen = document.createElement('canvas');
  const ctx = offscreen.getContext('2d', { willReadFrequently: true })!;
  const gif = GIFEncoder();

  const useOriginalGifFrames =
    media.kind === 'gif' &&
    opts.fullGifLoop &&
    media.gifFrames &&
    media.gifFrames.length > 0;

  if (useOriginalGifFrames && media.gifFrames) {
    const frames = media.gifFrames;
    let accTimeSec = 0;
    for (let i = 0; i < frames.length; i++) {
      const delayMs = Math.max(20, Math.round(frames[i].durationMs / Math.max(0.1, state.animationSpeed)));
      renderFrame(offscreen, media, state, accTimeSec, 1, opts.maxDim, i);
      accTimeSec += delayMs / 1000;

      const { width, height } = offscreen;
      const rgba = ctx.getImageData(0, 0, width, height).data;
      const palette = quantize(rgba, 256);
      const index = applyPalette(rgba, palette);
      gif.writeFrame(index, width, height, {
        palette,
        delay: delayMs,
        repeat: i === 0 ? 0 : undefined,
      });

      onProgress?.(Math.round(((i + 1) / frames.length) * 100));
      // Yield to UI so progress updates smoothly
      await new Promise((r) => setTimeout(r, 0));
    }
  } else {
    const totalFrames = Math.max(2, Math.round(opts.durationSec * opts.fps));
    const delayMs = Math.round(1000 / opts.fps);

    for (let i = 0; i < totalFrames; i++) {
      const t = i / opts.fps;
      if (media.kind === 'video' && media.video && media.video.duration) {
        media.video.currentTime = t % media.video.duration;
        await new Promise((r) => setTimeout(r, 25));
      }
      renderFrame(offscreen, media, state, t, 1, opts.maxDim);

      const { width, height } = offscreen;
      const rgba = ctx.getImageData(0, 0, width, height).data;
      const palette = quantize(rgba, 256);
      const index = applyPalette(rgba, palette);
      gif.writeFrame(index, width, height, {
        palette,
        delay: delayMs,
        repeat: i === 0 ? 0 : undefined,
      });

      onProgress?.(Math.round(((i + 1) / totalFrames) * 100));
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  gif.finish();
  const bytes = gif.bytes();
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: 'image/gif' });
  const baseName = (media.name || 'ascii-studio').replace(/\.[^.]+$/, '');
  return saveBlob(`${baseName}-${state.style}.gif`, 'Animated GIF', 'gif', blob);
}

export function buildCodeExport(
  media: MediaSource,
  state: EditorState,
  time: number,
  format: 'txt' | 'html' | 'svg' | 'md'
): string {
  const { cols, rows, grid } = extractAsciiGrid(media, state, time);
  const bg = state.backdropMode === 'transparent' ? 'transparent' : state.bgColor || '#050507';

  if (format === 'txt') {
    return grid.map((row) => row.map((c) => c.ch).join('')).join('\n');
  }

  if (format === 'md') {
    const txt = grid.map((row) => row.map((c) => c.ch).join('')).join('\n');
    return '```text\n' + txt + '\n```\n';
  }

  if (format === 'html') {
    const lines = grid
      .map((row) =>
        row
          .map((c) =>
            c.ch === ' '
              ? ' '
              : `<span style="color:rgb(${c.r},${c.g},${c.b})">${escapeHtml(c.ch)}</span>`
          )
          .join('')
      )
      .join('\n');

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>ASCII Studio Export</title>
<style>
  body { margin: 0; background: ${bg}; display: flex; justify-content: center; align-items: center; min-height: 100vh; }
  pre { font-family: "JetBrains Mono", Consolas, monospace; font-size: 11px; line-height: 1.05; letter-spacing: 0.08em; margin: 16px; }
</style>
</head>
<body>
<pre>${lines}</pre>
</body>
</html>`;
  }

  const fontSize = Math.max(6, state.cellSize);
  const charW = fontSize * 0.65;
  const charH = fontSize * 1.05;
  const svgW = Math.round(cols * charW);
  const svgH = Math.round(rows * charH);
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}">`,
    bg !== 'transparent' ? `<rect width="100%" height="100%" fill="${bg}" />` : '',
    `<g font-family="JetBrains Mono, Consolas, monospace" font-size="${fontSize}" font-weight="600">`,
  ];

  for (let r = 0; r < rows; r++) {
    const y = ((r + 0.82) * charH).toFixed(1);
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      if (cell.ch === ' ') continue;
      const x = (c * charW).toFixed(1);
      parts.push(`<text x="${x}" y="${y}" fill="rgb(${cell.r},${cell.g},${cell.b})">${escapeHtml(cell.ch)}</text>`);
    }
  }
  parts.push('</g></svg>');
  return parts.join('\n');
}

export async function exportCodeFile(
  media: MediaSource,
  state: EditorState,
  time: number,
  format: 'txt' | 'html' | 'svg' | 'md'
): Promise<boolean> {
  const content = buildCodeExport(media, state, time, format);
  const baseName = (media.name || 'ascii-studio').replace(/\.[^.]+$/, '');
  const labels: Record<typeof format, string> = {
    txt: 'Plain Text',
    html: 'HTML Document',
    svg: 'SVG Vector',
    md: 'Markdown',
  };
  return saveText(`${baseName}-${state.style}.${format}`, labels[format], format, content);
}

export interface VideoExportOptions {
  fps: 24 | 30 | 60;
  bitrateMbps: 2 | 6 | 12 | 24;
}

export function startWebmRecording(
  canvas: HTMLCanvasElement,
  durationMs: number,
  opts: VideoExportOptions,
  onProgress?: (pct: number) => void
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const stream = canvas.captureStream(opts.fps);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';

    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: opts.bitrateMbps * 1_000_000,
    });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    recorder.onerror = (e) => reject(e);
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }));
    };

    const started = performance.now();
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - started;
      onProgress?.(Math.min(100, Math.round((elapsed / durationMs) * 100)));
      if (elapsed >= durationMs) {
        window.clearInterval(timer);
        if (recorder.state !== 'inactive') recorder.stop();
      }
    }, 100);

    recorder.start();
  });
}

export async function saveWebmBlob(media: MediaSource, style: string, blob: Blob): Promise<boolean> {
  const baseName = (media.name || 'ascii-studio').replace(/\.[^.]+$/, '');
  return saveBlob(`${baseName}-${style}.webm`, 'WebM Video', 'webm', blob);
}

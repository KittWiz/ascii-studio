import React, { useEffect, useRef, useState } from 'react';
import {
  Upload,
  Library,
  Shuffle,
  Download,
  Play,
  Pause,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { EditorState, MediaSource } from '../types/editor';
import { drawSourceFrame, getTargetDimensions, renderFrame } from '../engine/renderer';
import { getGifFrameAtTime } from '../engine/gifDecoder';
import { AppSettings, Translations } from '../i18n/translations';

interface ViewportProps {
  media: MediaSource;
  state: EditorState;
  appSettings: AppSettings;
  zoom: number;
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  pan: { x: number; y: number };
  setPan: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  onResetView: () => void;
  compareMode: boolean;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  timeRef: React.MutableRefObject<number>;
  onUploadFile: (file: File) => void;
  onOpenLibrary: () => void;
  onShuffle: () => void;
  onOpenExport: () => void;
  t: Translations;
}

export const Viewport: React.FC<ViewportProps> = ({
  media,
  state,
  appSettings,
  zoom,
  setZoom,
  pan,
  setPan,
  onResetView,
  compareMode,
  canvasRef,
  timeRef,
  onUploadFile,
  onOpenLibrary,
  onShuffle,
  onOpenExport,
  t,
}) => {
  const beforeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLElement | null>(null);

  const [draggingFile, setDraggingFile] = useState(false);
  const [splitPct, setSplitPct] = useState(50);
  const [draggingSplit, setDraggingSplit] = useState(false);

  // Panning & spacebar hand tool state
  const [isPanning, setIsPanning] = useState(false);
  const [spaceDown, setSpaceDown] = useState(false);
  const panStartRef = useRef<{ mouseX: number; mouseY: number; panX: number; panY: number }>({
    mouseX: 0,
    mouseY: 0,
    panX: 0,
    panY: 0,
  });
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  zoomRef.current = zoom;
  panRef.current = pan;

  // Video & GIF playback state
  const [videoPlaying, setVideoPlaying] = useState(true);
  const [videoMuted, setVideoMuted] = useState(true);
  const [videoProgress, setVideoProgress] = useState(0);

  const [gifPlaying, setGifPlaying] = useState(true);
  const [gifFrameIdx, setGifFrameIdx] = useState(0);

  const stateRef = useRef(state);
  const mediaRef = useRef(media);
  const compareRef = useRef(compareMode);
  const appSettingsRef = useRef(appSettings);
  const gifPlayingRef = useRef(gifPlaying);
  const gifFrameIdxRef = useRef(gifFrameIdx);
  const dirtyRef = useRef(true);

  stateRef.current = state;
  mediaRef.current = media;
  compareRef.current = compareMode;
  appSettingsRef.current = appSettings;
  gifPlayingRef.current = gifPlaying;
  gifFrameIdxRef.current = gifFrameIdx;

  // Mark canvas dirty when inputs change (coalesced into the single rAF loop — never double-renders)
  useEffect(() => {
    dirtyRef.current = true;
  }, [media, state, compareMode, appSettings.previewMaxDim, gifPlaying, gifFrameIdx]);

  // Reset playback state when media changes
  useEffect(() => {
    setGifPlaying(true);
    setGifFrameIdx(0);
    setVideoPlaying(true);
    setVideoProgress(0);
    dirtyRef.current = true;
  }, [media]);

  useEffect(() => {
    let rafId = 0;
    const startTs = performance.now();
    let lastRender = 0;
    let lastUiSync = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);

      const curState = stateRef.current;
      const curMedia = mediaRef.current;
      const curSettings = appSettingsRef.current;
      const isDynamic =
        (curState.animated && curMedia.kind !== 'image') ||
        curMedia.kind === 'video' ||
        (curMedia.kind === 'gif' && gifPlayingRef.current) ||
        (curMedia.kind === 'sample' && curState.animated);

      const targetInterval = 1000 / curSettings.targetFps;
      const isDirty = dirtyRef.current;

      if (!isDirty && (!isDynamic || now - lastRender < targetInterval)) return;
      if (isDirty && now - lastRender < 14) return; // Cap at ~60fps even during rapid color-picker drags

      dirtyRef.current = false;
      lastRender = now;

      const t = (now - startTs) / 1000;
      timeRef.current = t;

      const canvas = canvasRef.current;
      if (!canvas) return;

      let gifOverride: number | undefined;
      if (curMedia.kind === 'gif' && curMedia.gifFrames && curMedia.gifFrames.length > 0) {
        if (gifPlayingRef.current) {
          const { index } = getGifFrameAtTime(curMedia.gifFrames, curMedia.gifTotalMs || 1000, t * curState.animationSpeed * 1000);
          gifOverride = index;
          // Throttle React UI slider sync to ~10Hz so playing GIFs never thrash React state
          if (index !== gifFrameIdxRef.current && now - lastUiSync > 100) {
            lastUiSync = now;
            setGifFrameIdx(index);
          }
        } else {
          gifOverride = gifFrameIdxRef.current;
        }
      }

      renderFrame(canvas, curMedia, curState, t, 1, curSettings.previewMaxDim, gifOverride);

      if (compareRef.current && beforeCanvasRef.current) {
        const dim = getTargetDimensions(curMedia, curState.crop.aspectRatio, curState.crop.rotation, curSettings.previewMaxDim);
        const bc = beforeCanvasRef.current;
        if (bc.width !== dim.width || bc.height !== dim.height) {
          bc.width = dim.width;
          bc.height = dim.height;
        }
        const srcTime = curMedia.kind === 'gif' ? t * curState.animationSpeed : curState.animated ? t * curState.animationSpeed : 0;
        const src = drawSourceFrame(curMedia, curState, dim.width, dim.height, srcTime, gifOverride);
        const bctx = bc.getContext('2d')!;
        bctx.clearRect(0, 0, dim.width, dim.height);
        bctx.drawImage(src, 0, 0, dim.width, dim.height);
      }

      if (curMedia.kind === 'video' && curMedia.video && curMedia.video.duration && now - lastUiSync > 120) {
        lastUiSync = now;
        setVideoProgress((curMedia.video.currentTime / curMedia.video.duration) * 100);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [canvasRef, timeRef]);

  // Split curtain drag listeners
  useEffect(() => {
    if (!draggingSplit) return;
    const onMove = (e: MouseEvent) => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const pct = Math.max(2, Math.min(98, ((e.clientX - rect.left) / rect.width) * 100));
      setSplitPct(pct);
    };
    const onUp = () => setDraggingSplit(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [draggingSplit]);

  // Spacebar hold for hand tool
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setSpaceDown(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceDown(false);
    };
    const onBlur = () => setSpaceDown(false);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Mouse wheel zoom toward cursor
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      // Cursor offset relative to viewport center
      const cx = e.clientX - (rect.left + rect.width / 2);
      const cy = e.clientY - (rect.top + rect.height / 2);

      const oldZoom = zoomRef.current;
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      const newZoom = Math.min(6, Math.max(0.2, +(oldZoom * factor).toFixed(3)));
      const ratio = newZoom / oldZoom;

      const curPan = panRef.current;
      const newPanX = cx - (cx - curPan.x) * ratio;
      const newPanY = cy - (cy - curPan.y) * ratio;

      setZoom(newZoom);
      setPan({ x: newPanX, y: newPanY });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [setPan, setZoom]);

  // Panning mousemove/mouseup listeners
  useEffect(() => {
    if (!isPanning) return;
    const onMove = (e: MouseEvent) => {
      const dx = e.clientX - panStartRef.current.mouseX;
      const dy = e.clientY - panStartRef.current.mouseY;
      setPan({
        x: panStartRef.current.panX + dx,
        y: panStartRef.current.panY + dy,
      });
    };
    const onUp = () => setIsPanning(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [isPanning, setPan]);

  const handleViewportMouseDown = (e: React.MouseEvent) => {
    // Middle mouse button (wheel click) OR Space + Left click
    if (e.button === 1 || (spaceDown && e.button === 0)) {
      e.preventDefault();
      panStartRef.current = {
        mouseX: e.clientX,
        mouseY: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
      setIsPanning(true);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onUploadFile(file);
  };

  const toggleVideoPlay = () => {
    const vid = media.video;
    if (!vid) return;
    if (vid.paused) {
      vid.play();
      setVideoPlaying(true);
    } else {
      vid.pause();
      setVideoPlaying(false);
    }
  };

  const toggleVideoMute = () => {
    const vid = media.video;
    if (!vid) return;
    vid.muted = !vid.muted;
    setVideoMuted(vid.muted);
  };

  const scrubVideo = (pct: number) => {
    const vid = media.video;
    if (!vid || !vid.duration) return;
    vid.currentTime = (pct / 100) * vid.duration;
    setVideoProgress(pct);
  };

  return (
    <main
      ref={viewportRef}
      className="viewport-area"
      style={{ cursor: isPanning ? 'grabbing' : spaceDown ? 'grab' : 'default' }}
      onMouseDown={handleViewportMouseDown}
      onAuxClick={(e) => {
        if (e.button === 1) e.preventDefault();
      }}
      onDoubleClick={(e) => {
        if (e.target === viewportRef.current) onResetView();
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDraggingFile(true);
      }}
      onDragLeave={() => setDraggingFile(false)}
      onDrop={handleDrop}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onUploadFile(f);
          e.target.value = '';
        }}
      />

      {draggingFile && (
        <div className="drop-overlay">
          <Upload size={32} color="#ffffff" />
          <div style={{ fontSize: 16, fontWeight: 600 }}>{t.dropTitle}</div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{t.dropSubtitle}</div>
        </div>
      )}

      <div
        ref={stageRef}
        className="canvas-stage"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: 'center center',
        }}
      >
        <canvas ref={canvasRef} />

        {compareMode && (
          <>
            <canvas
              ref={beforeCanvasRef}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
                pointerEvents: 'none',
              }}
            />
            <div
              className="compare-handle"
              style={{ left: `${splitPct}%` }}
              onMouseDown={() => setDraggingSplit(true)}
            >
              <div className="compare-knob">↔</div>
            </div>
          </>
        )}
      </div>

      {/* Video Playback Bar */}
      {media.kind === 'video' && (
        <div className="video-bar">
          <button className="icon-btn" onClick={toggleVideoPlay} style={{ padding: '0 6px' }}>
            {videoPlaying ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            step={0.5}
            value={videoProgress}
            onChange={(e) => scrubVideo(Number(e.target.value))}
            style={{ flex: 1 }}
          />
          <button className="icon-btn" onClick={toggleVideoMute} style={{ padding: '0 6px' }}>
            {videoMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
        </div>
      )}

      {/* Animated GIF Playback Bar */}
      {media.kind === 'gif' && media.gifFrames && media.gifFrames.length > 1 && (
        <div className="video-bar">
          <button className="icon-btn" onClick={() => setGifPlaying((p) => !p)} style={{ padding: '0 6px' }}>
            {gifPlaying ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <input
            type="range"
            min={0}
            max={media.gifFrames.length - 1}
            value={gifFrameIdx}
            onChange={(e) => {
              setGifPlaying(false);
              setGifFrameIdx(Number(e.target.value));
            }}
            style={{ flex: 1 }}
          />
          <span className="control-value" style={{ minWidth: 68, textAlign: 'right' }}>
            {t.gifFrame} {gifFrameIdx + 1}/{media.gifFrames.length}
          </span>
        </div>
      )}

      {/* Floating Bottom Action Dock */}
      <div className="bottom-dock">
        <button className="secondary-btn" onClick={() => fileInputRef.current?.click()}>
          <Upload size={14} />
          <span>{t.upload}</span>
        </button>
        <button className="secondary-btn" onClick={onOpenLibrary}>
          <Library size={14} />
          <span>{t.library}</span>
        </button>
        <button className="secondary-btn" onClick={onShuffle}>
          <Shuffle size={14} />
          <span>{t.shuffle}</span>
        </button>
        <button className="primary-btn" onClick={onOpenExport}>
          <Download size={14} />
          <span>{t.export}</span>
        </button>
      </div>
    </main>
  );
};

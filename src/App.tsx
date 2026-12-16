import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_EDITOR_STATE,
  EditorState,
  MediaSource,
  StyleId,
} from './types/editor';
import { COLOR_PRESETS, GRADIENT_MAPS, STYLES } from './engine/charsets';
import { getSampleScene } from './engine/samples';
import { decodeAnimatedGif } from './engine/gifDecoder';
import { AppSettings, DEFAULT_APP_SETTINGS, getTranslations } from './i18n/translations';
import { TopBar } from './components/TopBar';
import { StylesSidebar } from './components/StylesSidebar';
import { Viewport } from './components/Viewport';
import { InspectorSidebar } from './components/InspectorSidebar';
import { ExportModal } from './components/ExportModal';
import { LibraryModal } from './components/LibraryModal';
import { SettingsModal } from './components/SettingsModal';

const FAV_STORAGE_KEY = 'ascii-studio-favorites-v1';
const SETTINGS_STORAGE_KEY = 'ascii-studio-settings-v1';

export const App: React.FC = () => {
  const [state, setState] = useState<EditorState>(DEFAULT_EDITOR_STATE);
  const [history, setHistory] = useState<EditorState[]>([]);
  const [future, setFuture] = useState<EditorState[]>([]);

  const [appSettings, setAppSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      return saved ? { ...DEFAULT_APP_SETTINGS, ...JSON.parse(saved) } : DEFAULT_APP_SETTINGS;
    } catch {
      return DEFAULT_APP_SETTINGS;
    }
  });

  const t = getTranslations(appSettings.language);

  const [media, setMedia] = useState<MediaSource>({
    kind: 'sample',
    name: 'White Salt Desert Moon',
    sampleId: 'salt-desert-moon',
    width: 960,
    height: 640,
  });

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [compareMode, setCompareMode] = useState(false);

  const handleResetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);
  const [showExport, setShowExport] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const [favorites, setFavorites] = useState<StyleId[]>(() => {
    try {
      const saved = localStorage.getItem(FAV_STORAGE_KEY);
      return saved ? JSON.parse(saved) : ['characters', 'halftone', 'braille', 'dither'];
    } catch {
      return ['characters', 'halftone', 'braille', 'dither'];
    }
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timeRef = useRef<number>(0);

  const handleChangeAppSettings = (next: AppSettings) => {
    setAppSettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const replaceMedia = useCallback((next: MediaSource) => {
    setMedia((prev) => {
      if (prev.kind === 'gif' && prev.gifFrames) {
        prev.gifFrames.forEach((f) => f.bitmap.close());
      }
      return next;
    });
  }, []);

  const lastHistoryPushRef = useRef<number>(0);

  const updateState = useCallback((patch: Partial<EditorState>) => {
    const now = performance.now();
    setState((prev) => {
      if (now - lastHistoryPushRef.current > 350) {
        lastHistoryPushRef.current = now;
        setHistory((h) => [...h.slice(-39), prev]);
        setFuture([]);
      }
      return { ...prev, ...patch };
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setState((cur) => {
        setFuture((f) => [cur, ...f]);
        return previous;
      });
      return h.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setState((cur) => {
        setHistory((h) => [...h, cur]);
        return next;
      });
      return f.slice(1);
    });
  }, []);

  // Keyboard shortcuts (Ctrl+Z, Ctrl+Y, +, -, 0) — skip when typing inside an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          e.preventDefault();
          handleRedo();
        } else {
          e.preventDefault();
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        setZoom((z) => Math.min(6, +(z * 1.15).toFixed(2)));
      } else if (e.key === '-') {
        e.preventDefault();
        setZoom((z) => Math.max(0.2, +(z / 1.15).toFixed(2)));
      } else if (e.key === '0') {
        e.preventDefault();
        handleResetView();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, handleResetView]);

  const handleToggleFavorite = (id: StyleId) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleUploadFile = async (file: File) => {
    const isGif = file.type === 'image/gif' || file.name.toLowerCase().endsWith('.gif');

    if (isGif) {
      const decoded = await decodeAnimatedGif(file);
      if (decoded && decoded.frames.length > 1) {
        replaceMedia({
          kind: 'gif',
          name: file.name,
          gifFrames: decoded.frames,
          gifTotalMs: decoded.totalDurationMs,
          width: decoded.width,
          height: decoded.height,
        });
        return;
      }
    }

    const url = URL.createObjectURL(file);
    if (file.type.startsWith('video/')) {
      const video = document.createElement('video');
      video.src = url;
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.onloadedmetadata = () => {
        video.play().catch(() => {});
        replaceMedia({
          kind: 'video',
          name: file.name,
          video,
          width: video.videoWidth || 960,
          height: video.videoHeight || 540,
        });
      };
    } else {
      const img = new Image();
      img.onload = () => {
        replaceMedia({
          kind: 'image',
          name: file.name,
          image: img,
          width: img.naturalWidth || 960,
          height: img.naturalHeight || 640,
        });
      };
      img.src = url;
    }
  };

  const handleSelectSample = (sampleId: string) => {
    const scene = getSampleScene(sampleId);
    replaceMedia({
      kind: 'sample',
      name: scene.name,
      sampleId: scene.id,
      width: 960,
      height: 640,
    });
  };

  const handleShuffle = () => {
    const randomStyle = STYLES[Math.floor(Math.random() * STYLES.length)].id;
    const randomPreset = COLOR_PRESETS[Math.floor(Math.random() * COLOR_PRESETS.length)].id;
    const useGrad = Math.random() < 0.35;
    const randomGrad = useGrad
      ? GRADIENT_MAPS[Math.floor(Math.random() * GRADIENT_MAPS.length)].id
      : 'none';
    const randomCell = [6, 8, 10, 12, 14][Math.floor(Math.random() * 5)];

    updateState({
      style: randomStyle,
      colorPreset: randomPreset,
      gradientMap: randomGrad,
      cellSize: randomCell,
    });
  };

  return (
    <div className="studio-shell">
      <TopBar
        state={state}
        zoom={zoom}
        setZoom={setZoom}
        onResetView={handleResetView}
        compareMode={compareMode}
        setCompareMode={setCompareMode}
        canUndo={history.length > 0}
        canRedo={future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onReset={() => updateState(DEFAULT_EDITOR_STATE)}
        onOpenSettings={() => setShowSettings(true)}
        updateState={updateState}
        mediaName={media.name}
        t={t}
      />

      <div className="workspace-body">
        <StylesSidebar
          activeStyle={state.style}
          onSelectStyle={(style) => updateState({ style })}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
          t={t}
        />

        <Viewport
          media={media}
          state={state}
          appSettings={appSettings}
          zoom={zoom}
          setZoom={setZoom}
          pan={pan}
          setPan={setPan}
          onResetView={handleResetView}
          compareMode={compareMode}
          canvasRef={canvasRef}
          timeRef={timeRef}
          onUploadFile={handleUploadFile}
          onOpenLibrary={() => setShowLibrary(true)}
          onShuffle={handleShuffle}
          onOpenExport={() => setShowExport(true)}
          t={t}
        />

        <InspectorSidebar state={state} updateState={updateState} t={t} />
      </div>

      {showExport && (
        <ExportModal
          media={media}
          state={state}
          canvasRef={canvasRef}
          timeRef={timeRef}
          t={t}
          onClose={() => setShowExport(false)}
        />
      )}

      {showLibrary && (
        <LibraryModal
          activeSampleId={media.kind === 'sample' ? media.sampleId : undefined}
          onSelectSample={handleSelectSample}
          t={t}
          onClose={() => setShowLibrary(false)}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={appSettings}
          onChange={handleChangeAppSettings}
          t={t}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
};

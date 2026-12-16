import React, { useState } from 'react';
import {
  Sparkles,
  ZoomIn,
  ZoomOut,
  Crop,
  Columns2,
  Type,
  Undo2,
  Redo2,
  RotateCcw,
  RotateCw,
  RefreshCw,
  Settings,
} from 'lucide-react';
import { AspectRatioId, EditorState } from '../types/editor';
import { Translations } from '../i18n/translations';
import { SliderControl } from './SliderControl';

interface TopBarProps {
  state: EditorState;
  zoom: number;
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  onResetView: () => void;
  compareMode: boolean;
  setCompareMode: (v: boolean) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onReset: () => void;
  onOpenSettings: () => void;
  updateState: (patch: Partial<EditorState>) => void;
  mediaName: string;
  t: Translations;
}

const ASPECT_RATIOS: AspectRatioId[] = ['free', '1:1', '4:5', '3:4', '9:16', '16:9', '4:3', '3:2'];

export const TopBar: React.FC<TopBarProps> = ({
  state,
  zoom,
  setZoom,
  onResetView,
  compareMode,
  setCompareMode,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onReset,
  onOpenSettings,
  updateState,
  mediaName,
  t,
}) => {
  const [openMenu, setOpenMenu] = useState<'none' | 'crop' | 'text'>('none');

  const rotateBy = (delta: number) => {
    const next = (((state.crop.rotation + delta) % 360) + 360) % 360 as 0 | 90 | 180 | 270;
    updateState({ crop: { ...state.crop, rotation: next } });
  };

  return (
    <header className="top-bar">
      <div className="brand">
        <Sparkles size={16} color="#ffffff" />
        <span>ASCII Studio</span>
        <span className="brand-badge">{t.desktopBadge}</span>
      </div>

      <div className="toolbar-group" style={{ position: 'relative' }}>
        <button className="icon-btn" title={t.zoomOut} onClick={() => setZoom((z) => Math.max(0.25, +(z - 0.15).toFixed(2)))}>
          <ZoomOut size={15} />
        </button>
        <button
          className="icon-btn"
          title={t.resetZoom}
          onClick={onResetView}
          style={{ fontFamily: 'var(--font-mono)', minWidth: 48 }}
        >
          {Math.round(zoom * 100)}%
        </button>
        <button className="icon-btn" title={t.zoomIn} onClick={() => setZoom((z) => Math.min(6, +(z + 0.15).toFixed(2)))}>
          <ZoomIn size={15} />
        </button>

        <div className="toolbar-divider" />

        <button
          className={`icon-btn ${openMenu === 'crop' || state.crop.aspectRatio !== 'free' || state.crop.rotation !== 0 ? 'active' : ''}`}
          onClick={() => setOpenMenu(openMenu === 'crop' ? 'none' : 'crop')}
          title={t.crop}
        >
          <Crop size={15} />
          <span>{t.crop}</span>
        </button>

        <button
          className={`icon-btn ${compareMode ? 'active' : ''}`}
          onClick={() => setCompareMode(!compareMode)}
          title={t.compare}
        >
          <Columns2 size={15} />
          <span>{t.compare}</span>
        </button>

        <button
          className={`icon-btn ${openMenu === 'text' || state.textOverlay.enabled ? 'active' : ''}`}
          onClick={() => setOpenMenu(openMenu === 'text' ? 'none' : 'text')}
          title={t.text}
        >
          <Type size={15} />
          <span>{t.text}</span>
        </button>

        <div className="toolbar-divider" />

        <button className="icon-btn" disabled={!canUndo} onClick={onUndo} title={t.undo}>
          <Undo2 size={15} />
        </button>
        <button className="icon-btn" disabled={!canRedo} onClick={onRedo} title={t.redo}>
          <Redo2 size={15} />
        </button>
        <button className="icon-btn" onClick={onReset} title={t.resetAll}>
          <RefreshCw size={14} />
        </button>

        {/* Crop & Rotate Popover */}
        {openMenu === 'crop' && (
          <div className="popover-menu" style={{ left: 90 }}>
            <div className="section-label">{t.cropSection}</div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="secondary-btn" style={{ flex: 1, height: 28 }} onClick={() => rotateBy(-90)}>
                <RotateCcw size={13} /> -90°
              </button>
              <button className="secondary-btn" style={{ flex: 1, height: 28 }} onClick={() => rotateBy(90)}>
                <RotateCw size={13} /> +90°
              </button>
            </div>
            <div className="chip-grid">
              {ASPECT_RATIOS.map((ar) => (
                <button
                  key={ar}
                  className={`chip-btn ${state.crop.aspectRatio === ar ? 'active' : ''}`}
                  onClick={() => updateState({ crop: { ...state.crop, aspectRatio: ar } })}
                >
                  {ar}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Text Overlay Popover */}
        {openMenu === 'text' && (
          <div className="popover-menu" style={{ left: 210, width: 265 }}>
            <div className="section-label">{t.textSection}</div>
            <label className="toggle-row">
              <span>{t.showText}</span>
              <button
                type="button"
                className={`switch ${state.textOverlay.enabled ? 'on' : ''}`}
                onClick={() =>
                  updateState({ textOverlay: { ...state.textOverlay, enabled: !state.textOverlay.enabled } })
                }
              />
            </label>
            <input
              className="text-input"
              value={state.textOverlay.text}
              placeholder={t.textPlaceholder}
              onChange={(e) =>
                updateState({ textOverlay: { ...state.textOverlay, text: e.target.value, enabled: true } })
              }
            />
            <SliderControl
              label={t.fontSize}
              value={state.textOverlay.fontSize}
              min={16}
              max={140}
              suffix="px"
              onChange={(v) => updateState({ textOverlay: { ...state.textOverlay, fontSize: v } })}
            />
            <SliderControl
              label={t.verticalPos}
              value={state.textOverlay.y}
              min={8}
              max={92}
              suffix="%"
              onChange={(v) => updateState({ textOverlay: { ...state.textOverlay, y: v } })}
            />
            <div className="control-header">
              <span>{t.color}</span>
              <input
                type="color"
                value={state.textOverlay.color}
                onChange={(e) =>
                  updateState({ textOverlay: { ...state.textOverlay, color: e.target.value } })
                }
                style={{ width: 28, height: 22, background: 'transparent', border: 'none', cursor: 'pointer' }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="toolbar-group">
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: 6 }}>
          {mediaName}
        </div>
        <button className="icon-btn" onClick={onOpenSettings} title={t.settings}>
          <Settings size={15} />
          <span>{t.settings}</span>
        </button>
      </div>
    </header>
  );
};

import React from 'react';
import { X, Settings as SettingsIcon, RotateCcw } from 'lucide-react';
import { AppSettings, DEFAULT_APP_SETTINGS, Language, Translations } from '../i18n/translations';

interface SettingsModalProps {
  settings: AppSettings;
  onChange: (next: AppSettings) => void;
  t: Translations;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onChange,
  t,
  onClose,
}) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 15 }}>
            <SettingsIcon size={16} /> {t.settingsTitle}
          </div>
          <button className="icon-btn" onClick={onClose} style={{ height: 26, padding: '0 6px' }}>
            <X size={16} />
          </button>
        </div>

        <div className="section-block">
          <div className="control-row">
            <div className="control-header">
              <span>{t.languageLabel}</span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {([
                { id: 'ru' as Language, label: 'Русский (RU)' },
                { id: 'en' as Language, label: 'English (EN)' },
              ]).map((lang) => (
                <button
                  key={lang.id}
                  className={`chip-btn ${settings.language === lang.id ? 'active' : ''}`}
                  style={{ flex: 1, padding: '7px 8px', fontSize: 12 }}
                  onClick={() => onChange({ ...settings, language: lang.id })}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-row">
            <div className="control-header">
              <span>{t.previewQuality}</span>
              <span className="control-value">{settings.previewMaxDim}px</span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {([720, 1080, 1440] as const).map((dim) => (
                <button
                  key={dim}
                  className={`chip-btn ${settings.previewMaxDim === dim ? 'active' : ''}`}
                  style={{ flex: 1, padding: '6px 4px' }}
                  onClick={() => onChange({ ...settings, previewMaxDim: dim })}
                >
                  {dim}p
                </button>
              ))}
            </div>
          </div>

          <div className="control-row">
            <div className="control-header">
              <span>{t.targetFps}</span>
              <span className="control-value">{settings.targetFps} FPS</span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {([24, 30, 60] as const).map((fps) => (
                <button
                  key={fps}
                  className={`chip-btn ${settings.targetFps === fps ? 'active' : ''}`}
                  style={{ flex: 1, padding: '6px 4px' }}
                  onClick={() => onChange({ ...settings, targetFps: fps })}
                >
                  {fps} FPS
                </button>
              ))}
            </div>
          </div>
        </div>

        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.45 }}>
          {t.settingsHint}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
          <button className="secondary-btn" onClick={() => onChange(DEFAULT_APP_SETTINGS)}>
            <RotateCcw size={13} /> {t.resetAppSettings}
          </button>
          <button className="primary-btn" onClick={onClose}>
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};

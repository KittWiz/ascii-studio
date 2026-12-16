import React from 'react';
import { X, Sparkles } from 'lucide-react';
import { SAMPLE_SCENES } from '../engine/samples';
import { Translations } from '../i18n/translations';

interface LibraryModalProps {
  activeSampleId?: string;
  onSelectSample: (sampleId: string) => void;
  t: Translations;
  onClose: () => void;
}

export const LibraryModal: React.FC<LibraryModalProps> = ({
  activeSampleId,
  onSelectSample,
  t,
  onClose,
}) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ width: 540 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 15 }}>
            <Sparkles size={16} /> {t.libraryTitle}
          </div>
          <button className="icon-btn" onClick={onClose} style={{ height: 26, padding: '0 6px' }}>
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
          {SAMPLE_SCENES.map((scene) => (
            <button
              key={scene.id}
              className={`style-card ${activeSampleId === scene.id ? 'active' : ''}`}
              style={{ padding: 12 }}
              onClick={() => {
                onSelectSample(scene.id);
                onClose();
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="style-card-name">{scene.name}</span>
                <span className="brand-badge">{scene.category}</span>
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.4 }}>
                {scene.description}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

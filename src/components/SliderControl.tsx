import React, { useEffect, useRef, useState } from 'react';

interface SliderControlProps {
  label?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  decimals?: number;
  onChange: (value: number) => void;
}

export const SliderControl: React.FC<SliderControlProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = '',
  decimals = 0,
  onChange,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const startEditing = () => {
    setDraft(decimals > 0 ? value.toFixed(decimals) : String(value));
    setEditing(true);
  };

  const commit = () => {
    setEditing(false);
    const parsed = parseFloat(draft.replace(',', '.'));
    if (Number.isNaN(parsed)) return;
    const clamped = Math.min(max, Math.max(min, parsed));
    const rounded = decimals > 0 ? Number(clamped.toFixed(decimals)) : Math.round(clamped);
    onChange(rounded);
  };

  const formatted = `${decimals > 0 ? value.toFixed(decimals) : value}${suffix}`;

  return (
    <div className="control-row">
      <div className="control-header">
        <span>{label || ''}</span>
        {editing ? (
          <input
            ref={inputRef}
            type="number"
            className="inline-num-input"
            value={draft}
            min={min}
            max={max}
            step={step}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commit();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                setEditing(false);
              }
            }}
          />
        ) : (
          <button
            type="button"
            className="control-value-btn"
            onClick={startEditing}
            title="Кликните, чтобы ввести число с клавиатуры"
          >
            {formatted}
          </button>
        )}
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
};

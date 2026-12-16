import React, { useState } from 'react';
import { X, Download, Copy, Check, Film, FileCode2, Image as ImageIcon, Sparkles } from 'lucide-react';
import { EditorState, MediaSource } from '../types/editor';
import { getTargetDimensions } from '../engine/renderer';
import {
  buildCodeExport,
  exportAnimatedGif,
  exportCodeFile,
  exportImage,
  saveWebmBlob,
  startWebmRecording,
} from '../engine/exporter';
import { Translations } from '../i18n/translations';

interface ExportModalProps {
  media: MediaSource;
  state: EditorState;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  timeRef: React.MutableRefObject<number>;
  t: Translations;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  media,
  state,
  canvasRef,
  timeRef,
  t,
  onClose,
}) => {
  const [scale, setScale] = useState<1 | 2 | 3 | 4>(1);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [copiedFmt, setCopiedFmt] = useState<string | null>(null);

  // GIF export options
  const isSourceGif = media.kind === 'gif' && (media.gifFrames?.length ?? 0) > 1;
  const [gifSize, setGifSize] = useState<480 | 720 | 1080>(720);
  const [gifFps, setGifFps] = useState<10 | 15 | 20 | 24>(15);
  const [gifDuration, setGifDuration] = useState<'loop' | 2 | 3 | 5>(isSourceGif ? 'loop' : 3);
  const [gifPct, setGifPct] = useState(0);

  // Video (WebM) export options
  const [recDuration, setRecDuration] = useState<3 | 5 | 10 | 15>(5);
  const [videoBitrate, setVideoBitrate] = useState<2 | 6 | 12 | 24>(12);
  const [videoFps, setVideoFps] = useState<24 | 30 | 60>(30);
  const [recPct, setRecPct] = useState(0);

  const dim = getTargetDimensions(media, state.crop.aspectRatio, state.crop.rotation, 1080);
  const outW = dim.width * scale;
  const outH = dim.height * scale;

  const handleImage = async (fmt: 'png' | 'jpg') => {
    setBusy(true);
    setStatus(`${outW} × ${outH} ${fmt.toUpperCase()}...`);
    try {
      const ok = await exportImage(media, state, timeRef.current, fmt, scale);
      setStatus(ok ? `OK: ${fmt.toUpperCase()}` : '—');
    } catch (err) {
      setStatus(`Error: ${String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  const handleGifExport = async () => {
    setBusy(true);
    setGifPct(0);
    setStatus('GIF...');
    try {
      const ok = await exportAnimatedGif(
        media,
        state,
        {
          maxDim: gifSize,
          fps: gifFps,
          durationSec: gifDuration === 'loop' ? 3 : gifDuration,
          fullGifLoop: gifDuration === 'loop',
        },
        setGifPct
      );
      setStatus(ok ? 'OK: .gif' : '—');
    } catch (err) {
      setStatus(`Error: ${String(err)}`);
    } finally {
      setBusy(false);
      setGifPct(0);
    }
  };

  const handleCodeSave = async (fmt: 'txt' | 'html' | 'svg' | 'md') => {
    setBusy(true);
    try {
      const ok = await exportCodeFile(media, state, timeRef.current, fmt);
      setStatus(ok ? `OK: .${fmt}` : '—');
    } catch (err) {
      setStatus(`Error: ${String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async (fmt: 'txt' | 'html' | 'svg' | 'md') => {
    const text = buildCodeExport(media, state, timeRef.current, fmt);
    await navigator.clipboard.writeText(text);
    setCopiedFmt(fmt);
    setStatus(`Copied ${fmt.toUpperCase()}`);
    setTimeout(() => setCopiedFmt(null), 1800);
  };

  const handleRecordWebm = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusy(true);
    setRecPct(0);
    setStatus(`WebM (${recDuration}s, ${videoBitrate} Mbps, ${videoFps} FPS)...`);
    try {
      const blob = await startWebmRecording(
        canvas,
        recDuration * 1000,
        { fps: videoFps, bitrateMbps: videoBitrate },
        setRecPct
      );
      const ok = await saveWebmBlob(media, state.style, blob);
      setStatus(ok ? 'OK: .webm' : '—');
    } catch (err) {
      setStatus(`Error: ${String(err)}`);
    } finally {
      setBusy(false);
      setRecPct(0);
    }
  };

  const qualityOptions: { mbps: 2 | 6 | 12 | 24; label: string }[] = [
    { mbps: 2, label: `${t.qLow} 2M` },
    { mbps: 6, label: `${t.qMed} 6M` },
    { mbps: 12, label: `${t.qHigh} 12M` },
    { mbps: 24, label: `${t.qUltra} 24M` },
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={{ width: 490, maxHeight: '88vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontWeight: 600, fontSize: 15 }}>{t.exportTitle}</div>
          <button className="icon-btn" onClick={onClose} style={{ height: 26, padding: '0 6px' }}>
            <X size={16} />
          </button>
        </div>

        {/* Image Export */}
        <div className="section-block">
          <div className="control-header">
            <span className="section-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <ImageIcon size={13} /> {t.secImageRes}
            </span>
            <span className="control-value">{outW} × {outH} px</span>
          </div>
          <div className="chip-grid">
            {([1, 2, 3, 4] as const).map((s) => (
              <button key={s} className={`chip-btn ${scale === s ? 'active' : ''}`} onClick={() => setScale(s)}>
                {s}×
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="primary-btn" style={{ flex: 1 }} disabled={busy} onClick={() => handleImage('png')}>
              <Download size={14} /> {t.savePng}
            </button>
            <button className="secondary-btn" style={{ flex: 1 }} disabled={busy} onClick={() => handleImage('jpg')}>
              <Download size={14} /> {t.saveJpg}
            </button>
          </div>
        </div>

        {/* Animated GIF Export */}
        <div className="section-block">
          <div className="control-header">
            <span className="section-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={13} /> {t.secGifExport}
            </span>
            {gifPct > 0 && <span className="control-value">{gifPct}%</span>}
          </div>

          <div className="control-header">
            <span>{t.gifSize}</span>
            <div style={{ display: 'flex', gap: 4 }}>
              {([480, 720, 1080] as const).map((sz) => (
                <button
                  key={sz}
                  className={`chip-btn ${gifSize === sz ? 'active' : ''}`}
                  style={{ padding: '4px 9px' }}
                  onClick={() => setGifSize(sz)}
                >
                  {sz}p
                </button>
              ))}
            </div>
          </div>

          {gifDuration !== 'loop' && (
            <div className="control-header">
              <span>{t.gifFps}</span>
              <div style={{ display: 'flex', gap: 4 }}>
                {([10, 15, 20, 24] as const).map((f) => (
                  <button
                    key={f}
                    className={`chip-btn ${gifFps === f ? 'active' : ''}`}
                    style={{ padding: '4px 8px' }}
                    onClick={() => setGifFps(f)}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 6 }}>
            {isSourceGif && (
              <button
                className={`chip-btn ${gifDuration === 'loop' ? 'active' : ''}`}
                style={{ flex: 1.4 }}
                onClick={() => setGifDuration('loop')}
              >
                {t.gifFullLoop}
              </button>
            )}
            {([2, 3, 5] as const).map((sec) => (
              <button
                key={sec}
                className={`chip-btn ${gifDuration === sec ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => setGifDuration(sec)}
              >
                {sec}s
              </button>
            ))}
          </div>

          <button className="primary-btn" disabled={busy} onClick={handleGifExport}>
            <Download size={14} /> {t.saveGif}
            {gifPct > 0 ? ` (${gifPct}%)` : ''}
          </button>
        </div>

        {/* Video Export */}
        <div className="section-block">
          <div className="control-header">
            <span className="section-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Film size={13} /> {t.secVideoRec}
            </span>
            {recPct > 0 && <span className="control-value">{recPct}%</span>}
          </div>

          <div className="control-row">
            <div className="control-header"><span>{t.videoQuality}</span></div>
            <div className="chip-grid">
              {qualityOptions.map((q) => (
                <button
                  key={q.mbps}
                  className={`chip-btn ${videoBitrate === q.mbps ? 'active' : ''}`}
                  onClick={() => setVideoBitrate(q.mbps)}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-header">
            <span>{t.videoFps}</span>
            <div style={{ display: 'flex', gap: 4 }}>
              {([24, 30, 60] as const).map((f) => (
                <button
                  key={f}
                  className={`chip-btn ${videoFps === f ? 'active' : ''}`}
                  style={{ padding: '4px 10px' }}
                  onClick={() => setVideoFps(f)}
                >
                  {f} FPS
                </button>
              ))}
            </div>
          </div>

          <div className="chip-grid">
            {([3, 5, 10, 15] as const).map((sec) => (
              <button
                key={sec}
                className={`chip-btn ${recDuration === sec ? 'active' : ''}`}
                onClick={() => setRecDuration(sec)}
              >
                {sec}s
              </button>
            ))}
          </div>

          <button className="secondary-btn" disabled={busy} onClick={handleRecordWebm}>
            <Film size={14} /> {t.recordWebm} ({recDuration}s · {videoBitrate}M · {videoFps}fps)
          </button>
        </div>

        {/* Code Export */}
        <div className="section-block" style={{ borderBottom: 'none', paddingBottom: 0 }}>
          <div className="section-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <FileCode2 size={13} /> {t.secCodeExport}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
            {(['txt', 'html', 'svg', 'md'] as const).map((fmt) => (
              <div key={fmt} style={{ display: 'flex', gap: 4 }}>
                <button
                  className="secondary-btn"
                  style={{ flex: 1, height: 30, fontFamily: 'var(--font-mono)', fontSize: 11.5 }}
                  disabled={busy}
                  onClick={() => handleCodeSave(fmt)}
                >
                  .{fmt.toUpperCase()}
                </button>
                <button
                  className="secondary-btn"
                  style={{ width: 32, height: 30, padding: 0 }}
                  onClick={() => handleCopy(fmt)}
                >
                  {copiedFmt === fmt ? <Check size={13} color="#4ade80" /> : <Copy size={13} />}
                </button>
              </div>
            ))}
          </div>
        </div>

        {status && (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#a1a1aa', paddingTop: 4 }}>
            {status}
          </div>
        )}
      </div>
    </div>
  );
};

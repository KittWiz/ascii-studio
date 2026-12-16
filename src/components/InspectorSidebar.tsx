import React, { useState } from 'react';
import { Sliders, Palette, Sparkles, Play } from 'lucide-react';
import {
  AnimationMode,
  BackdropMode,
  BlendModeType,
  CharsetId,
  EditorState,
  GradientMapId,
  PostFxSettings,
  StyleId,
} from '../types/editor';
import { CHARSETS, COLOR_PRESETS, GRADIENT_MAPS, STYLES } from '../engine/charsets';
import { Translations } from '../i18n/translations';
import { SliderControl } from './SliderControl';

interface InspectorSidebarProps {
  state: EditorState;
  updateState: (patch: Partial<EditorState>) => void;
  t: Translations;
}

type TabId = 'style' | 'color' | 'postfx' | 'animation';

export const InspectorSidebar: React.FC<InspectorSidebarProps> = ({ state, updateState, t }) => {
  const [tab, setTab] = useState<TabId>('style');

  const updatePostFx = (patch: Partial<PostFxSettings>) => {
    updateState({ postFx: { ...state.postFx, ...patch } });
  };

  const isTextStyle = state.style === 'characters' || state.style === 'mixed';

  return (
    <div className="inspector-wrapper">
      <div className="inspector-rail">
        <button className={`rail-btn ${tab === 'style' ? 'active' : ''}`} onClick={() => setTab('style')} title={t.tabStyle}>
          <Sliders size={16} />
        </button>
        <button className={`rail-btn ${tab === 'color' ? 'active' : ''}`} onClick={() => setTab('color')} title={t.tabColor}>
          <Palette size={16} />
        </button>
        <button className={`rail-btn ${tab === 'postfx' ? 'active' : ''}`} onClick={() => setTab('postfx')} title={t.tabPostFx}>
          <Sparkles size={16} />
        </button>
        <button className={`rail-btn ${tab === 'animation' ? 'active' : ''}`} onClick={() => setTab('animation')} title={t.tabAnimation}>
          <Play size={16} />
        </button>
      </div>

      <aside className="inspector-panel">
        <div className="panel-header">
          <select
            className="select-input"
            value={state.style}
            onChange={(e) => updateState({ style: e.target.value as StyleId })}
            style={{ fontWeight: 600 }}
          >
            {STYLES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} — {s.category}
              </option>
            ))}
          </select>
        </div>

        <div className="inspector-scroll">
          {tab === 'style' && (
            <>
              <div className="section-block">
                <div className="section-label">{t.secBackdrop}</div>
                <div className="control-row">
                  <div className="control-header"><span>{t.mode}</span></div>
                  <select
                    className="select-input"
                    value={state.backdropMode}
                    onChange={(e) => updateState({ backdropMode: e.target.value as BackdropMode })}
                  >
                    <option value="black">{t.bgSolid}</option>
                    <option value="blurred">{t.bgBlurred}</option>
                    <option value="original">{t.bgOriginal}</option>
                    <option value="transparent">{t.bgTransparent}</option>
                  </select>
                </div>

                {state.backdropMode === 'black' && (
                  <div className="control-header">
                    <span>{t.bgColor}</span>
                    <input
                      type="color"
                      value={state.bgColor}
                      onChange={(e) => updateState({ bgColor: e.target.value })}
                      style={{ width: 28, height: 22, background: 'transparent', border: 'none', cursor: 'pointer' }}
                    />
                  </div>
                )}

                {state.backdropMode === 'blurred' && (
                  <SliderControl
                    label={t.softness}
                    value={state.backdropSoftness}
                    min={0}
                    max={60}
                    suffix="px"
                    onChange={(v) => updateState({ backdropSoftness: v })}
                  />
                )}

                {(state.backdropMode === 'blurred' || state.backdropMode === 'original') && (
                  <SliderControl
                    label={t.opacity}
                    value={state.backdropOpacity}
                    min={0}
                    max={100}
                    suffix="%"
                    onChange={(v) => updateState({ backdropOpacity: v })}
                  />
                )}
              </div>

              <div className="section-block">
                <div className="section-label">{t.secGeometry}</div>
                <SliderControl
                  label={t.cellSize}
                  value={state.cellSize}
                  min={4}
                  max={40}
                  suffix="px"
                  onChange={(v) => updateState({ cellSize: v })}
                />

                {isTextStyle && (
                  <>
                    <div className="control-row">
                      <div className="control-header"><span>{t.charset}</span></div>
                      <select
                        className="select-input"
                        value={state.charset}
                        onChange={(e) => {
                          const id = e.target.value as CharsetId;
                          updateState({ charset: id, customChars: CHARSETS[id].chars });
                        }}
                      >
                        {Object.entries(CHARSETS).map(([id, def]) => (
                          <option key={id} value={id}>
                            {def.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="control-row">
                      <div className="control-header"><span>{t.charsRamp}</span></div>
                      <input
                        className="text-input"
                        style={{ fontFamily: 'var(--font-mono)' }}
                        value={state.customChars}
                        onChange={(e) => updateState({ customChars: e.target.value })}
                      />
                    </div>
                  </>
                )}

                <div className="control-row">
                  <div className="control-header"><span>{t.blendMode}</span></div>
                  <select
                    className="select-input"
                    value={state.blendMode}
                    onChange={(e) => updateState({ blendMode: e.target.value as BlendModeType })}
                  >
                    <option value="source-over">{t.blendNormal}</option>
                    <option value="screen">{t.blendScreen}</option>
                    <option value="lighter">{t.blendLighter}</option>
                    <option value="overlay">{t.blendOverlay}</option>
                    <option value="color-dodge">{t.blendDodge}</option>
                  </select>
                </div>

                <SliderControl
                  label={t.opacity}
                  value={state.charOpacity}
                  min={10}
                  max={100}
                  suffix="%"
                  onChange={(v) => updateState({ charOpacity: v })}
                />

                <label className="toggle-row">
                  <span>{t.singleFgColor}</span>
                  <button
                    type="button"
                    className={`switch ${state.monoColor ? 'on' : ''}`}
                    onClick={() => updateState({ monoColor: !state.monoColor })}
                  />
                </label>

                {state.monoColor && (
                  <div className="control-header">
                    <span>{t.fgColor}</span>
                    <input
                      type="color"
                      value={state.fgColor}
                      onChange={(e) => updateState({ fgColor: e.target.value })}
                      style={{ width: 28, height: 22, background: 'transparent', border: 'none', cursor: 'pointer' }}
                    />
                  </div>
                )}

                <label className="toggle-row">
                  <span>{t.invertMapping}</span>
                  <button
                    type="button"
                    className={`switch ${state.invertMapping ? 'on' : ''}`}
                    onClick={() => updateState({ invertMapping: !state.invertMapping })}
                  />
                </label>

                <label className="toggle-row">
                  <span>{t.dotGridOverlay}</span>
                  <button
                    type="button"
                    className={`switch ${state.dotGridOverlay ? 'on' : ''}`}
                    onClick={() => updateState({ dotGridOverlay: !state.dotGridOverlay })}
                  />
                </label>

                {isTextStyle && (
                  <label className="toggle-row">
                    <span>{t.randomizeChars}</span>
                    <button
                      type="button"
                      className={`switch ${state.randomizeChars ? 'on' : ''}`}
                      onClick={() => updateState({ randomizeChars: !state.randomizeChars })}
                    />
                  </label>
                )}
              </div>

              <div className="section-block">
                <div className="section-label">{t.secIntensity}</div>
                <SliderControl
                  label={t.coverage}
                  value={state.coverage}
                  min={10}
                  max={100}
                  suffix="%"
                  onChange={(v) => updateState({ coverage: v })}
                />
                <SliderControl
                  label={t.hideShadows}
                  value={state.hideShadows}
                  min={0}
                  max={60}
                  suffix="%"
                  onChange={(v) => updateState({ hideShadows: v })}
                />
                <SliderControl
                  label={t.brightness}
                  value={state.brightness}
                  min={-100}
                  max={100}
                  onChange={(v) => updateState({ brightness: v })}
                />
                <SliderControl
                  label={t.contrast}
                  value={state.contrast}
                  min={-100}
                  max={100}
                  onChange={(v) => updateState({ contrast: v })}
                />
              </div>
            </>
          )}

          {tab === 'color' && (
            <>
              <div className="section-block">
                <div className="section-label">{t.secColorPresets}</div>
                <div className="chip-grid">
                  {COLOR_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      className={`chip-btn ${state.colorPreset === p.id ? 'active' : ''}`}
                      onClick={() => updateState({ colorPreset: p.id })}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="section-block">
                <div className="section-label">{t.secGradientMap}</div>
                <select
                  className="select-input"
                  value={state.gradientMap}
                  onChange={(e) => updateState({ gradientMap: e.target.value as GradientMapId })}
                >
                  {GRADIENT_MAPS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="section-block">
                <div className="section-label">{t.secTint}</div>
                <div className="control-header">
                  <span>{t.tintColor}</span>
                  <input
                    type="color"
                    value={state.tintColor}
                    onChange={(e) => updateState({ tintColor: e.target.value })}
                    style={{ width: 28, height: 22, background: 'transparent', border: 'none', cursor: 'pointer' }}
                  />
                </div>
                <SliderControl
                  label={t.tintOpacity}
                  value={state.tintOpacity}
                  min={0}
                  max={100}
                  suffix="%"
                  onChange={(v) => updateState({ tintOpacity: v })}
                />
              </div>

              <div className="section-block">
                <div className="section-label">{t.secAdjustments}</div>
                <SliderControl
                  label={t.saturation}
                  value={state.saturation}
                  min={0}
                  max={200}
                  suffix="%"
                  onChange={(v) => updateState({ saturation: v })}
                />
                <SliderControl
                  label={t.hue}
                  value={state.hue}
                  min={-180}
                  max={180}
                  suffix="°"
                  onChange={(v) => updateState({ hue: v })}
                />
                <SliderControl
                  label={t.grayscale}
                  value={state.grayscale}
                  min={0}
                  max={100}
                  suffix="%"
                  onChange={(v) => updateState({ grayscale: v })}
                />
                <label className="toggle-row">
                  <span>{t.invertImage}</span>
                  <button
                    type="button"
                    className={`switch ${state.invertImage ? 'on' : ''}`}
                    onClick={() => updateState({ invertImage: !state.invertImage })}
                  />
                </label>
              </div>
            </>
          )}

          {tab === 'postfx' && (
            <div className="section-block">
              <div className="section-label">{t.secPostFx}</div>

              <label className="toggle-row">
                <span>{t.bloom}</span>
                <button type="button" className={`switch ${state.postFx.bloom ? 'on' : ''}`} onClick={() => updatePostFx({ bloom: !state.postFx.bloom })} />
              </label>
              {state.postFx.bloom && (
                <SliderControl value={state.postFx.bloomAmount} min={5} max={100} suffix="%" onChange={(v) => updatePostFx({ bloomAmount: v })} />
              )}

              <label className="toggle-row">
                <span>{t.vignette}</span>
                <button type="button" className={`switch ${state.postFx.vignette ? 'on' : ''}`} onClick={() => updatePostFx({ vignette: !state.postFx.vignette })} />
              </label>
              {state.postFx.vignette && (
                <SliderControl value={state.postFx.vignetteAmount} min={5} max={100} suffix="%" onChange={(v) => updatePostFx({ vignetteAmount: v })} />
              )}

              <label className="toggle-row">
                <span>{t.scanlines}</span>
                <button type="button" className={`switch ${state.postFx.scanlines ? 'on' : ''}`} onClick={() => updatePostFx({ scanlines: !state.postFx.scanlines })} />
              </label>
              {state.postFx.scanlines && (
                <SliderControl value={state.postFx.scanlinesAmount} min={5} max={100} suffix="%" onChange={(v) => updatePostFx({ scanlinesAmount: v })} />
              )}

              <label className="toggle-row">
                <span>{t.chromatic}</span>
                <button type="button" className={`switch ${state.postFx.chromatic ? 'on' : ''}`} onClick={() => updatePostFx({ chromatic: !state.postFx.chromatic })} />
              </label>
              {state.postFx.chromatic && (
                <SliderControl value={state.postFx.chromaticAmount} min={1} max={16} suffix="px" onChange={(v) => updatePostFx({ chromaticAmount: v })} />
              )}

              <label className="toggle-row">
                <span>{t.glitch}</span>
                <button type="button" className={`switch ${state.postFx.glitch ? 'on' : ''}`} onClick={() => updatePostFx({ glitch: !state.postFx.glitch })} />
              </label>
              {state.postFx.glitch && (
                <SliderControl value={state.postFx.glitchAmount} min={5} max={100} suffix="%" onChange={(v) => updatePostFx({ glitchAmount: v })} />
              )}

              <label className="toggle-row">
                <span>{t.filmGrain}</span>
                <button type="button" className={`switch ${state.postFx.filmGrain ? 'on' : ''}`} onClick={() => updatePostFx({ filmGrain: !state.postFx.filmGrain })} />
              </label>
              {state.postFx.filmGrain && (
                <SliderControl value={state.postFx.filmGrainAmount} min={5} max={100} suffix="%" onChange={(v) => updatePostFx({ filmGrainAmount: v })} />
              )}

              <label className="toggle-row">
                <span>{t.crtCurvature}</span>
                <button type="button" className={`switch ${state.postFx.crtCurvature ? 'on' : ''}`} onClick={() => updatePostFx({ crtCurvature: !state.postFx.crtCurvature })} />
              </label>
            </div>
          )}

          {tab === 'animation' && (
            <div className="section-block">
              <div className="section-label">{t.secMotion}</div>
              <label className="toggle-row">
                <span>{t.proceduralAnim}</span>
                <button
                  type="button"
                  className={`switch ${state.animated ? 'on' : ''}`}
                  onClick={() => updateState({ animated: !state.animated })}
                />
              </label>

              <div className="control-row">
                <div className="control-header"><span>{t.effectMode}</span></div>
                <select
                  className="select-input"
                  value={state.animationMode}
                  onChange={(e) => updateState({ animationMode: e.target.value as AnimationMode })}
                >
                  <option value="shimmer">Shimmer</option>
                  <option value="wave">Wave Ripple</option>
                  <option value="pulse">Pulse</option>
                  <option value="matrix">Matrix Rain</option>
                </select>
              </div>

              <SliderControl
                label={t.speed}
                value={state.animationSpeed}
                min={0.2}
                max={3}
                step={0.1}
                decimals={1}
                suffix="×"
                onChange={(v) => updateState({ animationSpeed: v })}
              />
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};

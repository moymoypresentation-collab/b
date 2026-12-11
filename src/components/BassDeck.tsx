import React, { useState } from 'react';
import { BookmarkPlus, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
import { OUTPUT_PROFILES } from '../data/presets';
import { BassPreset, BassSettings, EQ_BANDS, OutputProfileId } from '../types/audio';

interface BassDeckProps {
  settings: BassSettings;
  presets: BassPreset[];
  activePresetId: string | null;
  onChange: (next: BassSettings) => void;
  onSelectPreset: (preset: BassPreset) => void;
  onSaveCustomPreset: (name: string) => void;
  onDeleteCustomPreset: (id: string) => void;
  onResetFlat: () => void;
}

export const BassDeck: React.FC<BassDeckProps> = ({
  settings,
  presets,
  activePresetId,
  onChange,
  onSelectPreset,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  onResetFlat,
}) => {
  const [savingName, setSavingName] = useState('');
  const [showSaveForm, setShowSaveForm] = useState(false);

  const updateField = <K extends keyof BassSettings>(key: K, value: BassSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  const updateEqBand = (index: number, db: number) => {
    const nextBands = [...settings.eqBands] as BassSettings['eqBands'];
    nextBands[index] = db;
    onChange({ ...settings, eqBands: nextBands });
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = savingName.trim();
    if (!trimmed) return;
    onSaveCustomPreset(trimmed);
    setSavingName('');
    setShowSaveForm(false);
  };

  return (
    <div className="space-y-4">
      {/* Primary Sub-Bass Hardware Stage */}
      <section className="rounded-3xl border border-white/8 bg-[#14161B] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F4F5F7]">
              Sub-Bass Booster
            </h2>
            <p className="text-xs text-[#8E95A2] mt-0.5">
              {OUTPUT_PROFILES[settings.outputProfile].summary}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => updateField('bypassed', !settings.bypassed)}
              aria-pressed={!settings.bypassed}
              className={`min-h-[44px] rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                settings.bypassed
                  ? 'border-white/12 bg-[#1B1E25] text-[#8E95A2] hover:text-white'
                  : 'border-[#FF5A1F]/40 bg-[#FF5A1F]/15 text-[#FF5A1F]'
              }`}
            >
              {settings.bypassed ? 'Bypassed (A/B)' : 'Boost Active'}
            </button>

            <button
              type="button"
              onClick={onResetFlat}
              aria-label="Reset equalizer to flat"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/10 bg-[#1B1E25] text-[#8E95A2] transition-colors hover:text-white shrink-0"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Output Target Selector */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-2xl bg-[#0B0C0F] p-1.5 border border-white/6">
          {(Object.keys(OUTPUT_PROFILES) as OutputProfileId[]).map((profileId) => {
            const active = settings.outputProfile === profileId;
            return (
              <button
                key={profileId}
                type="button"
                onClick={() => updateField('outputProfile', profileId)}
                className={`min-h-[44px] rounded-xl px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap truncate ${
                  active
                    ? 'bg-[#1F232C] text-[#F4F5F7] shadow-sm'
                    : 'text-[#8E95A2] hover:text-[#F4F5F7]'
                }`}
              >
                {OUTPUT_PROFILES[profileId].shortLabel}
              </button>
            );
          })}
        </div>

        {/* Main Sub-Bass Boost + Crossover Sliders */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-white/6 bg-[#0B0C0F] p-4">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="sub-boost-range" className="text-sm font-medium text-[#F4F5F7]">
                Sub-Bass Gain
              </label>
              <span className="font-mono text-xl font-bold tabular-nums text-[#FF5A1F]">
                +{settings.subBoostDb.toFixed(1)} dB
              </span>
            </div>
            <input
              id="sub-boost-range"
              type="range"
              min={0}
              max={18}
              step={0.5}
              value={settings.subBoostDb}
              onChange={(e) => updateField('subBoostDb', parseFloat(e.target.value))}
              className="studio-slider mt-4 w-full min-h-[44px]"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] tabular-nums text-[#6B7280]">
              <span>0 dB</span>
              <span>+9 dB</span>
              <span>+18 dB</span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/6 bg-[#0B0C0F] p-4">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="sub-freq-range" className="text-sm font-medium text-[#F4F5F7]">
                Sub Crossover
              </label>
              <span className="font-mono text-xl font-bold tabular-nums text-[#F4F5F7]">
                {settings.subFreqHz} Hz
              </span>
            </div>
            <input
              id="sub-freq-range"
              type="range"
              min={45}
              max={95}
              step={1}
              value={settings.subFreqHz}
              onChange={(e) => updateField('subFreqHz', parseInt(e.target.value, 10))}
              className="studio-slider mt-4 w-full min-h-[44px]"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] tabular-nums text-[#6B7280]">
              <span>45 Hz Deep</span>
              <span>70 Hz</span>
              <span>95 Hz Full</span>
            </div>
          </div>
        </div>

        {/* Secondary Shaping Row: Punch, Harmonic Warmth, Limiter, Output */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-white/6 bg-[#0B0C0F] p-3.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="punch-range" className="font-medium text-[#F4F5F7]">
                Punch (120 Hz)
              </label>
              <span className="font-mono tabular-nums text-[#F4F5F7]">
                {settings.punchDb >= 0 ? `+${settings.punchDb.toFixed(1)}` : settings.punchDb.toFixed(1)} dB
              </span>
            </div>
            <input
              id="punch-range"
              type="range"
              min={-4}
              max={12}
              step={0.5}
              value={settings.punchDb}
              onChange={(e) => updateField('punchDb', parseFloat(e.target.value))}
              className="studio-slider mt-2.5 w-full min-h-[40px]"
            />
          </div>

          <div className="rounded-2xl border border-white/6 bg-[#0B0C0F] p-3.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="warmth-range" className="font-medium text-[#F4F5F7]">
                Sub Harmonics
              </label>
              <span className="font-mono tabular-nums text-[#F4F5F7]">
                {settings.warmthPct}%
              </span>
            </div>
            <input
              id="warmth-range"
              type="range"
              min={0}
              max={100}
              step={2}
              value={settings.warmthPct}
              onChange={(e) => updateField('warmthPct', parseInt(e.target.value, 10))}
              className="studio-slider mt-2.5 w-full min-h-[40px]"
            />
          </div>

          <div className="rounded-2xl border border-white/6 bg-[#0B0C0F] p-3.5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="output-gain-range" className="font-medium text-[#F4F5F7]">
                Output Level
              </label>
              <span className="font-mono tabular-nums text-[#F4F5F7]">
                {settings.outputGainPct}%
              </span>
            </div>
            <input
              id="output-gain-range"
              type="range"
              min={20}
              max={115}
              step={1}
              value={settings.outputGainPct}
              onChange={(e) => updateField('outputGainPct', parseInt(e.target.value, 10))}
              className="studio-slider w-full min-h-[36px]"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/6">
          <button
            type="button"
            onClick={() => updateField('limiterEnabled', !settings.limiterEnabled)}
            aria-pressed={settings.limiterEnabled}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-xs font-medium transition-colors border ${
              settings.limiterEnabled
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-white/10 bg-[#1B1E25] text-[#8E95A2]'
            }`}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>
              Anti-Clip Limiter: {settings.limiterEnabled ? 'Protected' : 'Off'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowSaveForm((v) => !v)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/10 bg-[#1B1E25] px-3.5 text-xs font-medium text-[#F4F5F7] transition-colors hover:bg-[#242833]"
          >
            <BookmarkPlus className="h-4 w-4 text-[#FF5A1F]" aria-hidden="true" />
            <span>Save Preset</span>
          </button>
        </div>

        {showSaveForm && (
          <form onSubmit={handleSaveSubmit} className="mt-3 flex items-center gap-2">
            <input
              type="text"
              value={savingName}
              onChange={(e) => setSavingName(e.target.value)}
              placeholder="Preset name (e.g. Gym AirPods Bass)"
              maxLength={32}
              className="min-h-[44px] flex-1 rounded-xl border border-white/12 bg-[#0B0C0F] px-3.5 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#FF5A1F] focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-[#FF5A1F] px-4 text-xs font-semibold text-white hover:bg-[#E04D18] transition-colors whitespace-nowrap"
            >
              Save
            </button>
          </form>
        )}
      </section>

      {/* Preset Bank */}
      <section className="rounded-3xl border border-white/8 bg-[#14161B] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="font-display text-base font-semibold text-[#F4F5F7]">
            Tuning Presets
          </h3>
          <span className="text-xs text-[#8E95A2] tabular-nums">
            {presets.length} profiles
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {presets.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <div
                key={preset.id}
                className={`group relative flex items-center justify-between rounded-2xl border transition-colors ${
                  active
                    ? 'border-[#FF5A1F]/60 bg-[#FF5A1F]/10'
                    : 'border-white/8 bg-[#0B0C0F] hover:border-white/18'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectPreset(preset)}
                  className="flex min-h-[56px] flex-1 flex-col items-start justify-center px-3.5 py-2 text-left"
                >
                  <span className="text-sm font-semibold text-[#F4F5F7] truncate max-w-full">
                    {preset.name}
                  </span>
                  <span className="text-xs text-[#8E95A2] truncate max-w-full mt-0.5">
                    {preset.subtitle}
                  </span>
                </button>
                {preset.isCustom && (
                  <button
                    type="button"
                    onClick={() => onDeleteCustomPreset(preset.id)}
                    aria-label={`Delete ${preset.name}`}
                    className="mr-1.5 flex h-10 w-10 items-center justify-center rounded-xl text-[#8E95A2] hover:bg-white/5 hover:text-red-400 transition-colors shrink-0"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 6-Band Studio Equalizer */}
      <section className="rounded-3xl border border-white/8 bg-[#14161B] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="font-display text-base font-semibold text-[#F4F5F7]">
            6-Band Parametric EQ
          </h3>
          <span className="font-mono text-xs text-[#8E95A2]">±12 dB range</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
          {EQ_BANDS.map((band, idx) => {
            const val = settings.eqBands[idx];
            return (
              <div
                key={band.freq}
                className="flex items-center gap-3 rounded-xl border border-white/6 bg-[#0B0C0F] px-3.5 py-2"
              >
                <span className="w-14 font-mono text-xs font-semibold text-[#8E95A2] shrink-0">
                  {band.label}
                </span>
                <input
                  type="range"
                  aria-label={`${band.label} EQ gain`}
                  min={-12}
                  max={12}
                  step={0.5}
                  value={val}
                  onChange={(e) => updateEqBand(idx, parseFloat(e.target.value))}
                  className="studio-slider flex-1 min-h-[40px]"
                />
                <span
                  className={`w-16 text-right font-mono text-xs font-semibold tabular-nums shrink-0 ${
                    val > 0 ? 'text-[#FF5A1F]' : val < 0 ? 'text-[#8E95A2]' : 'text-[#F4F5F7]'
                  }`}
                >
                  {val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1)} dB
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

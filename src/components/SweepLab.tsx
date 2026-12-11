import React, { useState } from 'react';
import { Activity, Play, Square } from 'lucide-react';
import { ToneWaveform } from '../types/audio';

interface SweepLabProps {
  isPlayingTone: boolean;
  isSweeping: boolean;
  toneFreq: number;
  waveform: ToneWaveform;
  onChangeFreq: (hz: number) => void;
  onChangeWaveform: (w: ToneWaveform) => void;
  onToggleTone: () => void;
  onStartSweep: () => void;
}

const PRESET_FREQS = [28, 35, 45, 55, 64, 80, 100, 125];
const WAVEFORMS: { id: ToneWaveform; label: string }[] = [
  { id: 'sine', label: 'Pure Sine' },
  { id: 'triangle', label: 'Warm Triangle' },
  { id: 'sawtooth', label: 'Harmonic Saw' },
];

export const SweepLab: React.FC<SweepLabProps> = ({
  isPlayingTone,
  isSweeping,
  toneFreq,
  waveform,
  onChangeFreq,
  onChangeWaveform,
  onToggleTone,
  onStartSweep,
}) => {
  const [safetyAck, setSafetyAck] = useState(false);

  return (
    <section className="rounded-3xl border border-white/8 bg-[#14161B] p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F4F5F7]">
            Sub-Bass Calibration &amp; Sweep Lab
          </h2>
          <p className="mt-0.5 text-xs text-[#8E95A2]">
            Test AirPods ear-tip seal, headphone sub-bass roll-off, or car subwoofer crossover points.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSafetyAck((v) => !v)}
          className="text-xs font-medium text-[#8E95A2] underline-offset-2 hover:text-[#F4F5F7]"
        >
          {safetyAck ? 'Volume safety note hidden' : 'Keep volume moderate'}
        </button>
      </div>

      {!safetyAck && (
        <div className="rounded-2xl border border-amber-400/20 bg-amber-400/8 px-4 py-3 text-xs text-amber-200">
          Start at 30–40% iPhone volume before triggering pure sub-bass tones below 45 Hz to protect earphones and speakers.
        </div>
      )}

      {/* Frequency Display & Slider */}
      <div className="rounded-2xl border border-white/8 bg-[#0B0C0F] p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-medium text-[#8E95A2]">Test Oscillator Frequency</span>
          <span className="font-mono text-3xl font-bold tabular-nums text-[#FF5A1F]">
            {toneFreq.toFixed(1)} Hz
          </span>
        </div>

        <input
          type="range"
          aria-label="Test oscillator frequency in Hertz"
          min={20}
          max={160}
          step={0.5}
          value={toneFreq}
          onChange={(e) => onChangeFreq(parseFloat(e.target.value))}
          className="studio-slider mt-4 w-full min-h-[44px]"
        />

        <div className="mt-3 grid grid-cols-4 sm:grid-cols-8 gap-1.5">
          {PRESET_FREQS.map((hz) => (
            <button
              key={hz}
              type="button"
              onClick={() => onChangeFreq(hz)}
              className={`min-h-[40px] rounded-xl border font-mono text-xs font-medium tabular-nums transition-colors ${
                Math.abs(toneFreq - hz) < 0.6
                  ? 'border-[#FF5A1F] bg-[#FF5A1F]/15 text-[#FF5A1F]'
                  : 'border-white/8 bg-[#14161B] text-[#8E95A2] hover:text-white'
              }`}
            >
              {hz} Hz
            </button>
          ))}
        </div>
      </div>

      {/* Waveform & Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {WAVEFORMS.map((w) => (
          <button
            key={w.id}
            type="button"
            onClick={() => onChangeWaveform(w.id)}
            className={`min-h-[44px] rounded-xl border px-3 text-xs font-medium transition-colors ${
              waveform === w.id
                ? 'border-[#F4F5F7]/30 bg-[#1F232C] text-[#F4F5F7]'
                : 'border-white/8 bg-[#0B0C0F] text-[#8E95A2] hover:text-white'
            }`}
          >
            {w.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onToggleTone}
          className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors ${
            isPlayingTone && !isSweeping
              ? 'bg-[#F4F5F7] text-[#0B0C0F] hover:bg-white'
              : 'bg-[#FF5A1F] text-white hover:bg-[#E04D18]'
          }`}
        >
          {isPlayingTone && !isSweeping ? (
            <>
              <Square className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>Stop Test Tone</span>
            </>
          ) : (
            <>
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>Play {toneFreq.toFixed(0)} Hz Tone</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onStartSweep}
          className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors ${
            isSweeping
              ? 'border-[#FF5A1F] bg-[#FF5A1F]/15 text-[#FF5A1F]'
              : 'border-white/12 bg-[#1B1E25] text-[#F4F5F7] hover:bg-[#242833]'
          }`}
        >
          <Activity className="h-4 w-4" aria-hidden="true" />
          <span>{isSweeping ? 'Sweeping 120 → 25 Hz...' : 'Run 120 → 25 Hz Sweep (8s)'}</span>
        </button>
      </div>
    </section>
  );
};

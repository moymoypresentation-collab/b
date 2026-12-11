export type OutputProfileId = 'airpods' | 'headphones' | 'car' | 'speaker';

export interface EQBandMeta {
  freq: number;
  label: string;
  type: 'lowshelf' | 'peaking' | 'highshelf';
}

export const EQ_BANDS: EQBandMeta[] = [
  { freq: 32, label: '32 Hz', type: 'lowshelf' },
  { freq: 64, label: '64 Hz', type: 'peaking' },
  { freq: 125, label: '125 Hz', type: 'peaking' },
  { freq: 250, label: '250 Hz', type: 'peaking' },
  { freq: 1000, label: '1 kHz', type: 'peaking' },
  { freq: 8000, label: '8 kHz', type: 'highshelf' },
];

export interface BassSettings {
  bypassed: boolean;
  subBoostDb: number;
  subFreqHz: number;
  punchDb: number;
  warmthPct: number;
  limiterEnabled: boolean;
  outputGainPct: number;
  eqBands: [number, number, number, number, number, number];
  outputProfile: OutputProfileId;
}

export interface BassPreset {
  id: string;
  name: string;
  subtitle: string;
  isCustom?: boolean;
  settings: Omit<BassSettings, 'bypassed'>;
}

export type AudioSourceMode = 'synth' | 'file' | 'tone';

export interface SynthGroove {
  id: string;
  title: string;
  subtitle: string;
  bpm: number;
  durationLabel: string;
}

export interface YTMusicSavedItem {
  id: string;
  title: string;
  artistOrNote: string;
  url: string;
  addedAt: number;
  recommendedPresetId: string;
}

export type ToneWaveform = 'sine' | 'triangle' | 'sawtooth';

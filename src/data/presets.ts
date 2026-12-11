import { BassPreset, OutputProfileId, SynthGroove, YTMusicSavedItem } from '../types/audio';

export const OUTPUT_PROFILES: Record<
  OutputProfileId,
  { label: string; shortLabel: string; summary: string }
> = {
  airpods: {
    label: 'AirPods / Earbuds',
    shortLabel: 'AirPods',
    summary: 'Compensates for sealed in-ear sub roll-off below 55 Hz while keeping vocals clear.',
  },
  headphones: {
    label: 'Over-Ear Headphones',
    shortLabel: 'Over-Ear',
    summary: 'Wide sub-bass shelf down to 45 Hz with gentle mid-bass control.',
  },
  car: {
    label: 'Car Audio / Sub',
    shortLabel: 'Car Audio',
    summary: 'Strong 55–75 Hz extension with 250 Hz scoop to prevent door panel boominess.',
  },
  speaker: {
    label: 'iPhone Speaker',
    shortLabel: 'iPhone',
    summary: 'Adds 110–140 Hz harmonic punch so small mobile drivers project perceived bass.',
  },
};

export const BUILT_IN_PRESETS: BassPreset[] = [
  {
    id: 'flat-reference',
    name: 'Flat Reference',
    subtitle: 'Neutral 0 dB baseline',
    settings: {
      subBoostDb: 0,
      subFreqHz: 65,
      punchDb: 0,
      warmthPct: 0,
      limiterEnabled: true,
      outputGainPct: 90,
      eqBands: [0, 0, 0, 0, 0, 0],
      outputProfile: 'airpods',
    },
  },
  {
    id: 'airpods-deep',
    name: 'AirPods Pro Deep',
    subtitle: 'Sub extension + clean mids',
    settings: {
      subBoostDb: 9.5,
      subFreqHz: 60,
      punchDb: 3.5,
      warmthPct: 24,
      limiterEnabled: true,
      outputGainPct: 92,
      eqBands: [6.5, 4.5, 1.5, -1.5, 0.5, 1.5],
      outputProfile: 'airpods',
    },
  },
  {
    id: 'sub-zero-808',
    name: 'Sub-Zero 808',
    subtitle: 'Heavy hip-hop & trap sub',
    settings: {
      subBoostDb: 14,
      subFreqHz: 55,
      punchDb: 5,
      warmthPct: 38,
      limiterEnabled: true,
      outputGainPct: 90,
      eqBands: [9, 6.5, 2, -2, 0, 1],
      outputProfile: 'headphones',
    },
  },
  {
    id: 'car-trunk',
    name: 'Car Trunk Shake',
    subtitle: 'Tight cabin slam & anti-mud',
    settings: {
      subBoostDb: 15,
      subFreqHz: 62,
      punchDb: 4,
      warmthPct: 30,
      limiterEnabled: true,
      outputGainPct: 94,
      eqBands: [8.5, 7, 1, -3.5, 0.5, 2],
      outputProfile: 'car',
    },
  },
  {
    id: 'iphone-speaker',
    name: 'iPhone Speaker Boost',
    subtitle: 'Psychoacoustic 120 Hz punch',
    settings: {
      subBoostDb: 6,
      subFreqHz: 85,
      punchDb: 8.5,
      warmthPct: 58,
      limiterEnabled: true,
      outputGainPct: 96,
      eqBands: [-2, 3, 7, 2.5, 1.5, 2],
      outputProfile: 'speaker',
    },
  },
  {
    id: 'late-night',
    name: 'Late Night Warmth',
    subtitle: 'Loudness contour for low volume',
    settings: {
      subBoostDb: 7,
      subFreqHz: 70,
      punchDb: 2.5,
      warmthPct: 18,
      limiterEnabled: true,
      outputGainPct: 86,
      eqBands: [4.5, 3, 1, -1, -0.5, 1],
      outputProfile: 'airpods',
    },
  },
];

export const SYNTH_GROOVES: SynthGroove[] = [
  {
    id: 'trap-808',
    title: '808 Sub Pressure Loop',
    subtitle: '46 Hz sustained 808 & tight hi-hat',
    bpm: 126,
    durationLabel: 'Loop',
  },
  {
    id: 'deep-house',
    title: 'Club Kick & Bassline',
    subtitle: '55 Hz four-on-the-floor & rolling bass',
    bpm: 122,
    durationLabel: 'Loop',
  },
  {
    id: 'lofi-warmth',
    title: 'Warm Sub & Rhodes Chords',
    subtitle: 'Mellow low-end pocket for A/B testing',
    bpm: 86,
    durationLabel: 'Loop',
  },
];

export const DEFAULT_YT_ITEMS: YTMusicSavedItem[] = [
  {
    id: 'yt-bass-test',
    title: 'Sub-Bass & 808 Essentials Mix',
    artistOrNote: 'Search YT Music · Pair with Sub-Zero 808',
    url: 'https://music.youtube.com/search?q=808+bass+test+playlist',
    addedAt: 1733900000000,
    recommendedPresetId: 'sub-zero-808',
  },
  {
    id: 'yt-electronic',
    title: 'Deep House & Club Low-End',
    artistOrNote: 'Search YT Music · Pair with AirPods Pro Deep',
    url: 'https://music.youtube.com/search?q=deep+house+bass+mix',
    addedAt: 1733900001000,
    recommendedPresetId: 'airpods-deep',
  },
  {
    id: 'yt-car-bangers',
    title: 'Car Audio Bass Hits',
    artistOrNote: 'Search YT Music · Pair with Car Trunk Shake',
    url: 'https://music.youtube.com/search?q=car+audio+bass+boosted+songs',
    addedAt: 1733900002000,
    recommendedPresetId: 'car-trunk',
  },
];

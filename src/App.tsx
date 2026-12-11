import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ExternalLink, Headphones, Music2, Sliders } from 'lucide-react';
import { bassEngine } from './audio/bassEngine';
import { AudioSourcePanel } from './components/AudioSourcePanel';
import { BassDeck } from './components/BassDeck';
import { IOSSetupGuide } from './components/IOSSetupGuide';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SpectrumVisualizer } from './components/SpectrumVisualizer';
import { SweepLab } from './components/SweepLab';
import { YTMusicCompanion } from './components/YTMusicCompanion';
import { BUILT_IN_PRESETS, DEFAULT_YT_ITEMS } from './data/presets';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  BassPreset,
  BassSettings,
  SynthGroove,
  ToneWaveform,
  YTMusicSavedItem,
} from './types/audio';

type ActiveTab = 'boost' | 'ytmusic' | 'sweep' | 'ios';

const SETTINGS_STORAGE_KEY = 'subpulse_settings_v1';
const CUSTOM_PRESETS_KEY = 'subpulse_custom_presets_v1';
const YT_ITEMS_KEY = 'subpulse_yt_items_v1';

const DEFAULT_SETTINGS: BassSettings = {
  bypassed: false,
  ...BUILT_IN_PRESETS[1].settings, // AirPods Pro Deep default
};

export default function App() {
  const { isInstalled } = usePWAInstall();
  const [activeTab, setActiveTab] = useState<ActiveTab>('boost');

  const [settings, setSettings] = useState<BassSettings>(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) return JSON.parse(raw) as BassSettings;
    } catch {
      // Ignore parse errors
    }
    return DEFAULT_SETTINGS;
  });

  const [customPresets, setCustomPresets] = useState<BassPreset[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_PRESETS_KEY);
      if (raw) return JSON.parse(raw) as BassPreset[];
    } catch {
      // Ignore
    }
    return [];
  });

  const [activePresetId, setActivePresetId] = useState<string | null>('airpods-deep');

  const [ytItems, setYtItems] = useState<YTMusicSavedItem[]>(() => {
    try {
      const raw = localStorage.getItem(YT_ITEMS_KEY);
      if (raw) return JSON.parse(raw) as YTMusicSavedItem[];
    } catch {
      // Ignore
    }
    return DEFAULT_YT_ITEMS;
  });

  // Playback state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeMode, setActiveMode] = useState<'synth' | 'file'>('synth');
  const [activeGrooveId, setActiveGrooveId] = useState<string | null>(null);
  const [isPlayingGroove, setIsPlayingGroove] = useState(false);
  const [isPlayingFile, setIsPlayingFile] = useState(false);
  const [loadedFileName, setLoadedFileName] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Sweep / tone state
  const [isPlayingTone, setIsPlayingTone] = useState(false);
  const [isSweeping, setIsSweeping] = useState(false);
  const [toneFreq, setToneFreq] = useState(55);
  const [waveform, setWaveform] = useState<ToneWaveform>('sine');

  const allPresets = useMemo(
    () => [...BUILT_IN_PRESETS, ...customPresets],
    [customPresets]
  );

  // Sync settings to Web Audio engine & localStorage
  useEffect(() => {
    bassEngine.applySettings(settings);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(customPresets));
    } catch {
      // Ignore
    }
  }, [customPresets]);

  useEffect(() => {
    try {
      localStorage.setItem(YT_ITEMS_KEY, JSON.stringify(ytItems));
    } catch {
      // Ignore
    }
  }, [ytItems]);

  // Attach HTMLAudioElement once mounted
  useEffect(() => {
    if (audioRef.current) {
      bassEngine.attachAudioElement(audioRef.current);
    }
    return () => {
      bassEngine.stopSynth();
      bassEngine.stopTone();
    };
  }, []);

  const stopAllPlayback = useCallback(() => {
    bassEngine.stopSynth();
    bassEngine.stopTone();
    bassEngine.pauseFile();
    setIsPlayingGroove(false);
    setActiveGrooveId(null);
    setIsPlayingFile(false);
    setIsPlayingTone(false);
    setIsSweeping(false);
  }, []);

  const handlePlayGroove = (groove: SynthGroove) => {
    stopAllPlayback();
    setActiveMode('synth');
    setActiveGrooveId(groove.id);
    setIsPlayingGroove(true);
    bassEngine.startSynth(groove.id, groove.bpm, groove.title);
  };

  const handleSelectFile = (file: File) => {
    stopAllPlayback();
    setActiveMode('file');
    setLoadedFileName(file.name.replace(/\.[^/.]+$/, ''));
    setCurrentTime(0);
    setDuration(0);
    bassEngine.loadAudioFile(file);
    void bassEngine
      .playFile()
      .then(() => {
        setIsPlayingFile(true);
      })
      .catch(() => {
        setIsPlayingFile(false);
      });
  };

  const handleToggleFilePlay = () => {
    if (!loadedFileName) return;
    if (isPlayingFile) {
      bassEngine.pauseFile();
      setIsPlayingFile(false);
    } else {
      bassEngine.stopSynth();
      bassEngine.stopTone();
      setIsPlayingGroove(false);
      setIsPlayingTone(false);
      setIsSweeping(false);
      setActiveMode('file');
      void bassEngine.playFile().then(() => setIsPlayingFile(true));
    }
  };

  const handleSeekFile = (timeSec: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = timeSec;
      setCurrentTime(timeSec);
    }
  };

  // Wire iOS Lock Screen Media Session controls
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.setActionHandler('play', () => {
        if (activeMode === 'file' && loadedFileName) {
          void bassEngine.playFile().then(() => setIsPlayingFile(true));
        }
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        if (activeMode === 'file') {
          bassEngine.pauseFile();
          setIsPlayingFile(false);
        } else {
          stopAllPlayback();
        }
      });
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (details.seekTime !== undefined && audioRef.current) {
          audioRef.current.currentTime = details.seekTime;
          setCurrentTime(details.seekTime);
        }
      });
    } catch {
      // Ignore unsupported media session actions
    }
  }, [activeMode, loadedFileName, stopAllPlayback]);

  // Sweep / Tone handlers
  const handleChangeToneFreq = (hz: number) => {
    setToneFreq(hz);
    if (isPlayingTone) {
      bassEngine.setToneFrequency(hz);
    }
  };

  const handleChangeWaveform = (next: ToneWaveform) => {
    setWaveform(next);
    if (isPlayingTone) {
      bassEngine.setToneWaveform(next);
    }
  };

  const handleToggleTone = () => {
    if (isPlayingTone && !isSweeping) {
      bassEngine.stopTone();
      setIsPlayingTone(false);
      setIsSweeping(false);
    } else {
      stopAllPlayback();
      bassEngine.startTone(toneFreq, waveform);
      setIsPlayingTone(true);
      setIsSweeping(false);
    }
  };

  const handleStartSweep = () => {
    if (isSweeping) {
      bassEngine.stopTone();
      setIsPlayingTone(false);
      setIsSweeping(false);
      return;
    }
    stopAllPlayback();
    setIsPlayingTone(true);
    setIsSweeping(true);
    bassEngine.startLogSweep(
      120,
      25,
      8,
      waveform,
      (hz) => setToneFreq(hz),
      () => {
        setIsPlayingTone(false);
        setIsSweeping(false);
      }
    );
  };

  // Preset & Settings handlers
  const handleSettingsChange = (next: BassSettings) => {
    setSettings(next);
    setActivePresetId(null);
  };

  const handleSelectPreset = (preset: BassPreset) => {
    setSettings({
      bypassed: false,
      ...preset.settings,
    });
    setActivePresetId(preset.id);
  };

  const handleApplyPresetById = (presetId: string) => {
    const found = allPresets.find((p) => p.id === presetId);
    if (found) {
      handleSelectPreset(found);
      setActiveTab('boost');
    }
  };

  const handleSaveCustomPreset = (name: string) => {
    const id = `custom-${Date.now()}`;
    const newPreset: BassPreset = {
      id,
      name,
      subtitle: `+${settings.subBoostDb.toFixed(1)} dB @ ${settings.subFreqHz} Hz`,
      isCustom: true,
      settings: {
        subBoostDb: settings.subBoostDb,
        subFreqHz: settings.subFreqHz,
        punchDb: settings.punchDb,
        warmthPct: settings.warmthPct,
        limiterEnabled: settings.limiterEnabled,
        outputGainPct: settings.outputGainPct,
        eqBands: [...settings.eqBands] as BassSettings['eqBands'],
        outputProfile: settings.outputProfile,
      },
    };
    setCustomPresets((prev) => [...prev, newPreset]);
    setActivePresetId(id);
  };

  const handleDeleteCustomPreset = (id: string) => {
    setCustomPresets((prev) => prev.filter((p) => p.id !== id));
    if (activePresetId === id) setActivePresetId(null);
  };

  const handleResetFlat = () => {
    handleSelectPreset(BUILT_IN_PRESETS[0]);
  };

  // YT Music companion library handlers
  const handleAddYtItem = (item: Omit<YTMusicSavedItem, 'id' | 'addedAt'>) => {
    setYtItems((prev) => [
      {
        ...item,
        id: `yt-${Date.now()}`,
        addedAt: Date.now(),
      },
      ...prev,
    ]);
  };

  const handleRemoveYtItem = (id: string) => {
    setYtItems((prev) => prev.filter((item) => item.id !== id));
  };

  const anyAudioPlaying = isPlayingGroove || isPlayingFile || isPlayingTone;

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'boost', label: 'Bass Deck', icon: <Sliders className="h-5 w-5" aria-hidden="true" /> },
    { id: 'ytmusic', label: 'YT Music', icon: <Music2 className="h-5 w-5" aria-hidden="true" /> },
    { id: 'sweep', label: 'Sweep Lab', icon: <Activity className="h-5 w-5" aria-hidden="true" /> },
    { id: 'ios', label: 'iOS Setup', icon: <Headphones className="h-5 w-5" aria-hidden="true" /> },
  ];

  return (
    <div className="min-h-screen bg-[#0B0C0F] text-[#F4F5F7] pb-24 lg:pb-10">
      {/* Hidden iOS-compatible Audio Element routed into Web Audio DSP */}
      <audio
        ref={audioRef}
        playsInline
        crossOrigin="anonymous"
        onTimeUpdate={() => {
          if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) setDuration(audioRef.current.duration);
        }}
        onEnded={() => setIsPlayingFile(false)}
        className="hidden"
      />

      {/* Sticky Top Navigation Bar (3-zone Top Bar Contract) */}
      <header className="sticky top-0 z-30 pt-safe border-b border-white/8 bg-[#0B0C0F]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('boost')}
            className="font-display text-lg font-bold tracking-tight text-[#F4F5F7] whitespace-nowrap shrink-0 text-left"
          >
            SubPulse
          </button>

          {/* Zone 2: Clean Desktop Navigation Links */}
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-6">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-[#F4F5F7]' : 'text-[#8E95A2] hover:text-[#F4F5F7]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[1px] h-0.5 bg-[#FF5A1F]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            {isInstalled ? (
              <a
                href="https://music.youtube.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#FF5A1F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#E04D18] whitespace-nowrap shrink-0"
              >
                <span>Open YT Music</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : (
              <PWAInstallButton />
            )}
          </div>
        </div>
      </header>

      {/* Main Responsive Viewport Canvas */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6">
        {activeTab === 'boost' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <SpectrumVisualizer settings={settings} isPlaying={anyAudioPlaying} />
              <BassDeck
                settings={settings}
                presets={allPresets}
                activePresetId={activePresetId}
                onChange={handleSettingsChange}
                onSelectPreset={handleSelectPreset}
                onSaveCustomPreset={handleSaveCustomPreset}
                onDeleteCustomPreset={handleDeleteCustomPreset}
                onResetFlat={handleResetFlat}
              />
            </div>

            <div className="lg:col-span-5 space-y-4">
              <AudioSourcePanel
                activeMode={activeMode}
                activeGrooveId={activeGrooveId}
                isPlaying={isPlayingGroove || isPlayingFile}
                loadedFileName={loadedFileName}
                currentTime={currentTime}
                duration={duration}
                onPlayGroove={handlePlayGroove}
                onStopAll={stopAllPlayback}
                onSelectFile={handleSelectFile}
                onToggleFilePlay={handleToggleFilePlay}
                onSeekFile={handleSeekFile}
              />

              {/* Desktop Quick Access Companion Card */}
              <section className="rounded-3xl border border-white/8 bg-[#14161B] p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#F4F5F7]">
                      YouTube Music iOS Bridge
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#8E95A2]">
                      Launch YT Music tracks directly into the iOS app or follow the iPhone Headphone Accommodations guide to boost bass inside native YT Music playback.
                    </p>
                  </div>
                </div>
                <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('ytmusic')}
                    className="min-h-[44px] rounded-xl bg-[#FF5A1F] px-3 text-xs font-semibold text-white hover:bg-[#E04D18] transition-colors whitespace-nowrap"
                  >
                    YT Music Launcher
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('ios')}
                    className="min-h-[44px] rounded-xl border border-white/10 bg-[#1B1E25] px-3 text-xs font-medium text-[#F4F5F7] hover:bg-[#242833] transition-colors whitespace-nowrap"
                  >
                    iOS Setup Checklist
                  </button>
                </div>
              </section>
            </div>
          </div>
        )}

        {activeTab === 'ytmusic' && (
          <div className="mx-auto max-w-4xl">
            <YTMusicCompanion
              items={ytItems}
              presets={allPresets}
              onAddItem={handleAddYtItem}
              onRemoveItem={handleRemoveYtItem}
              onApplyPreset={handleApplyPresetById}
            />
          </div>
        )}

        {activeTab === 'sweep' && (
          <div className="mx-auto max-w-4xl space-y-4">
            <SpectrumVisualizer settings={settings} isPlaying={anyAudioPlaying} />
            <SweepLab
              isPlayingTone={isPlayingTone}
              isSweeping={isSweeping}
              toneFreq={toneFreq}
              waveform={waveform}
              onChangeFreq={handleChangeToneFreq}
              onChangeWaveform={handleChangeWaveform}
              onToggleTone={handleToggleTone}
              onStartSweep={handleStartSweep}
            />
          </div>
        )}

        {activeTab === 'ios' && (
          <div className="mx-auto max-w-4xl">
            <IOSSetupGuide />
          </div>
        )}
      </main>

      {/* Mobile Fixed Bottom Thumb-Zone Navigation (hidden on lg desktop) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-white/8 bg-[#0B0C0F]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-4 items-center h-15">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-[#FF5A1F]' : 'text-[#8E95A2] hover:text-[#F4F5F7]'
                }`}
              >
                {item.icon}
                <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}

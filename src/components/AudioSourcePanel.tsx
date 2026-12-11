import React, { useRef, useState } from 'react';
import { Disc3, FolderOpen, Pause, Play, Square, Volume2 } from 'lucide-react';
import { SYNTH_GROOVES } from '../data/presets';
import { SynthGroove } from '../types/audio';

interface AudioSourcePanelProps {
  activeMode: 'synth' | 'file';
  activeGrooveId: string | null;
  isPlaying: boolean;
  loadedFileName: string | null;
  currentTime: number;
  duration: number;
  onPlayGroove: (groove: SynthGroove) => void;
  onStopAll: () => void;
  onSelectFile: (file: File) => void;
  onToggleFilePlay: () => void;
  onSeekFile: (timeSec: number) => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const AudioSourcePanel: React.FC<AudioSourcePanelProps> = ({
  activeMode,
  activeGrooveId,
  isPlaying,
  loadedFileName,
  currentTime,
  duration,
  onPlayGroove,
  onStopAll,
  onSelectFile,
  onToggleFilePlay,
  onSeekFile,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [sourceTab, setSourceTab] = useState<'file' | 'synth'>(activeMode);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSourceTab('file');
      onSelectFile(file);
    }
    e.target.value = '';
  };

  return (
    <section className="rounded-3xl border border-white/8 bg-[#14161B] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F4F5F7]">
            Audio Source Deck
          </h2>
          <p className="text-xs text-[#8E95A2] mt-0.5">
            Process local iOS files or test bass with built-in sub grooves.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[#0B0C0F] p-1 border border-white/6">
          <button
            type="button"
            onClick={() => setSourceTab('synth')}
            className={`min-h-[40px] rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
              sourceTab === 'synth'
                ? 'bg-[#1F232C] text-[#F4F5F7]'
                : 'text-[#8E95A2] hover:text-[#F4F5F7]'
            }`}
          >
            Bass Loops
          </button>
          <button
            type="button"
            onClick={() => setSourceTab('file')}
            className={`min-h-[40px] rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
              sourceTab === 'file'
                ? 'bg-[#1F232C] text-[#F4F5F7]'
                : 'text-[#8E95A2] hover:text-[#F4F5F7]'
            }`}
          >
            iOS Files
          </button>
        </div>
      </div>

      {sourceTab === 'synth' ? (
        <div className="mt-4 space-y-2.5">
          {SYNTH_GROOVES.map((groove) => {
            const running = isPlaying && activeMode === 'synth' && activeGrooveId === groove.id;
            return (
              <div
                key={groove.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-3 transition-colors ${
                  running
                    ? 'border-[#FF5A1F]/50 bg-[#FF5A1F]/10'
                    : 'border-white/8 bg-[#0B0C0F]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-[#F4F5F7]">
                      {groove.title}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[#8E95A2]">
                    {groove.subtitle} · {groove.bpm} BPM
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => (running ? onStopAll() : onPlayGroove(groove))}
                  aria-label={running ? `Stop ${groove.title}` : `Play ${groove.title}`}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    running
                      ? 'bg-[#FF5A1F] text-white hover:bg-[#E04D18]'
                      : 'bg-[#1B1E25] text-[#F4F5F7] hover:bg-[#262B35]'
                  }`}
                >
                  {running ? (
                    <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                  ) : (
                    <Play className="h-4 w-4 fill-current ml-0.5" aria-hidden="true" />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.m4a,.wav,.aac,.flac,.ogg"
            onChange={handleFileChange}
            className="sr-only"
            id="audio-file-picker"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl border border-dashed border-white/20 bg-[#0B0C0F] px-4 py-3 text-sm font-medium text-[#F4F5F7] transition-colors hover:border-[#FF5A1F]/60 hover:bg-[#181B22]"
          >
            <FolderOpen className="h-4 w-4 text-[#FF5A1F]" aria-hidden="true" />
            <span>Open Track from iPhone Files / Drive</span>
          </button>

          {loadedFileName ? (
            <div className="rounded-2xl border border-white/8 bg-[#0B0C0F] p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FF5A1F]/15 text-[#FF5A1F]">
                    <Disc3 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#F4F5F7]">
                      {loadedFileName}
                    </p>
                    <p className="font-mono text-xs tabular-nums text-[#8E95A2]">
                      {formatTime(currentTime)} / {formatTime(duration)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onToggleFilePlay}
                  aria-label={isPlaying && activeMode === 'file' ? 'Pause track' : 'Play track'}
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FF5A1F] text-white transition-colors hover:bg-[#E04D18]"
                >
                  {isPlaying && activeMode === 'file' ? (
                    <Pause className="h-5 w-5 fill-current" aria-hidden="true" />
                  ) : (
                    <Play className="h-5 w-5 fill-current ml-0.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              <input
                type="range"
                aria-label="Track playback position"
                min={0}
                max={duration > 0 ? duration : 100}
                step={0.1}
                value={Math.min(currentTime, duration || 100)}
                onChange={(e) => onSeekFile(parseFloat(e.target.value))}
                className="studio-slider mt-3 w-full min-h-[36px]"
              />
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border border-white/6 bg-[#0B0C0F] px-4 py-3 text-xs text-[#8E95A2]">
              <Volume2 className="h-4 w-4 shrink-0 text-[#8E95A2]" aria-hidden="true" />
              <span>
                Supports MP3, M4A, AAC, WAV, and FLAC. Plays in iOS Lock Screen via Media Session.
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

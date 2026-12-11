import React, { useState } from 'react';
import { ExternalLink, Info, Plus, Search, Trash2 } from 'lucide-react';
import { BassPreset, YTMusicSavedItem } from '../types/audio';

interface YTMusicCompanionProps {
  items: YTMusicSavedItem[];
  presets: BassPreset[];
  onAddItem: (item: Omit<YTMusicSavedItem, 'id' | 'addedAt'>) => void;
  onRemoveItem: (id: string) => void;
  onApplyPreset: (presetId: string) => void;
}

function normalizeYTMusicUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'https://music.youtube.com/';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed
      .replace('https://www.youtube.com/', 'https://music.youtube.com/')
      .replace('https://youtube.com/', 'https://music.youtube.com/');
  }
  return `https://music.youtube.com/search?q=${encodeURIComponent(trimmed)}`;
}

export const YTMusicCompanion: React.FC<YTMusicCompanionProps> = ({
  items,
  presets,
  onAddItem,
  onRemoveItem,
  onApplyPreset,
}) => {
  const [title, setTitle] = useState('');
  const [urlOrQuery, setUrlOrQuery] = useState('');
  const [presetId, setPresetId] = useState(presets[1]?.id ?? 'sub-zero-808');
  const [quickSearch, setQuickSearch] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim() || urlOrQuery.trim();
    if (!cleanTitle) return;
    onAddItem({
      title: cleanTitle,
      artistOrNote: urlOrQuery.includes('http') ? 'Saved YT Music Link' : 'Saved YT Music Search',
      url: normalizeYTMusicUrl(urlOrQuery || cleanTitle),
      recommendedPresetId: presetId,
    });
    setTitle('');
    setUrlOrQuery('');
  };

  const quickSearchUrl = quickSearch.trim()
    ? `https://music.youtube.com/search?q=${encodeURIComponent(quickSearch.trim())}`
    : 'https://music.youtube.com/';

  return (
    <div className="space-y-4">
      {/* Honest iOS Compatibility Architecture Notice */}
      <section className="rounded-3xl border border-white/8 bg-[#14161B] p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF5A1F]/15 text-[#FF5A1F]">
            <Info className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-[#F4F5F7]">
              How SubPulse Works with YouTube Music on iOS
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#8E95A2]">
              iOS isolates audio inside the native YouTube Music app so no Safari web app can intercept its live stream directly. Use SubPulse in two ways: launch saved YT Music tracks directly into the iOS YT Music app paired with our iOS Headphone Bass Guide, or open downloaded/owned audio files in the Audio Source Deck for live Web Audio sub-bass DSP.
            </p>
          </div>
        </div>
      </section>

      {/* Quick Launch Search into YT Music iOS */}
      <section className="rounded-3xl border border-white/8 bg-[#14161B] p-4 sm:p-5">
        <h3 className="font-display text-base font-semibold text-[#F4F5F7]">
          Quick Launch YT Music iOS
        </h3>
        <p className="mt-0.5 text-xs text-[#8E95A2]">
          Opens Universal Links directly in the YouTube Music app when installed on iPhone.
        </p>

        <div className="mt-3 flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Search song, artist, or paste YT Music link..."
              className="min-h-[48px] w-full rounded-xl border border-white/12 bg-[#0B0C0F] pl-10 pr-3.5 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#FF5A1F] focus:outline-none"
            />
          </div>
          <a
            href={quickSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#FF5A1F] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#E04D18] whitespace-nowrap shrink-0"
          >
            <span>Open in YT Music</span>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* Saved YT Music + Bass Profile Launcher */}
      <section className="rounded-3xl border border-white/8 bg-[#14161B] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="font-display text-base font-semibold text-[#F4F5F7]">
            YT Music Bass Queue
          </h3>
          <span className="text-xs text-[#8E95A2] tabular-nums">{items.length} saved</span>
        </div>

        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-12 gap-2 mb-4">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Track or playlist name"
            className="sm:col-span-4 min-h-[44px] rounded-xl border border-white/12 bg-[#0B0C0F] px-3.5 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#FF5A1F] focus:outline-none"
          />
          <input
            type="text"
            value={urlOrQuery}
            onChange={(e) => setUrlOrQuery(e.target.value)}
            placeholder="music.youtube.com/... or search term"
            className="sm:col-span-4 min-h-[44px] rounded-xl border border-white/12 bg-[#0B0C0F] px-3.5 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#FF5A1F] focus:outline-none"
          />
          <select
            value={presetId}
            onChange={(e) => setPresetId(e.target.value)}
            aria-label="Recommended bass preset"
            className="sm:col-span-2 min-h-[44px] rounded-xl border border-white/12 bg-[#0B0C0F] px-3 text-xs text-[#F4F5F7] focus:border-[#FF5A1F] focus:outline-none"
          >
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="sm:col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#F4F5F7] px-3 text-xs font-semibold text-[#0B0C0F] hover:bg-white transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add</span>
          </button>
        </form>

        <div className="space-y-2">
          {items.map((item) => {
            const matchedPreset = presets.find((p) => p.id === item.recommendedPresetId);
            return (
              <div
                key={item.id}
                className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 rounded-2xl border border-white/8 bg-[#0B0C0F] p-3.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#F4F5F7]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[#8E95A2]">
                    {item.artistOrNote}
                    {matchedPreset ? ` · ${matchedPreset.name}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {matchedPreset && (
                    <button
                      type="button"
                      onClick={() => onApplyPreset(matchedPreset.id)}
                      className="min-h-[40px] rounded-xl border border-white/10 bg-[#1B1E25] px-3 text-xs font-medium text-[#F4F5F7] hover:bg-[#242833] transition-colors whitespace-nowrap"
                    >
                      Load EQ
                    </button>
                  )}
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#FF5A1F]/15 border border-[#FF5A1F]/35 px-3 text-xs font-semibold text-[#FF5A1F] hover:bg-[#FF5A1F]/25 transition-colors whitespace-nowrap"
                  >
                    <span>Launch</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label={`Remove ${item.title}`}
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-[#8E95A2] hover:bg-white/5 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

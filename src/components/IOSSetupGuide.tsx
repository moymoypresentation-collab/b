import React, { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Headphones, Sliders, Smartphone, Speaker } from 'lucide-react';

interface GuideStep {
  id: string;
  title: string;
  pathLabel: string;
  detail: string;
  icon: 'phone' | 'yt' | 'headphones' | 'speaker';
}

const GUIDE_STEPS: GuideStep[] = [
  {
    id: 'pwa-install',
    title: 'Install SubPulse as an iOS Home Screen App',
    pathLabel: 'Safari → Share → Add to Home Screen',
    detail:
      'Running SubPulse in standalone iOS mode unlocks full-screen controls, offline DSP presets, and reliable Web Audio playback.',
    icon: 'phone',
  },
  {
    id: 'yt-audio-quality',
    title: 'Set YouTube Music iOS Quality to Always High',
    pathLabel: 'YT Music App → Profile → Settings → Playback & restrictions',
    detail:
      'Enable "Audio quality on Wi-Fi: Always High" and "Audio quality on mobile network: High" so 30–60 Hz sub-bass transients are not compressed away.',
    icon: 'yt',
  },
  {
    id: 'ios-headphone-accomm',
    title: 'Tune iOS System Headphone Accommodations',
    pathLabel: 'iPhone Settings → Accessibility → Audio & Visual → Headphone Accommodations',
    detail:
      'Turn on Headphone Accommodations, choose Balanced Tone (Slight or Moderate) for AirPods/Beats, which adds low-end body across the native YT Music iOS app.',
    icon: 'headphones',
  },
  {
    id: 'airpods-spatial-off',
    title: 'Disable Fixed Spatial Audio for Maximum Bass Punch',
    pathLabel: 'iPhone Control Center → Long-press Volume → Spatial Audio',
    detail:
      'Switch Spatial Audio to Off when listening to heavy hip-hop, trap, or EDM on YT Music—stereo direct mode preserves full sub-bass phase alignment.',
    icon: 'speaker',
  },
];

const STORAGE_KEY = 'subpulse_ios_checklist_v1';

export const IOSSetupGuide: React.FC = () => {
  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(completedIds));
    } catch {
      // Ignore storage errors
    }
  }, [completedIds]);

  const toggleStep = (id: string) => {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const renderIcon = (icon: GuideStep['icon']) => {
    switch (icon) {
      case 'phone':
        return <Smartphone className="h-5 w-5" aria-hidden="true" />;
      case 'yt':
        return <Sliders className="h-5 w-5" aria-hidden="true" />;
      case 'headphones':
        return <Headphones className="h-5 w-5" aria-hidden="true" />;
      case 'speaker':
        return <Speaker className="h-5 w-5" aria-hidden="true" />;
    }
  };

  return (
    <section className="rounded-3xl border border-white/8 bg-[#14161B] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F4F5F7]">
            iPhone &amp; YouTube Music Bass Optimization Checklist
          </h2>
          <p className="mt-0.5 text-xs text-[#8E95A2]">
            Recommended iOS system settings to maximize sub-bass in the YouTube Music app.
          </p>
        </div>
        <span className="font-mono text-xs font-semibold tabular-nums text-[#FF5A1F]">
          {completedIds.length} / {GUIDE_STEPS.length} done
        </span>
      </div>

      <div className="space-y-3">
        {GUIDE_STEPS.map((step) => {
          const checked = completedIds.includes(step.id);
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => toggleStep(step.id)}
              aria-pressed={checked}
              className={`flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-colors ${
                checked
                  ? 'border-emerald-500/30 bg-emerald-500/8'
                  : 'border-white/8 bg-[#0B0C0F] hover:border-white/18'
              }`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  checked ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[#1B1E25] text-[#FF5A1F]'
                }`}
              >
                {renderIcon(step.icon)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#F4F5F7]">{step.title}</p>
                <p className="mt-0.5 font-mono text-[11px] text-[#FF5A1F]">{step.pathLabel}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#8E95A2]">{step.detail}</p>
              </div>
              <div className="shrink-0 pt-0.5 text-[#8E95A2]">
                {checked ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                ) : (
                  <Circle className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};

import React, { useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#FF5A1F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#E04D18] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5A1F]"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        <span>Install App</span>
      </button>
    );
  }

  // Always offer the iOS Home Screen guide on iOS Safari (and allow previewing on desktop)
  return (
    <>
      <button
        type="button"
        onClick={() => setShowIOSGuide(true)}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#FF5A1F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#E04D18] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5A1F]"
      >
        <Smartphone className="h-4 w-4" aria-hidden="true" />
        <span>{isIOS ? 'Add to iPhone' : 'iOS Web App'}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
        >
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#14161B] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="ios-install-title" className="font-display text-xl font-semibold text-[#F4F5F7]">
                  Install SubPulse on iOS
                </h2>
                <p className="mt-1 text-sm text-[#8E95A2]">
                  Run full-screen from your iPhone Home Screen with offline DSP presets.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close installation guide"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#1B1E25] text-[#8E95A2] hover:text-white transition-colors shrink-0"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <ol className="mt-5 space-y-3">
              <li className="flex items-start gap-3 rounded-2xl border border-white/8 bg-[#1B1E25] p-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FF5A1F]/15 text-[#FF5A1F]">
                  <Share className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#F4F5F7]">1. Open in Safari &amp; tap Share</p>
                  <p className="mt-0.5 text-xs text-[#8E95A2]">
                    Tap the Share icon at the bottom of Safari on iPhone (or top-right on iPad).
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3 rounded-2xl border border-white/8 bg-[#1B1E25] p-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FF5A1F]/15 text-[#FF5A1F]">
                  <PlusSquare className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#F4F5F7]">2. Tap &ldquo;Add to Home Screen&rdquo;</p>
                  <p className="mt-0.5 text-xs text-[#8E95A2]">
                    Scroll the share sheet, select Add to Home Screen, then confirm with Add.
                  </p>
                </div>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#F4F5F7] text-sm font-semibold text-[#0B0C0F] transition-colors hover:bg-white"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
};

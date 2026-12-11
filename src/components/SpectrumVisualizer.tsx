import React, { useEffect, useRef } from 'react';
import { bassEngine } from '../audio/bassEngine';
import { BassSettings } from '../types/audio';

interface SpectrumVisualizerProps {
  settings: BassSettings;
  isPlaying: boolean;
}

const LOG_MIN = Math.log10(20);
const LOG_MAX = Math.log10(16000);
const GRID_FREQS = [
  { hz: 32, label: '32' },
  { hz: 64, label: '64' },
  { hz: 125, label: '125' },
  { hz: 250, label: '250' },
  { hz: 1000, label: '1k' },
  { hz: 4000, label: '4k' },
  { hz: 12000, label: '12k' },
];

export const SpectrumVisualizer: React.FC<SpectrumVisualizerProps> = ({
  settings,
  isPlaying,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const subReadoutRef = useRef<HTMLSpanElement | null>(null);
  const grReadoutRef = useRef<HTMLSpanElement | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    let rafId = 0;
    const numCurvePoints = 128;
    const curveFreqs = new Float32Array(new ArrayBuffer(numCurvePoints * 4));
    for (let i = 0; i < numCurvePoints; i++) {
      const t = i / (numCurvePoints - 1);
      curveFreqs[i] = Math.pow(10, LOG_MIN + t * (LOG_MAX - LOG_MIN));
    }

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const padTop = 14;
      const padBottom = 24;
      const plotH = height - padTop - padBottom;
      const zeroY = padTop + plotH * 0.56;

      // Subtle sub-bass region highlight (20 Hz - 120 Hz)
      const subEndX =
        ((Math.log10(120) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * width;
      ctx.fillStyle = 'rgba(255, 90, 31, 0.05)';
      ctx.fillRect(0, padTop, subEndX, plotH);

      // Horizontal 0 dB and +/- 12 dB lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1;
      [-12, 0, 12].forEach((db) => {
        const y = zeroY - (db / 24) * plotH;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      });

      // Vertical frequency grid
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#6B7280';
      ctx.textAlign = 'center';
      GRID_FREQS.forEach(({ hz, label }) => {
        const x = ((Math.log10(hz) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * width;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.beginPath();
        ctx.moveTo(x, padTop);
        ctx.lineTo(x, padTop + plotH);
        ctx.stroke();
        ctx.fillText(label, x, height - 7);
      });

      // Real-time FFT spectrum bars
      const spectrum = bassEngine.getSpectrumData();
      const sampleRate = bassEngine.getSampleRate();
      let subSum = 0;
      let subCount = 0;

      if (spectrum && isPlaying) {
        const nyquist = sampleRate / 2;
        const binCount = spectrum.length;
        const barCount = 56;
        const barGap = 2;
        const barW = Math.max(2, width / barCount - barGap);

        for (let i = 0; i < barCount; i++) {
          const t0 = i / barCount;
          const t1 = (i + 1) / barCount;
          const f0 = Math.pow(10, LOG_MIN + t0 * (LOG_MAX - LOG_MIN));
          const f1 = Math.pow(10, LOG_MIN + t1 * (LOG_MAX - LOG_MIN));
          const b0 = Math.max(1, Math.floor((f0 / nyquist) * binCount));
          const b1 = Math.min(binCount - 1, Math.max(b0, Math.ceil((f1 / nyquist) * binCount)));

          let peak = 0;
          for (let b = b0; b <= b1; b++) {
            if (spectrum[b] > peak) peak = spectrum[b];
          }
          const norm = peak / 255;
          if (f1 <= 130) {
            subSum += norm;
            subCount++;
          }

          const barH = Math.max(2, norm * plotH * 0.88);
          const x = t0 * width;
          const y = padTop + plotH - barH;
          const isSubZone = f0 < 120;
          ctx.fillStyle = settingsRef.current.bypassed
            ? 'rgba(142, 149, 162, 0.25)'
            : isSubZone
              ? `rgba(255, 90, 31, ${0.22 + norm * 0.55})`
              : `rgba(244, 245, 247, ${0.12 + norm * 0.28})`;
          ctx.fillRect(x, y, barW, barH);
        }
      }

      // Live DSP EQ Response Curve
      const curveDb = bassEngine.getComputedCurve(curveFreqs, settingsRef.current);
      ctx.beginPath();
      for (let i = 0; i < numCurvePoints; i++) {
        const x = (i / (numCurvePoints - 1)) * width;
        const clampedDb = Math.max(-18, Math.min(22, curveDb[i]));
        const y = zeroY - (clampedDb / 36) * plotH;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = settingsRef.current.bypassed ? '#6B7280' : '#FF5A1F';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Subtle fill under boost curve above 0 dB
      if (!settingsRef.current.bypassed) {
        ctx.lineTo(width, zeroY);
        ctx.lineTo(0, zeroY);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, padTop, 0, zeroY);
        grad.addColorStop(0, 'rgba(255, 90, 31, 0.24)');
        grad.addColorStop(1, 'rgba(255, 90, 31, 0.0)');
        ctx.fillStyle = grad;
        ctx.fill();
      }

      // Update live telemetry numbers without causing React re-renders
      if (subReadoutRef.current) {
        const subPct = isPlaying && subCount > 0 ? Math.round((subSum / subCount) * 100) : 0;
        subReadoutRef.current.textContent = `${subPct}%`;
      }
      if (grReadoutRef.current) {
        const gr = isPlaying ? Math.abs(bassEngine.getCompressorReductionDb()) : 0;
        grReadoutRef.current.textContent = gr > 0.1 ? `-${gr.toFixed(1)} dB` : '0.0 dB';
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  return (
    <div className="rounded-3xl border border-white/8 bg-[#14161B] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-xs text-[#8E95A2]">
          <span className="font-medium text-[#F4F5F7]">Response &amp; Sub Spectrum</span>
          <span aria-hidden="true">·</span>
          <span>20 Hz – 16 kHz</span>
        </div>
        <div className="flex items-center gap-3 font-mono text-xs tabular-nums text-[#8E95A2]">
          <span>
            Sub Energy{' '}
            <span ref={subReadoutRef} className="text-[#F4F5F7] font-semibold">
              0%
            </span>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Limiter GR{' '}
            <span ref={grReadoutRef} className="text-[#FF5A1F] font-semibold">
              0.0 dB
            </span>
          </span>
        </div>
      </div>

      <div className="relative h-44 sm:h-52 w-full overflow-hidden rounded-2xl border border-white/6 bg-[#0B0C0F]">
        <canvas
          ref={canvasRef}
          className="h-full w-full block"
          aria-label="Real-time frequency spectrum and bass boost EQ response curve"
        />
        {settings.bypassed && (
          <div className="pointer-events-none absolute top-2.5 right-3 text-[11px] font-mono font-medium text-[#8E95A2]">
            DSP Bypassed (Flat)
          </div>
        )}
      </div>
    </div>
  );
};

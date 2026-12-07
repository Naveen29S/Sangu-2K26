import { useEffect, useState } from 'react';
import { Sparkles, Check } from 'lucide-react';
import { PARTY_STICKERS } from '../data/stickerRegistry';
import { Sticker } from './StickerDecor';

const BOOT_STEPS = [
  { threshold: 12, label: 'Aligning 2,200 spiral galaxy stars' },
  { threshold: 38, label: 'Locking secret birthday puzzles' },
  { threshold: 66, label: 'Shuffling our favorite soundtrack' },
  { threshold: 90, label: 'Scheduling bright Wish Stars' },
];

function getBootHeadline(progress, recipientName) {
  const name = recipientName || 'Sangu';
  if (progress < 28) return `Aligning ${name}'s birthday constellation…`;
  if (progress < 62) return 'Weaving inside jokes & 2:14 AM laughs…';
  if (progress < 88) return 'Polishing 102 scrapbook stickers & stardust…';
  return 'Galaxy ready… Make a wish ✨';
}

function easeInOutCubic(x) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export default function CosmicBootOverlay({ recipientName, onComplete }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId;
    let doneTimer;
    const start = performance.now();
    const durationMs = 2800;

    const tick = (now) => {
      const linear = Math.min(1, (now - start) / durationMs);
      const eased = easeInOutCubic(linear);
      const pct = Math.min(100, Math.round(eased * 100));
      setProgress(pct);

      if (linear < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        doneTimer = setTimeout(() => onComplete?.(), 280);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (doneTimer) clearTimeout(doneTimer);
    };
  }, [onComplete]);

  const headline = getBootHeadline(progress, recipientName);

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="cosmic-boot-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 px-6 backdrop-blur-xl"
    >
      <div className="animate-modal-in relative w-full max-w-md overflow-hidden rounded-3xl border border-amber-200/25 bg-slate-900/85 p-7 text-center shadow-[0_25px_100px_rgba(0,0,0,0.85)] backdrop-blur-2xl sm:p-9">
        <div className="pointer-events-none absolute -left-10 -top-10 h-32 w-32 rounded-full bg-amber-400/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-10 -right-10 h-32 w-32 rounded-full bg-rose-400/15 blur-2xl" />

        {/* Orbiting Astrolabe Emblem */}
        <div className="relative mx-auto mb-4 flex h-24 w-24 items-center justify-center">
          <span
            aria-hidden="true"
            className="animate-astrolabe absolute inset-0 rounded-full border border-dashed border-amber-300/45"
          />
          <span
            aria-hidden="true"
            style={{ animationDirection: 'reverse', animationDuration: '9s' }}
            className="animate-astrolabe absolute inset-2 rounded-full border border-rose-300/35"
          />
          <Sticker
            src={PARTY_STICKERS.discoBall}
            className="sticker-drift relative w-14"
          />
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-400/10 px-3 py-1 text-[11px] font-medium tracking-widest text-amber-200 uppercase">
          <Sparkles className="h-3 w-3" />
          Preparing Birthday Surprise
        </span>

        <h2
          key={headline}
          className="animate-modal-in font-display mt-3 min-h-[3.6rem] bg-gradient-to-r from-white via-amber-100 to-rose-200 bg-clip-text text-2xl font-semibold text-transparent sm:text-3xl"
        >
          {headline}
        </h2>

        {/* Progressive Checklist */}
        <div className="mt-4 space-y-1.5 rounded-2xl border border-white/10 bg-slate-950/60 p-3 text-left">
          {BOOT_STEPS.map((step) => {
            const done = progress >= step.threshold;
            return (
              <div
                key={step.label}
                className={`flex items-center gap-2 text-xs transition-all duration-300 ${
                  done ? 'text-amber-100 opacity-100' : 'text-slate-500 opacity-55'
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    done
                      ? 'border-emerald-300 bg-emerald-400/20 text-emerald-300'
                      : 'border-white/15 bg-white/5 text-transparent'
                  }`}
                >
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
                <span>{step.label}</span>
              </div>
            );
          })}
        </div>

        <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full border border-white/15 bg-slate-950/90 p-0.5">
          <div
            style={{ width: `${progress}%` }}
            className="h-full rounded-full bg-gradient-to-r from-amber-300 via-rose-400 to-amber-200 shadow-[0_0_18px_rgba(251,191,36,0.7)]"
          />
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
          <span className="font-semibold tabular-nums text-amber-200">{progress}%</span>
          <button
            type="button"
            data-testid="skip-boot-btn"
            onClick={onComplete}
            className="glass-btn cursor-pointer rounded-full px-3 py-1 text-[11px] font-medium text-slate-200 hover:text-white"
          >
            Skip
          </button>
        </div>
      </div>
    </div>
  );
}

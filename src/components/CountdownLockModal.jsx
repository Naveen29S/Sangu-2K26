import { useEffect, useState } from 'react';
import { Clock, Lock, Sparkles, Unlock, Wand2, X } from 'lucide-react';
import { PARTY_STICKERS } from '../data/stickerRegistry';
import { Sticker } from './StickerDecor';

export function useCountdownRemaining(countdownConfig) {
  const [now, setNow] = useState(() => Date.now());

  const enabled = Boolean(countdownConfig?.enabled);
  const targetMs = countdownConfig?.targetIso
    ? new Date(countdownConfig.targetIso).getTime()
    : 0;

  useEffect(() => {
    if (!enabled || !Number.isFinite(targetMs)) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [enabled, targetMs]);

  if (!enabled || !Number.isFinite(targetMs)) {
    return { active: false, remainingMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const remainingMs = Math.max(0, targetMs - now);
  if (remainingMs <= 0) {
    return { active: false, remainingMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const totalSec = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  return { active: true, remainingMs, days, hours, minutes, seconds };
}

export function formatCountdownCompact(t) {
  const pad = (n) => String(n).padStart(2, '0');
  if (t.days > 0) return `${t.days}d ${pad(t.hours)}:${pad(t.minutes)}:${pad(t.seconds)}`;
  return `${pad(t.hours)}:${pad(t.minutes)}:${pad(t.seconds)}`;
}

export default function CountdownLockModal({
  countdownConfig,
  countdown,
  onBypass,
  onOpenCreator,
  onClose,
}) {
  const pad = (n) => String(n).padStart(2, '0');
  const units = [
    ...(countdown.days > 0 ? [{ label: 'Days', value: pad(countdown.days) }] : []),
    { label: 'Hours', value: pad(countdown.hours) },
    { label: 'Mins', value: pad(countdown.minutes) },
    { label: 'Secs', value: pad(countdown.seconds) },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="countdown-title"
      data-testid="countdown-lock-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-6 py-10 backdrop-blur-lg"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in relative w-full max-w-md rounded-3xl border border-amber-200/30 bg-slate-900/90 p-7 text-center shadow-[0_25px_100px_rgba(0,0,0,0.85)] backdrop-blur-2xl sm:p-8"
      >
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close countdown modal"
            className="glass-btn-smoked absolute right-4 top-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-200 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <Sticker
          src={PARTY_STICKERS.heartBalloon2}
          className="sticker-drift mx-auto mb-2 w-14"
        />

        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/10 px-3 py-1 text-[11px] font-medium tracking-widest text-amber-200 uppercase">
          <Clock className="h-3.5 w-3.5" />
          Birthday Time-Lock
        </span>

        <h2
          id="countdown-title"
          className="font-display mt-3 bg-gradient-to-r from-white via-amber-100 to-rose-200 bg-clip-text text-2xl font-semibold text-transparent sm:text-3xl"
        >
          {countdownConfig?.title || 'Sealed Until Birthday Midnight'}
        </h2>

        <p className="mt-2 text-xs leading-relaxed text-slate-300/85 sm:text-sm">
          {countdownConfig?.message}
        </p>

        {/* Ticking Countdown Tiles */}
        <div className="mt-5 flex items-center justify-center gap-2.5 sm:gap-3">
          {units.map((u) => (
            <div
              key={u.label}
              className="flex min-w-[64px] flex-col items-center rounded-2xl border border-amber-200/25 bg-slate-950/75 px-3 py-2.5 shadow-inner"
            >
              <span className="font-display text-2xl font-bold tracking-wider text-amber-200 sm:text-3xl">
                {u.value}
              </span>
              <span className="text-[10px] font-medium tracking-widest text-slate-400 uppercase">
                {u.label}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 border-t border-white/10 pt-4">
          <button
            type="button"
            data-testid="bypass-countdown-btn"
            onClick={onBypass}
            className="glass-btn-gold inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-amber-50"
          >
            <Unlock className="h-3.5 w-3.5 text-amber-200" />
            <span>Creator Preview: Unlock Now</span>
          </button>

          {onOpenCreator && (
            <button
              type="button"
              onClick={onOpenCreator}
              className="glass-btn inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-slate-200"
            >
              <Wand2 className="h-3.5 w-3.5 text-amber-300" />
              <span>Edit Time</span>
            </button>
          )}
        </div>

        <p className="mt-2.5 flex items-center justify-center gap-1 text-[11px] text-slate-500">
          <Lock className="h-3 w-3" />
          <span>Automatically unlocks at target date &amp; time</span>
          <Sparkles className="h-3 w-3 text-amber-300/60" />
        </p>
      </div>
    </div>
  );
}

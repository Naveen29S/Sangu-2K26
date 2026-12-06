import { useState } from 'react';
import { Lock, Sparkles, HelpCircle, ArrowRight, Wand2 } from 'lucide-react';
import {
  ACCENT_CRAFT_STARS,
  CAT_STICKERS,
  FLOWER_STICKERS,
  HERO_STICKERS,
  PARTY_STICKERS,
  PATCH_STARS,
} from '../data/stickerRegistry';
import { BirthdayLetterBanner, Sticker } from './StickerDecor';

export default function SecretGateModal({ gateConfig, onUnlock, onOpenCreator }) {
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const normalized = answer.trim().toLowerCase();
    const valid = gateConfig.acceptedAnswers.some(
      (item) => item.trim().toLowerCase() === normalized
    );

    if (valid) {
      setError(false);
      onUnlock();
    } else {
      setError(true);
      setTimeout(() => setError(false), 500);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gate-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overflow-x-hidden bg-slate-950/65 px-6 py-12 backdrop-blur-md"
    >
      <div className="animate-modal-in relative my-auto w-full max-w-md">
        {/* Outer Peeking Scrapbook Stickers (never block inputs or buttons) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
          {/* Top-Left Cluster */}
          <Sticker
            src={PARTY_STICKERS.discoBall}
            className="sticker-drift absolute -left-6 -top-7 w-14 sm:-left-8 sm:w-16"
          />
          <Sticker
            src={PARTY_STICKERS.pinkBalloonsCluster}
            className="sticker-drift-alt absolute -top-9 left-5 w-14 sm:w-16"
          />
          <Sticker
            src={FLOWER_STICKERS.plumLily}
            className="absolute -left-7 top-6 w-11 -rotate-12 sm:w-12"
          />
          <Sticker
            src={ACCENT_CRAFT_STARS.pinkSatin}
            className="absolute left-16 -top-4 w-7 rotate-12"
          />
          <Sticker
            src={ACCENT_CRAFT_STARS.paleGoldPuffy}
            className="absolute left-25 -top-5 w-6 -rotate-12"
          />

          {/* Top-Right Cluster */}
          <Sticker
            src={PARTY_STICKERS.heartBalloon2}
            className="sticker-drift absolute -right-6 -top-8 w-16 rotate-12 sm:-right-8 sm:w-18"
          />
          <Sticker
            src={PARTY_STICKERS.silverStar1}
            className="sticker-drift-alt absolute right-7 -top-6 w-11 -rotate-6"
          />
          <Sticker
            src={CAT_STICKERS.catPeek}
            className="absolute -right-4 top-7 w-13 rotate-12 sm:-right-6 sm:w-15"
          />
          <Sticker
            src={FLOWER_STICKERS.magentaLily}
            className="absolute -right-7 top-18 w-11 rotate-12"
          />
          <Sticker
            src={ACCENT_CRAFT_STARS.denimLayered}
            className="absolute right-20 -top-4 w-6 rotate-12"
          />

          {/* Bottom-Left Cluster */}
          <Sticker
            src={HERO_STICKERS.paintedTulips}
            className="absolute -bottom-9 -left-7 w-18 -rotate-12 sm:-bottom-7 sm:-left-9 sm:w-24"
          />
          <Sticker
            src={HERO_STICKERS.kissingCouple}
            className="absolute -bottom-7 left-10 w-13 -rotate-6 sm:-bottom-5 sm:w-16"
          />
          <Sticker
            src={FLOWER_STICKERS.spottedLily}
            className="absolute -left-7 bottom-8 w-10 -rotate-12 sm:bottom-12 sm:w-11"
          />
          <Sticker
            src={ACCENT_CRAFT_STARS.denimLinen}
            className="absolute bottom-22 -left-5 w-7 rotate-12"
          />
          <Sticker
            src={ACCENT_CRAFT_STARS.bronzeGlitter}
            className="absolute -bottom-4 left-26 w-6 rotate-12"
          />

          {/* Bottom-Right Cluster */}
          <Sticker
            src={HERO_STICKERS.wildflowers}
            className="absolute -bottom-7 -right-7 w-20 rotate-12 sm:-right-9 sm:w-24"
          />
          <Sticker
            src={CAT_STICKERS.catPinkFlower}
            className="absolute -bottom-5 right-10 w-13 rotate-6 sm:w-15"
          />
          <Sticker
            src={PARTY_STICKERS.pinkSatinBow}
            className="absolute -right-6 bottom-14 w-12 rotate-12"
          />
          <Sticker
            src={PARTY_STICKERS.hibiscusSmall}
            className="absolute -bottom-4 right-22 w-9 -rotate-12"
          />
          <Sticker
            src={PATCH_STARS.burgundy}
            className="absolute bottom-24 -right-4 w-6 rotate-12"
          />
        </div>

        {/* Main Glass Gate Card */}
        <div
          className={`relative z-10 overflow-hidden rounded-3xl border border-amber-200/25 bg-slate-900/80 p-6 shadow-[0_25px_90px_rgba(0,0,0,0.78)] backdrop-blur-2xl sm:p-8 ${
            error ? 'animate-shake border-rose-400/50' : ''
          }`}
        >
          <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-amber-400/15 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-12 -left-12 h-36 w-36 rounded-full bg-rose-400/15 blur-2xl" />

          <div className="relative z-10 flex flex-col items-center text-center">
            {/* Assembled Upright Collage Letters: HAPPY BIRTHDAY */}
            <BirthdayLetterBanner size="sm" className="mb-3" />

            <div className="mb-2.5 flex items-center gap-2.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-300/30 bg-gradient-to-br from-amber-300/20 to-rose-400/20 text-amber-200 shadow-[0_0_25px_rgba(251,191,36,0.25)]">
                <Lock className="h-5 w-5" />
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium tracking-widest text-amber-200/90 uppercase">
                <Sparkles className="h-3 w-3" />
                {gateConfig.badge}
              </span>
            </div>

            <h2
              id="gate-title"
              className="font-display mt-1 bg-gradient-to-r from-white via-amber-100 to-rose-200 bg-clip-text text-2xl font-semibold text-transparent sm:text-3xl"
            >
              {gateConfig.title}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300/85 sm:text-sm">
              {gateConfig.subtitle}
            </p>

            <form onSubmit={handleSubmit} className="mt-5 w-full space-y-3">
              <label
                htmlFor="gate-passcode"
                className="block text-left text-xs font-medium tracking-wide text-amber-100/90"
              >
                {gateConfig.question}
              </label>

              <input
                id="gate-passcode"
                type="text"
                autoFocus
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder={gateConfig.placeholder}
                className="w-full rounded-xl border border-white/15 bg-slate-950/75 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20"
              />

              {error && (
                <p className="text-left text-xs text-rose-300">
                  Not quite that star—try again or peek at the hint below.
                </p>
              )}

              <button
                type="submit"
                className="glass-btn-gold group flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-amber-50"
              >
                <span>Unlock Our Sky</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowHint((prev) => !prev)}
                className="glass-btn inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs text-slate-200 hover:text-amber-100"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>{showHint ? 'Hide hint' : 'Need a hint?'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenCreator}
                className="glass-btn inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs text-amber-200 hover:text-amber-100"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>Creator Studio</span>
              </button>
            </div>

            {showHint && (
              <p className="mt-2.5 rounded-xl border border-amber-200/15 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-100/90">
                {gateConfig.hint}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

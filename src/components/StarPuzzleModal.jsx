import { useEffect, useRef, useState } from 'react';
import { X, Sparkles, HelpCircle, KeyRound, ArrowRight } from 'lucide-react';
import {
  ACCENT_CRAFT_STARS,
  CAT_STICKERS,
  FLOWER_STICKERS,
  PARTY_STICKERS,
} from '../data/stickerRegistry';
import { Sticker } from './StickerDecor';

export default function StarPuzzleModal({ star, onSolved, onClose }) {
  const [guess, setGuess] = useState('');
  const [error, setError] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    setGuess('');
    setError(false);
    setShowHint(false);
  }, [star?.id]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!star) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const normalized = guess.trim().toLowerCase();
    const answers = (star.puzzleAnswers || []).map((a) => a.trim().toLowerCase()).filter(Boolean);
    const isMatch =
      answers.length === 0 ||
      answers.some((ans) => normalized === ans || normalized.includes(ans));

    if (isMatch && normalized.length > 0) {
      setError(false);
      onSolved(star);
    } else {
      setError(true);
      setTimeout(() => setError(false), 500);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="puzzle-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overflow-x-hidden bg-slate-950/75 px-6 py-12 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in relative my-auto w-full max-w-md"
      >
        {/* Outer Peeking Scrapbook Stickers (clear of close X, inputs & buttons) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
          <Sticker
            src={CAT_STICKERS.catPeek}
            className="absolute -left-7 -top-9 w-16 -rotate-6 sm:-left-8 sm:w-18"
          />
          <Sticker
            src={ACCENT_CRAFT_STARS.greenMosaic}
            className="absolute -top-6 left-14 w-7 rotate-12"
          />
          <Sticker
            src={FLOWER_STICKERS.dustyHibiscus}
            className="absolute -left-8 top-14 w-12 -rotate-12"
          />
          <Sticker
            src={ACCENT_CRAFT_STARS.clearGlass}
            className="absolute -top-6 right-16 w-8 rotate-12"
          />
          <Sticker
            src={ACCENT_CRAFT_STARS.silverPewter}
            className="absolute -top-6 left-28 w-7 -rotate-12"
          />
          <Sticker
            src={FLOWER_STICKERS.coralHibiscus}
            className="absolute -right-8 top-18 w-12 rotate-12"
          />
          <Sticker
            src={FLOWER_STICKERS.paleLily}
            className="absolute -bottom-8 -left-7 w-15 -rotate-12"
          />
          <Sticker
            src={CAT_STICKERS.heartSolo}
            className="absolute -bottom-5 left-12 w-8 -rotate-12"
          />
          <Sticker
            src={ACCENT_CRAFT_STARS.denimLight}
            className="absolute bottom-12 -left-6 w-7 rotate-12"
          />
          <Sticker
            src={CAT_STICKERS.catDaisy}
            className="absolute -bottom-7 -right-6 w-16 rotate-6 sm:-right-8 sm:w-18"
          />
          <Sticker
            src={PARTY_STICKERS.pinkSatinBow}
            className="absolute -right-8 bottom-14 w-13 rotate-12"
          />
          <Sticker
            src={ACCENT_CRAFT_STARS.yellowBraided}
            className="absolute -bottom-5 right-14 w-7 -rotate-6"
          />
          <Sticker
            src={ACCENT_CRAFT_STARS.navyDark}
            className="absolute bottom-32 -right-5 w-6 rotate-12"
          />
        </div>

        <div
          className={`relative z-10 overflow-hidden rounded-3xl border border-amber-200/25 bg-slate-900/88 p-7 shadow-[0_25px_90px_rgba(0,0,0,0.85)] backdrop-blur-2xl sm:p-8 ${
            error ? 'animate-shake border-rose-400/60' : ''
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close star puzzle"
            className="glass-btn-smoked absolute right-4 top-4 z-20 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-200 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-300/35 bg-gradient-to-br from-amber-300/20 to-rose-400/20 text-amber-200 shadow-[0_0_25px_rgba(251,191,36,0.2)]">
              <KeyRound className="h-5 w-5" />
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium tracking-widest text-amber-200/90 uppercase">
              <Sparkles className="h-3 w-3" />
              {star.type === 'letter' ? 'Starlight Envelope Puzzle' : 'Memory Star Puzzle'}
            </span>

            <h3
              id="puzzle-title"
              className="font-display mt-3 text-2xl font-semibold text-white sm:text-3xl"
            >
              {star.starLabel}
            </h3>

            <p className="mt-2 rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3 text-sm leading-relaxed text-amber-50/95">
              {star.puzzleQuestion}
            </p>

            <form onSubmit={handleSubmit} className="mt-5 w-full space-y-3">
              <input
                type="text"
                autoFocus
                data-testid="star-puzzle-input"
                value={guess}
                onChange={(e) => setGuess(e.target.value)}
                placeholder="Type your answer to reveal this star..."
                className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20"
              />

              {error && (
                <p className="text-left text-xs text-rose-300">
                  Not quite that answer—try again or check the clue below.
                </p>
              )}

              <button
                type="submit"
                data-testid="star-puzzle-submit"
                className="glass-btn-gold group flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-amber-50"
              >
                <span>Unlock Star &amp; Read</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </form>

            {star.puzzleHint && (
              <button
                type="button"
                onClick={() => setShowHint((prev) => !prev)}
                className="glass-btn mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs text-slate-200 hover:text-amber-100"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>{showHint ? 'Hide clue' : 'Need a clue?'}</span>
              </button>
            )}

            {showHint && star.puzzleHint && (
              <p className="mt-2.5 rounded-xl border border-amber-200/15 bg-amber-500/10 px-3.5 py-2 text-xs leading-relaxed text-amber-100/90">
                {star.puzzleHint}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

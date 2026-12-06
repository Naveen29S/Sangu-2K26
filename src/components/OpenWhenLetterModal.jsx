import { useEffect, useRef, useState } from 'react';
import { X, MailOpen, Sparkles, Heart } from 'lucide-react';
import {
  ACCENT_CRAFT_STARS,
  CAT_STICKERS,
  FLOWER_STICKERS,
  HERO_STICKERS,
  PARTY_STICKERS,
  PATCH_STARS,
} from '../data/stickerRegistry';
import { Sticker } from './StickerDecor';

export default function OpenWhenLetterModal({ star, senderName, onClose }) {
  const [isOpened, setIsOpened] = useState(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    setIsOpened(false);
  }, [star?.id]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!star) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="letter-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overflow-x-hidden bg-slate-950/75 px-6 py-14 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in relative my-auto w-full max-w-md"
      >
        {/* Outer Peeking Scrapbook Collage (z-20 on dark sealed envelope edge; z-0 behind opaque cream letter) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${!isOpened ? 'z-20' : 'z-0'}`}
        >
          {!isOpened ? (
            <>
              <Sticker
                src={CAT_STICKERS.catHeart}
                className="absolute -left-7 -top-8 w-16 -rotate-6 sm:-left-9 sm:w-18"
              />
              <Sticker
                src={PARTY_STICKERS.pinkSatinBow}
                className="absolute -right-8 top-6 w-14 rotate-12 sm:-right-9 sm:w-16"
              />
              <Sticker
                src={ACCENT_CRAFT_STARS.pinkConfetti}
                className="absolute -top-6 left-14 w-7 rotate-12"
              />
              <Sticker
                src={ACCENT_CRAFT_STARS.grayDots}
                className="absolute -top-6 right-14 w-7 -rotate-12"
              />
              <Sticker
                src={FLOWER_STICKERS.yellowPinkOrchid}
                className="absolute -left-8 top-18 w-13 -rotate-12"
              />
              <Sticker
                src={FLOWER_STICKERS.cherryBlossom}
                className="absolute -right-8 top-24 w-13 rotate-12"
              />
              <Sticker
                src={HERO_STICKERS.paintedTulips}
                className="absolute -bottom-8 -left-8 w-20 -rotate-12 sm:-left-10 sm:w-22"
              />
              <Sticker
                src={CAT_STICKERS.heartSolo}
                className="absolute -bottom-5 left-14 w-9 -rotate-12"
              />
              <Sticker
                src={CAT_STICKERS.catStack}
                className="absolute -bottom-7 -right-7 w-16 rotate-6 sm:-right-8 sm:w-18"
              />
            </>
          ) : (
            <>
              <Sticker
                src={HERO_STICKERS.iLoveYou}
                className="absolute -left-8 -top-9 w-15 -rotate-12 sm:-left-10 sm:w-16"
              />
              <Sticker
                src={PARTY_STICKERS.pinkSatinBow}
                className="absolute -right-8 top-6 w-14 rotate-12 sm:-right-9 sm:w-16"
              />
              <Sticker
                src={FLOWER_STICKERS.sakuraBlossom}
                className="absolute -left-8 top-22 w-12 -rotate-12"
              />
              <Sticker
                src={FLOWER_STICKERS.softOrchid}
                className="absolute -right-8 top-26 w-12 rotate-12"
              />
              <Sticker
                src={HERO_STICKERS.kissingCouple}
                className="absolute -bottom-7 -left-7 w-16 -rotate-6 sm:-left-9 sm:w-18"
              />
              <Sticker
                src={CAT_STICKERS.catDaisy}
                className="absolute -bottom-7 -right-7 w-16 rotate-6 sm:-right-9 sm:w-18"
              />
              <Sticker
                src={PATCH_STARS.oliveStitch}
                className="absolute -top-6 left-12 w-7 rotate-12"
              />
              <Sticker
                src={ACCENT_CRAFT_STARS.pinkButton}
                className="absolute -bottom-5 left-16 w-7 -rotate-12"
              />
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close letter modal"
          className="glass-btn-smoked absolute -right-1 -top-12 z-30 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate-100"
        >
          <X className="h-4 w-4" />
        </button>

        {!isOpened ? (
          /* SEALED ENVELOPE STATE */
          <div className="relative z-10 overflow-hidden rounded-3xl border border-rose-200/25 bg-gradient-to-br from-slate-900/90 via-rose-950/50 to-slate-900/95 p-8 text-center shadow-[0_25px_80px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-rose-400/15 blur-2xl" />

            {/* Decorative Envelope Flap */}
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-rose-200/25 bg-rose-400/10 text-rose-200">
              <Sparkles className="h-5 w-5" />
            </div>

            <span className="text-[11px] font-medium tracking-[0.2em] text-rose-200/80 uppercase">
              Starlight Envelope
            </span>

            <h3
              id="letter-title"
              className="font-display mt-3 text-3xl font-semibold text-white"
            >
              {star.prompt}
            </h3>

            <p className="mt-2 text-xs text-slate-300/80">
              Sealed with starlight—tap the wax seal to unfold your letter.
            </p>

            {/* Interactive Wax Seal Button */}
            <div className="mt-7 flex justify-center">
              <button
                type="button"
                data-testid="break-seal-btn"
                onClick={() => setIsOpened(true)}
                className="group relative flex h-24 w-24 cursor-pointer items-center justify-center rounded-full border-2 border-amber-200/50 bg-gradient-to-br from-rose-500 via-rose-600 to-rose-800 text-amber-100 shadow-[0_0_35px_rgba(244,63,94,0.5)] transition-all duration-300 hover:scale-110 hover:shadow-[0_0_50px_rgba(244,63,94,0.75)] active:scale-95"
              >
                <span className="animate-pulse-ring absolute inset-0 rounded-full border border-rose-300/60" />
                <div className="flex flex-col items-center">
                  <span className="font-display text-2xl font-bold tracking-wide">
                    {star.sealText || '♥'}
                  </span>
                  <span className="text-[9px] tracking-widest text-rose-100/80 uppercase">
                    Open
                  </span>
                </div>
              </button>
            </div>
          </div>
        ) : (
          /* UNFOLDED LETTER STATE */
          <div className="animate-modal-in relative z-10 max-h-[82vh] overflow-hidden rounded-3xl border border-amber-100/30 bg-[#fbf7f0] p-7 text-slate-800 shadow-[0_25px_90px_rgba(0,0,0,0.85)] sm:p-8">
            <div className="custom-scroll max-h-[65vh] overflow-y-auto overflow-x-hidden pr-1">
              <div className="flex items-center justify-between border-b border-rose-900/10 pb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-rose-700/80 uppercase">
                  <MailOpen className="h-3.5 w-3.5" />
                  {star.prompt}
                </span>
                <Heart className="h-4 w-4 fill-rose-400 text-rose-400" />
              </div>

              <h3
                id="letter-title"
                className="font-hand mt-5 text-3xl font-bold text-slate-900"
              >
                {star.salutation}
              </h3>

              <div className="mt-4 space-y-3.5 text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                {star.letterBody.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              <div className="mt-6 flex items-end justify-between gap-3 border-t border-rose-900/10 pt-4">
                <div>
                  <p className="font-hand text-2xl font-bold text-rose-800">
                    {star.signOff},
                  </p>
                  <p className="mt-0.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                    {senderName}
                  </p>
                </div>
                <Sticker
                  src={HERO_STICKERS.iLoveYou}
                  className="h-14 w-auto rotate-6"
                  shadow="drop-shadow-[0_2px_6px_rgba(0,0,0,0.18)]"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="glass-btn-smoked cursor-pointer rounded-full px-5 py-2 text-xs font-semibold text-amber-100"
              >
                Keep Exploring Stars
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { X, RotateCw, MapPin, Calendar, Music } from 'lucide-react';
import {
  ACCENT_CRAFT_STARS,
  CAT_STICKERS,
  FLOWER_STICKERS,
  HERO_STICKERS,
  PARTY_STICKERS,
  PATCH_STARS,
} from '../data/stickerRegistry';
import PolaroidArtwork from './PolaroidArtwork';
import { Sticker } from './StickerDecor';

export default function PolaroidMemoryModal({ star, onClose }) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    setIsFlipped(false);
    setImgFailed(false);
  }, [star?.id, star?.imageUrl]);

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
      aria-labelledby="polaroid-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overflow-x-hidden bg-slate-950/75 px-6 py-14 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in relative my-auto w-full max-w-sm"
      >
        {/* Outer Floating Collage Stickers Framing the Polaroid (z-0 behind frame so buttons/text stay 100% unobstructed) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
          <Sticker
            src={PARTY_STICKERS.heartBalloon3}
            className="sticker-drift absolute -left-8 -top-9 w-15 -rotate-12 sm:-left-10 sm:w-18"
          />
          <Sticker
            src={FLOWER_STICKERS.stargazerLily}
            className="absolute -left-9 top-14 w-14 -rotate-12"
          />
          <Sticker
            src={ACCENT_CRAFT_STARS.silverSequin}
            className="absolute -top-6 left-12 w-8 rotate-12"
          />
          <Sticker
            src={PARTY_STICKERS.hibiscusLarge}
            className="absolute -right-8 top-12 w-15 rotate-12 sm:-right-10"
          />
          <Sticker
            src={ACCENT_CRAFT_STARS.spottedCeramic}
            className="absolute -top-6 right-14 w-7 -rotate-12"
          />
          <Sticker
            src={ACCENT_CRAFT_STARS.emeraldHolo}
            className="absolute -right-7 top-36 w-7 rotate-12"
          />
          <Sticker
            src={FLOWER_STICKERS.sakuraBlossom}
            className="absolute -bottom-8 -left-8 w-15 -rotate-12"
          />
          <Sticker
            src={CAT_STICKERS.pixelHug}
            className="absolute -bottom-8 left-10 w-16 -rotate-6"
          />
          <Sticker
            src={PATCH_STARS.chrome3d}
            className="absolute bottom-14 -left-7 w-8 rotate-12"
          />
          <Sticker
            src={HERO_STICKERS.paintedTulips}
            className="absolute -bottom-11 -right-8 w-20 rotate-12 sm:-bottom-10 sm:-right-11 sm:w-24"
          />
          <Sticker
            src={ACCENT_CRAFT_STARS.blushGlitter}
            className="absolute bottom-20 -right-7 w-7 -rotate-12"
          />
        </div>

        {/* Close Button (completely clear of all stickers) */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close memory modal"
          className="glass-btn-smoked absolute -right-1 -top-12 z-30 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate-100"
        >
          <X className="h-4 w-4" />
        </button>

        {/* 3D Flip Container */}
        <div className="perspective-1200 relative z-10 w-full">
          <div
            onClick={() => setIsFlipped((prev) => !prev)}
            className={`preserve-3d relative h-[465px] w-full cursor-pointer transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isFlipped ? 'rotate-y-180' : ''
            }`}
          >
            {/* FRONT FACE: POLAROID PHOTO */}
            <div className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-2xl border border-amber-100/20 bg-[#f8f5ef] p-4 pb-5 text-slate-900 shadow-[0_25px_70px_rgba(0,0,0,0.75)]">
              {/* On-Polaroid Scrapbook Corner Stickers */}
              <Sticker
                src={PARTY_STICKERS.pinkSatinBow}
                className="absolute -left-2 -top-3 z-20 w-12 -rotate-12"
                shadow="drop-shadow-[0_3px_6px_rgba(0,0,0,0.28)]"
              />
              <Sticker
                src={CAT_STICKERS.catHug}
                className="absolute bottom-16 right-3 z-20 w-14 -rotate-6"
                shadow="drop-shadow-[0_3px_6px_rgba(0,0,0,0.25)]"
              />

              <div>
                <div className="relative h-64 w-full overflow-hidden rounded-lg bg-slate-900 shadow-inner">
                  {star.imageUrl && !imgFailed ? (
                    <img
                      src={star.imageUrl}
                      alt={star.caption}
                      onError={() => setImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <PolaroidArtwork
                      variant={star.artworkVariant}
                    />
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between text-[11px] font-medium tracking-wide text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-rose-500" />
                    {star.date}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-amber-600" />
                    {star.location}
                  </span>
                </div>

                <h3
                  id="polaroid-title"
                  className="font-hand mt-2 pr-14 text-2xl font-bold leading-snug text-slate-800"
                >
                  {star.caption}
                </h3>
              </div>

              <div className="flex items-center justify-between border-t border-slate-200/80 pt-3">
                <span className="text-xs font-medium text-slate-400">
                  {star.starLabel}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1.5 text-xs font-semibold text-amber-200">
                  <RotateCw className="h-3.5 w-3.5" />
                  Flip to read story
                </span>
              </div>
            </div>

            {/* BACK FACE: MEMORY STORY */}
            <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-2xl border border-amber-200/30 bg-gradient-to-br from-slate-900/95 via-indigo-950/95 to-slate-900/95 p-6 text-slate-100 shadow-[0_25px_70px_rgba(0,0,0,0.85)] backdrop-blur-xl">
              {/* On-Back Scrapbook Accents */}
              <Sticker
                src={HERO_STICKERS.iLoveYou}
                className="absolute right-3 top-14 z-10 w-10 rotate-6 opacity-95"
              />
              <Sticker
                src={HERO_STICKERS.kissingCouple}
                className="absolute bottom-16 right-3 z-10 w-14 -rotate-6"
              />

              <div className="custom-scroll relative z-10 overflow-y-auto pr-12">
                <span className="inline-block rounded-full border border-amber-300/25 bg-amber-400/10 px-3 py-1 text-[11px] font-medium tracking-wider text-amber-200 uppercase">
                  {star.date} • {star.location}
                </span>

                <h3 className="font-display mt-4 text-3xl font-semibold text-white">
                  {star.backTitle}
                </h3>

                <div className="my-3 h-px w-14 bg-gradient-to-r from-amber-300/70 to-transparent" />

                <p className="text-sm leading-relaxed text-slate-200/90 sm:text-[15px]">
                  {star.story}
                </p>

                {star.songNote && (
                  <div className="mt-5 flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-amber-100/90">
                    <Music className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                    <span>{star.songNote}</span>
                  </div>
                )}
              </div>

              <div className="relative z-10 mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-200/90">
                  <RotateCw className="h-3.5 w-3.5" />
                  Tap card to flip back
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onClose();
                  }}
                  className="glass-btn-gold cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold text-amber-50"
                >
                  Keep Exploring
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

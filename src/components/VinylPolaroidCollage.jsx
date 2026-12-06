import { useEffect, useState } from 'react';
import { HERO_STICKERS } from '../data/stickerRegistry';
import PolaroidArtwork from './PolaroidArtwork';

// Exact geometry measured from src/assets/stickers/vinyl-record-frames.png (576 x 1035)
const VINYL_WINDOWS = [
  { cxPct: 48.94, cyPct: 15.81, wPct: 37.88, hPct: 21.54, angleDeg: -13.72 },
  { cxPct: 71.82, cyPct: 42.31, wPct: 36.25, hPct: 20.63, angleDeg: 19.09 },
  { cxPct: 52.10, cyPct: 71.23, wPct: 37.99, hPct: 21.62, angleDeg: -12.56 },
];

const FALLBACK_VARIANTS = ['sunset', 'midnight', 'aurora'];

function VinylWindowPhoto({ src, alt, fallbackVariant }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <PolaroidArtwork variant={fallbackVariant} compact />;
  }

  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      onError={() => setFailed(true)}
      className="h-full w-full object-cover"
    />
  );
}

export default function VinylPolaroidCollage({
  stars = [],
  onSelectMemory,
  className = '',
}) {
  const memoryStars = stars.filter((s) => s.type === 'memory');
  const chosenIds = new Set(memoryStars.slice(0, 3).map((s) => s.id));
  const extraStars = stars.filter((s) => !chosenIds.has(s.id));

  const slots = [0, 1, 2].map((idx) => {
    if (memoryStars[idx]) return memoryStars[idx];
    const extra = extraStars.shift();
    if (extra) return extra;
    return { artworkVariant: FALLBACK_VARIANTS[idx] };
  });

  return (
    <div
      data-testid="vinyl-polaroid-collage"
      className={`relative aspect-[576/1035] select-none ${className}`}
    >
      {/* Dynamic Memory Photos / Artwork behind the 3 transparent Polaroid windows */}
      {VINYL_WINDOWS.map((win, idx) => {
        const star = slots[idx];
        return (
          <div
            key={star?.id || `vinyl-win-${idx}`}
            style={{
              left: `${win.cxPct}%`,
              top: `${win.cyPct}%`,
              width: `${win.wPct}%`,
              height: `${win.hPct}%`,
              transform: `translate(-50%, -50%) rotate(${win.angleDeg}deg)`,
            }}
            className="pointer-events-none absolute z-0 overflow-hidden bg-slate-900"
          >
            <VinylWindowPhoto
              src={star?.imageUrl}
              alt={star?.caption || star?.starLabel || 'Memory'}
              fallbackVariant={star?.artworkVariant || FALLBACK_VARIANTS[idx]}
            />
          </div>
        );
      })}

      {/* Vinyl Record & White Polaroid Frames Overlay */}
      <img
        src={HERO_STICKERS.vinylRecord}
        alt="Vinyl record framed with memory Polaroids"
        draggable={false}
        className="pointer-events-none relative z-10 h-full w-full select-none object-contain drop-shadow-[0_14px_26px_rgba(0,0,0,0.72)]"
      />

      {/* Optional Clickable Window Triggers (respecting star puzzle gate) */}
      {onSelectMemory &&
        VINYL_WINDOWS.map((win, idx) => {
          const star = slots[idx];
          if (!star?.id) return null;
          return (
            <button
              key={`vinyl-btn-${star.id}-${idx}`}
              type="button"
              onClick={() => onSelectMemory(star)}
              title={star.starLabel || 'Open memory'}
              aria-label={`Open memory ${star.starLabel || idx + 1}`}
              style={{
                left: `${win.cxPct}%`,
                top: `${win.cyPct}%`,
                width: `${win.wPct}%`,
                height: `${win.hPct}%`,
                transform: `translate(-50%, -50%) rotate(${win.angleDeg}deg)`,
              }}
              className="absolute z-20 cursor-pointer rounded-[2px] bg-transparent transition hover:bg-amber-200/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            />
          );
        })}
    </div>
  );
}

import { BIRTHDAY_LETTERS, HAPPY_LETTERS } from '../data/stickerRegistry';

export function Sticker({
  src,
  alt = '',
  className = '',
  style,
  shadow = 'drop-shadow-[0_6px_14px_rgba(0,0,0,0.5)]',
}) {
  return (
    <img
      src={src}
      alt={alt}
      aria-hidden={alt === '' ? 'true' : undefined}
      draggable={false}
      style={style}
      className={`pointer-events-none select-none object-contain ${shadow} ${className}`}
    />
  );
}

/**
 * Assembles the 13 rotated-upright magazine/patch collage letters
 * ("HAPPY" / "BIRTHDAY") cleanly into a two-line celebratory banner.
 */
export function BirthdayLetterBanner({ size = 'md', className = '' }) {
  const heightCls =
    size === 'sm'
      ? 'h-6 sm:h-7'
      : size === 'lg'
        ? 'h-9 sm:h-11'
        : 'h-7 sm:h-9';

  return (
    <div
      aria-label="Happy Birthday"
      className={`pointer-events-none flex select-none flex-col items-center gap-0.5 ${className}`}
    >
      <div className="flex items-center justify-center -space-x-0.5 sm:-space-x-1">
        {HAPPY_LETTERS.map((item, idx) => (
          <img
            key={`happy-${idx}`}
            src={item.src}
            alt={item.char}
            draggable={false}
            className={`${heightCls} ${item.tilt} w-auto object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.55)]`}
          />
        ))}
      </div>
      <div className="flex items-center justify-center -space-x-0.5 sm:-space-x-1">
        {BIRTHDAY_LETTERS.map((item, idx) => (
          <img
            key={`bday-${idx}`}
            src={item.src}
            alt={item.char}
            draggable={false}
            className={`${heightCls} ${item.tilt} w-auto object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.55)]`}
          />
        ))}
      </div>
    </div>
  );
}

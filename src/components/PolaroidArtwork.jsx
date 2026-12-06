export default function PolaroidArtwork({ variant, compact = false }) {
  const palettes = {
    sunset: {
      bg: 'from-indigo-950 via-rose-900/80 to-amber-500/80',
      orb: 'bg-amber-200 shadow-[0_0_40px_#fcd34d]',
      hill1: '#1e1b4b',
      hill2: '#31102f',
    },
    midnight: {
      bg: 'from-slate-950 via-indigo-950 to-sky-900/70',
      orb: 'bg-slate-100 shadow-[0_0_35px_#e0f2fe]',
      hill1: '#090d24',
      hill2: '#131b3f',
    },
    aurora: {
      bg: 'from-slate-950 via-emerald-950/70 to-amber-700/60',
      orb: 'bg-amber-100 shadow-[0_0_40px_#fde68a]',
      hill1: '#0b192c',
      hill2: '#132a3e',
    },
    rose: {
      bg: 'from-slate-950 via-fuchsia-950/75 to-rose-700/70',
      orb: 'bg-rose-200 shadow-[0_0_38px_#fda4af]',
      hill1: '#1f0c24',
      hill2: '#361332',
    },
  };

  const p = palettes[variant] || palettes.sunset;

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-b ${p.bg}`}
    >
      {/* Decorative Stars */}
      <span className="absolute left-[18%] top-[20%] h-1.5 w-1.5 rounded-full bg-white/80" />
      <span className="absolute left-[78%] top-[16%] h-1 w-1 rounded-full bg-amber-100/90" />
      <span className="absolute left-[62%] top-[34%] h-1.5 w-1.5 rounded-full bg-white/70" />
      <span className="absolute left-[30%] top-[42%] h-1 w-1 rounded-full bg-amber-200/80" />

      {/* Glowing Moon / Sun Orb */}
      <div
        className={`${compact ? 'h-6 w-6 -translate-y-1.5' : 'h-16 w-16 -translate-y-4'} rounded-full ${p.orb}`}
      />

      {/* Layered Silhouette Hills */}
      <svg
        viewBox="0 0 320 120"
        preserveAspectRatio="none"
        className={`absolute bottom-0 left-0 w-full ${compact ? 'h-1/2' : 'h-24'}`}
      >
        <path
          d="M0,70 Q85,20 175,65 T320,50 L320,120 L0,120 Z"
          fill={p.hill2}
          opacity="0.85"
        />
        <path
          d="M0,85 Q110,45 215,82 T320,72 L320,120 L0,120 Z"
          fill={p.hill1}
        />
      </svg>

      {!compact && (
        <span className="absolute bottom-3 right-3 rounded-full border border-white/15 bg-black/35 px-2.5 py-0.5 text-[10px] tracking-wider text-white/75 backdrop-blur-sm">
          Swap with your photo
        </span>
      )}
    </div>
  );
}

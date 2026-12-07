import { useCallback, useEffect, useRef, useState } from 'react';
import {
  X,
  Sparkles,
  Gift,
  Wind,
  RotateCcw,
  Copy,
  Check,
  Mic,
  MicOff,
  Volume2,
  Send,
  Phone,
} from 'lucide-react';
import {
  ACCENT_CRAFT_STARS,
  CAT_STICKERS,
  FLOWER_STICKERS,
  HERO_STICKERS,
  PARTY_STICKERS,
  PATCH_STARS,
} from '../data/stickerRegistry';
import { BirthdayLetterBanner, Sticker } from './StickerDecor';
import VinylPolaroidCollage from './VinylPolaroidCollage';

function ConfettiCanvas({ active }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const colors = ['#fcd34d', '#fb7185', '#f472b6', '#38bdf8', '#fde68a', '#ffffff'];
    const particles = Array.from({ length: 130 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height * 0.6,
      w: Math.random() * 8 + 5,
      h: Math.random() * 5 + 3,
      vx: (Math.random() - 0.5) * 3.5,
      vy: Math.random() * 3.2 + 2.2,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.14,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        if (p.y > canvas.height + 20) {
          p.y = -15;
          p.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      animId = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  if (!active) return null;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40"
    />
  );
}

function ScratchFoilOverlay({ revealed, onReveal }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef(null);
  const strokeCountRef = useRef(0);

  const paintFoil = useCallback((canvas) => {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    canvas.width = Math.round(rect.width);
    canvas.height = Math.round(rect.height);

    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, '#f5d08a');
    grad.addColorStop(0.32, '#e2a96a');
    grad.addColorStop(0.55, '#fce7b2');
    grad.addColorStop(0.8, '#d99b82');
    grad.addColorStop(1, '#c98a5b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Metallic diagonal foil texture lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 2;
    for (let x = -canvas.height; x < canvas.width + canvas.height; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + canvas.height * 0.5, canvas.height);
      ctx.stroke();
    }

    // Center prompt on foil
    ctx.fillStyle = 'rgba(30, 20, 12, 0.85)';
    ctx.font = '600 13px Outfit, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✨ SCRATCH HERE TO REVEAL YOUR GIFT ✨', canvas.width / 2, canvas.height / 2 - 4);
    ctx.font = '500 11px Outfit, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(30, 20, 12, 0.68)';
    ctx.fillText('Drag your finger or cursor across the gold foil', canvas.width / 2, canvas.height / 2 + 16);
  }, []);

  useEffect(() => {
    if (revealed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    paintFoil(canvas);
    const observer = new ResizeObserver(() => {
      if (!drawingRef.current && strokeCountRef.current === 0) {
        paintFoil(canvas);
      }
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [revealed, paintFoil]);

  const scratchAt = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 36;
    if (lastPointRef.current) {
      ctx.beginPath();
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    lastPointRef.current = { x, y };

    strokeCountRef.current += 1;
    if (strokeCountRef.current % 6 === 0) {
      try {
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let cleared = 0;
        let sampled = 0;
        for (let i = 3; i < data.length; i += 4 * 16) {
          sampled += 1;
          if (data[i] < 128) cleared += 1;
        }
        if (sampled > 0 && cleared / sampled >= 0.38) {
          onReveal();
        }
      } catch {
        // ignore readback errors
      }
    }
  };

  if (revealed) return null;

  return (
    <div className="absolute inset-0 z-20 overflow-hidden rounded-2xl">
      <canvas
        ref={canvasRef}
        data-testid="scratch-foil-canvas"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          drawingRef.current = true;
          lastPointRef.current = null;
          scratchAt(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!drawingRef.current) return;
          scratchAt(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          drawingRef.current = false;
          lastPointRef.current = null;
        }}
        onPointerCancel={() => {
          drawingRef.current = false;
          lastPointRef.current = null;
        }}
        className="h-full w-full touch-none cursor-crosshair rounded-2xl"
      />
      <button
        type="button"
        data-testid="quick-reveal-scratch-btn"
        onClick={onReveal}
        className="absolute bottom-2 right-2.5 cursor-pointer rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[10px] font-medium text-amber-100 backdrop-blur-sm transition hover:bg-slate-950"
      >
        Quick Reveal
      </button>
    </div>
  );
}

export default function CakeFinaleModal({
  finaleConfig,
  stars = [],
  senderName = 'Creator',
  creatorPhone = '',
  wishesCount = 0,
  onClose,
}) {
  const candleTotal = Math.max(1, Number(finaleConfig?.candleCount) || 5);
  const [litCandles, setLitCandles] = useState(() =>
    Array.from({ length: candleTotal }, () => true)
  );
  const [copied, setCopied] = useState(false);
  const [copySelectHint, setCopySelectHint] = useState(false);
  const [passRevealed, setPassRevealed] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState('');
  const [shoutLevel, setShoutLevel] = useState(0);

  const copyTimerRef = useRef(null);
  const codeRef = useRef(null);
  const micStreamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const micRafRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const stopShoutMic = useCallback(() => {
    if (micRafRef.current) {
      cancelAnimationFrame(micRafRef.current);
      micRafRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicActive(false);
    setShoutLevel(0);
  }, []);

  useEffect(() => {
    setLitCandles(Array.from({ length: candleTotal }, () => true));
    setPassRevealed(false);
  }, [candleTotal]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      stopShoutMic();
    };
  }, [stopShoutMic]);

  const allBlownOut = litCandles.length > 0 && litCandles.every((lit) => !lit);

  useEffect(() => {
    if (allBlownOut) stopShoutMic();
  }, [allBlownOut, stopShoutMic]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const startShoutMic = async () => {
    setMicError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError('Microphone API unavailable here—tap candles or use the button below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);

      micStreamRef.current = stream;
      audioCtxRef.current = ctx;
      setMicActive(true);

      const dataArray = new Uint8Array(analyser.fftSize);
      let loudFrames = 0;

      const sample = () => {
        if (!micStreamRef.current) return;
        analyser.getByteTimeDomainData(dataArray);
        let sumSq = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const v = (dataArray[i] - 128) / 128;
          sumSq += v * v;
        }
        const rms = Math.sqrt(sumSq / dataArray.length);
        // Shout threshold: requires genuinely loud shout, ignoring soft ambient noise/breath
        const pct = Math.min(100, Math.round((rms / 0.32) * 100));
        setShoutLevel(pct);

        if (rms >= 0.21) {
          loudFrames += 1;
          if (loudFrames >= 2) {
            setLitCandles(Array.from({ length: candleTotal }, () => false));
            return;
          }
        } else {
          loudFrames = Math.max(0, loudFrames - 1);
        }

        micRafRef.current = requestAnimationFrame(sample);
      };
      micRafRef.current = requestAnimationFrame(sample);
    } catch {
      setMicError('Mic permission declined—tap the candles or use the button below!');
      stopShoutMic();
    }
  };

  const blowCandle = (index) => {
    setLitCandles((prev) => prev.map((v, i) => (i === index ? false : v)));
  };

  const blowAllCandles = () => {
    setLitCandles(Array.from({ length: candleTotal }, () => false));
  };

  const relightCandles = () => {
    setPassRevealed(false);
    setLitCandles(Array.from({ length: candleTotal }, () => true));
  };

  const handleCopyCode = async () => {
    const wishNote =
      wishesCount > 0
        ? ` (${wishesCount} Wish Star wish${wishesCount > 1 ? 'es' : ''} sealed!)`
        : '';
    const code = `${finaleConfig.giftCard.passCode}${wishNote}`;
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = code;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }

    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    if (ok) {
      setCopySelectHint(false);
      setCopied(true);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } else {
      if (codeRef.current && window.getSelection) {
        const range = document.createRange();
        range.selectNodeContents(codeRef.current);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
      setCopied(false);
      setCopySelectHint(true);
      copyTimerRef.current = setTimeout(() => setCopySelectHint(false), 2400);
    }
  };

  const candleGapCls =
    candleTotal >= 8
      ? 'gap-1.5 sm:gap-2.5'
      : candleTotal >= 6
        ? 'gap-2.5 sm:gap-3.5'
        : 'gap-4 sm:gap-5';
  const candleStickCls = candleTotal >= 8 ? 'h-10 w-2.5' : 'h-11 w-3';

  return (
    <>
      <ConfettiCanvas active={allBlownOut} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="finale-title"
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overflow-x-hidden bg-slate-950/80 px-6 py-12 backdrop-blur-md"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`animate-modal-in relative my-auto w-full ${
            allBlownOut ? 'max-w-2xl' : 'max-w-lg'
          }`}
        >
          {/* Outer Celebratory Scrapbook Collage Stickers (z-20 on outer edge, completely clear of top-right close X) */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
            <Sticker
              src={PARTY_STICKERS.discoBall}
              className="sticker-drift absolute -left-7 -top-9 w-15 sm:-left-10 sm:w-18"
            />
            <Sticker
              src={PARTY_STICKERS.pinkBalloonsCluster}
              className="sticker-drift-alt absolute -top-11 left-8 w-14 sm:w-18"
            />
            <Sticker
              src={PARTY_STICKERS.heartBalloon2}
              className="sticker-drift absolute -top-10 right-14 w-16 rotate-12 sm:right-16 sm:w-18"
            />
            <Sticker
              src={PARTY_STICKERS.heartBalloon1}
              className="sticker-drift-alt absolute -right-8 top-18 w-12 -rotate-12 sm:-right-10 sm:w-14"
            />
            <Sticker
              src={PARTY_STICKERS.silverStar1}
              className="absolute -left-8 top-20 w-12 -rotate-12"
            />
            <Sticker
              src={PARTY_STICKERS.silverStar2}
              className="absolute -right-8 top-36 w-11 rotate-12"
            />
            <Sticker
              src={CAT_STICKERS.catStack}
              className="absolute -left-8 bottom-32 w-16 -rotate-6 sm:-left-10 sm:w-18"
            />
            <Sticker
              src={CAT_STICKERS.catCheer}
              className="absolute -right-8 bottom-30 w-16 rotate-6 sm:-right-10 sm:w-18"
            />
            <Sticker
              src={HERO_STICKERS.paintedTulips}
              className="absolute -bottom-11 -left-7 w-18 -rotate-12 sm:-bottom-9 sm:-left-10 sm:w-26"
            />
            <Sticker
              src={HERO_STICKERS.wildflowers}
              className="absolute -bottom-11 -right-7 w-18 rotate-12 sm:-bottom-9 sm:-right-10 sm:w-26"
            />
            <Sticker
              src={PARTY_STICKERS.pinkLily}
              className="hidden sm:block sm:absolute sm:-bottom-6 sm:left-16 sm:w-13 sm:-rotate-12"
            />
            <Sticker
              src={PARTY_STICKERS.tulipBouquetRibbon}
              className="hidden sm:block sm:absolute sm:-bottom-7 sm:right-16 sm:w-14 sm:rotate-12"
            />
            <Sticker
              src={ACCENT_CRAFT_STARS.marqueeRed}
              className="absolute -top-6 left-24 w-7 rotate-12"
            />
            <Sticker
              src={PATCH_STARS.glitterBlack}
              className="absolute -top-6 right-34 w-7 -rotate-12"
            />
            <Sticker
              src={ACCENT_CRAFT_STARS.champagne3d}
              className="absolute -bottom-5 left-30 w-7 rotate-12"
            />
            <Sticker
              src={ACCENT_CRAFT_STARS.hotPinkStitch}
              className="absolute -bottom-5 right-32 w-6 -rotate-12"
            />
            <Sticker
              src={ACCENT_CRAFT_STARS.chromeLiquid}
              className="hidden sm:block sm:absolute sm:-top-5 sm:left-38 sm:w-7 sm:-rotate-6"
            />
            {allBlownOut && (
              <>
                <Sticker
                  src={HERO_STICKERS.iLoveYou}
                  className="absolute -left-8 top-34 w-13 -rotate-12 sm:-left-10 sm:w-14"
                />
                <Sticker
                  src={HERO_STICKERS.kissingCouple}
                  className="absolute -right-7 top-48 w-14 rotate-6 sm:-right-10 sm:w-16"
                />
              </>
            )}
          </div>

          <div className="relative z-10 overflow-hidden rounded-3xl border border-amber-200/30 bg-[#0b1022] p-5 shadow-[0_25px_100px_rgba(251,191,36,0.2)] sm:p-6">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close finale modal"
              className="glass-btn-smoked absolute right-4 top-4 z-30 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate-200 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            {!allBlownOut ? (
              /* STAGE 1: INTERACTIVE BIRTHDAY CAKE */
              <div className="relative z-10 flex flex-col items-center text-center">
                {/* Disco Ball "HAPPY Birthday" Collage Banner */}
                <Sticker
                  src={HERO_STICKERS.bannerDisco}
                  alt="Happy Birthday Disco Collage"
                  className="mb-2 h-16 w-auto sm:h-20"
                />

                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/10 px-3 py-1 text-[11px] font-medium tracking-wider text-amber-200 uppercase">
                  <Sparkles className="h-3.5 w-3.5" />
                  Birthday Supernova
                </span>

                <h2
                  id="finale-title"
                  className="font-script mt-2 text-4xl font-normal text-amber-200 drop-shadow-[0_0_20px_rgba(251,191,36,0.45)] sm:text-5xl"
                >
                  {finaleConfig.cakeTitle}
                </h2>
                <p className="mt-1.5 text-sm text-slate-300/85">
                  {finaleConfig.cakeSubtitle}
                </p>

                {/* Cake & Interactive Candles */}
                <div className="mt-6 flex flex-col items-center">
                  {/* Candles Row */}
                  <div className={`flex items-end justify-center ${candleGapCls}`}>
                    {litCandles.map((isLit, idx) => (
                      <button
                        key={idx}
                        type="button"
                        data-testid={`candle-${idx}`}
                        onClick={() => blowCandle(idx)}
                        aria-label={isLit ? `Blow out candle ${idx + 1}` : `Candle ${idx + 1} out`}
                        className="group relative flex cursor-pointer flex-col items-center focus:outline-none"
                      >
                        {/* Flame or Smoke */}
                        <div className={`relative flex h-9 items-end justify-center ${candleTotal >= 8 ? 'w-4' : 'w-5'}`}>
                          {isLit ? (
                            <>
                              <span className="absolute bottom-1 h-7 w-7 rounded-full bg-amber-400/35 blur-md" />
                              <span className="animate-flicker relative h-6 w-3 rounded-full bg-gradient-to-t from-orange-500 via-amber-300 to-yellow-100 shadow-[0_0_16px_#fbbf24]" />
                            </>
                          ) : (
                            <span className="animate-smoke h-4 w-4 rounded-full bg-slate-300/50 blur-[2px]" />
                          )}
                        </div>

                        {/* Candle Stick */}
                        <div
                          className={`${candleStickCls} rounded-t-sm border border-rose-200/30 bg-gradient-to-b from-rose-200 via-amber-100 to-rose-300 shadow-sm transition group-hover:scale-105`}
                        />
                      </button>
                    ))}
                  </div>

                  {/* Layered Birthday Cake Illustration (wide enough for 1..9 candles cleanly) */}
                  <div className="relative -mt-1 flex flex-col items-center">
                    {/* Top Tier */}
                    <div className="relative h-12 w-56 rounded-t-2xl border-t-4 border-rose-200 bg-gradient-to-b from-rose-400 to-rose-500 shadow-inner sm:w-64">
                      <div className="absolute -bottom-1.5 left-0 right-0 flex justify-around">
                        {[0, 1, 2, 3, 4, 5].map((d) => (
                          <span
                            key={d}
                            className="h-3.5 w-5 rounded-b-full bg-amber-100/95"
                          />
                        ))}
                      </div>
                    </div>
                    {/* Bottom Tier */}
                    <div className="h-16 w-68 rounded-t-xl rounded-b-lg border-t-4 border-amber-100 bg-gradient-to-b from-amber-300 via-amber-400 to-rose-400 shadow-lg sm:w-76" />
                    {/* Cake Plate */}
                    <div className="mt-0.5 h-3 w-76 rounded-full bg-gradient-to-r from-slate-400 via-slate-100 to-slate-400 shadow-[0_6px_20px_rgba(0,0,0,0.5)] sm:w-88" />
                  </div>
                </div>

                {/* Shout Loud Mic Detector + Tap Fallback */}
                <div className="mt-5 w-full max-w-sm space-y-2.5">
                  {micActive ? (
                    <div className="rounded-2xl border border-rose-300/30 bg-slate-950/70 p-3 text-left">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-amber-200">
                          <Volume2 className="h-3.5 w-3.5 animate-pulse text-rose-300" />
                          SHOUT LOUD to blow out the candles!
                        </span>
                        <button
                          type="button"
                          onClick={stopShoutMic}
                          className="cursor-pointer text-[11px] text-slate-400 hover:text-white"
                        >
                          <MicOff className="inline h-3 w-3 mr-0.5" />
                          Stop
                        </button>
                      </div>
                      <div className="relative mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          style={{ width: `${shoutLevel}%` }}
                          className="h-full rounded-full bg-gradient-to-r from-amber-300 via-rose-400 to-rose-500 transition-[width] duration-75"
                        />
                        <span
                          title="Shout threshold"
                          className="absolute bottom-0 top-0 left-[65%] w-0.5 bg-white/90"
                        />
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      data-testid="shout-mic-btn"
                      onClick={startShoutMic}
                      className="glass-btn-rose inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-rose-50 sm:text-sm"
                    >
                      <Mic className="h-4 w-4 text-rose-200" />
                      <span>Use Mic &amp; SHOUT LOUD to Blow Candles</span>
                    </button>
                  )}

                  {micError && (
                    <p className="text-[11px] text-rose-300">{micError}</p>
                  )}

                  <button
                    type="button"
                    data-testid="blow-all-btn"
                    onClick={blowAllCandles}
                    className="glass-btn-gold inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-2.5 text-xs font-semibold text-amber-50 sm:text-sm"
                  >
                    <Wind className="h-4 w-4 text-amber-200" />
                    <span>Or Tap to Blow Out All Candles</span>
                  </button>
                </div>
              </div>
            ) : (
              /* STAGE 2: CELEBRATION, VINYL MEMORY POLAROIDS & GIFT PASS REVEAL */
              <div className="animate-modal-in custom-scroll relative z-10 -mx-5 max-h-[84vh] overflow-y-auto overflow-x-clip px-5 sm:-mx-6 sm:px-6">
                {/* Upright Assembled Collage Banner: HAPPY BIRTHDAY */}
                <div className="mb-2 flex flex-col items-center sm:mb-3">
                  <BirthdayLetterBanner size="sm" />
                </div>

                <div className="grid grid-cols-[88px_1fr] items-start gap-x-3 gap-y-2.5 sm:grid-cols-[132px_1fr] sm:items-center sm:gap-x-5 sm:gap-y-4">
                  {/* Left: Vinyl Record anchored flush left with 3 Dynamic Memory Polaroid Windows */}
                  <div className="-ml-5 sm:-ml-6 sm:row-span-2">
                    <VinylPolaroidCollage
                      stars={stars}
                      className="w-[96px] sm:w-[152px]"
                    />
                  </div>

                  {/* Top-Right: Headline & Birthday Wishes */}
                  <div className="pr-8 text-left sm:pr-0">
                    <div className="flex items-center gap-2 sm:gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-300/40 bg-gradient-to-br from-amber-300/25 to-rose-400/25 text-amber-200 shadow-[0_0_24px_rgba(251,191,36,0.35)] sm:h-10 sm:w-10">
                        <Gift className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h2
                        id="finale-title"
                        className="font-display text-lg font-semibold text-white sm:text-3xl"
                      >
                        {finaleConfig.revealHeadline}
                      </h2>
                    </div>

                    <div className="mt-1.5 space-y-1.5 text-xs leading-relaxed text-slate-200/90 sm:mt-2.5 sm:space-y-2 sm:text-sm">
                      {finaleConfig.revealMessage.map((para, i) => (
                        <p key={i}>{para}</p>
                      ))}
                    </div>
                  </div>

                  {/* Bottom / Full-width on Mobile, Right-column on Desktop: Gift Pass + Actions */}
                  <div className="col-span-2 text-left sm:col-span-1 sm:col-start-2">
                    {/* Starlight Gift Pass Card with Scratch-Off Foil */}
                    <div className="relative rounded-2xl border border-amber-300/35 bg-gradient-to-br from-amber-400/15 via-rose-400/10 to-slate-900/80 p-3.5 text-left shadow-inner sm:p-4">
                      <ScratchFoilOverlay
                        revealed={passRevealed}
                        onReveal={() => setPassRevealed(true)}
                      />

                      <Sticker
                        src={PARTY_STICKERS.pinkSatinBow}
                        className="absolute -right-2 -top-3 z-30 w-10 rotate-12"
                      />
                      <span className="text-[10px] font-semibold tracking-widest text-amber-200 uppercase">
                        {finaleConfig.giftCard.eyebrow}
                      </span>
                      <h3 className="font-display mt-1 text-lg font-semibold text-white sm:text-xl">
                        {finaleConfig.giftCard.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-200/85">
                        {finaleConfig.giftCard.details}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2">
                        <code
                          ref={codeRef}
                          className="select-all text-xs font-bold tracking-widest text-amber-200"
                        >
                          {finaleConfig.giftCard.passCode}
                        </code>
                        <button
                          type="button"
                          onClick={handleCopyCode}
                          className="glass-btn inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium text-white"
                        >
                          {copied ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-300" />
                              <span>Copied</span>
                            </>
                          ) : copySelectHint ? (
                            <span>Selected!</span>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copy Pass</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Creator Wish Coupon Redemption Instructions & Contact */}
                      <div
                        data-testid="wish-coupon-creator-box"
                        className="mt-2.5 rounded-xl border border-rose-300/25 bg-rose-500/10 px-3 py-2.5 text-[11px] text-rose-100"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span>
                            Redeem this Wish Coupon directly with{' '}
                            <strong className="text-amber-200">{senderName || 'Creator'}</strong>
                            {creatorPhone ? ` (${creatorPhone})` : ''}!
                          </span>
                          {wishesCount > 0 && (
                            <span className="rounded-full bg-amber-300/20 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                              🌠 {wishesCount} Wish{wishesCount > 1 ? 'es' : ''} Sealed
                            </span>
                          )}
                        </div>

                        {(() => {
                          const digits = (creatorPhone || '').replace(/[^\d]/g, '');
                          const redeemMsg = encodeURIComponent(
                            `Hey ${senderName || ''}! I unlocked my Birthday Wish Coupon (${finaleConfig.giftCard.passCode})${
                              wishesCount > 0
                                ? ` and made ${wishesCount} birthday wish${wishesCount > 1 ? 'es' : ''} on the Wish Star`
                                : ''
                            }! ✨🎁`
                          );
                          if (!digits) return null;
                          return (
                            <div className="mt-2 flex flex-wrap gap-2">
                              <a
                                href={`https://wa.me/${digits}?text=${redeemMsg}`}
                                target="_blank"
                                rel="noreferrer"
                                data-testid="redeem-whatsapp-link"
                                className="glass-btn-gold inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-amber-50"
                              >
                                <Send className="h-3 w-3" />
                                <span>Send Wish Coupon on WhatsApp</span>
                              </a>
                              <a
                                href={`tel:${creatorPhone}`}
                                className="glass-btn inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] text-slate-200"
                              >
                                <Phone className="h-3 w-3" />
                                <span>Call</span>
                              </a>
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    <div className="mt-3.5 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                      <button
                        type="button"
                        onClick={relightCandles}
                        className="glass-btn inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium text-slate-200 hover:text-white"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Relight Candles</span>
                      </button>
                      <button
                        type="button"
                        onClick={onClose}
                        className="glass-btn-gold cursor-pointer rounded-full px-5 py-2 text-xs font-semibold text-amber-50"
                      >
                        Return to Our Sky
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

import { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Mail,
  Camera,
  Lock,
  RotateCcw,
  Check,
  Wand2,
  GitCommitHorizontal,
  Gift,
  Music2,
  Clock,
} from 'lucide-react';
import { formatCountdownCompact } from './CountdownLockModal';
import {
  ACCENT_CRAFT_STARS,
  CAT_STICKERS,
  FLOWER_STICKERS,
  HERO_STICKERS,
  PARTY_STICKERS,
  PATCH_STARS,
  SUPERNOVA_CRAFT_STAR,
  TIMELINE_CRAFT_STARS,
} from '../data/stickerRegistry';
import { Sticker } from './StickerDecor';
import VinylPolaroidCollage from './VinylPolaroidCollage';

function renderBirthdayHeadline(title, recipientName) {
  if (!title) return null;
  const possessive = recipientName ? `${recipientName}'s` : '';
  if (possessive && title.startsWith(possessive)) {
    const rest = title.slice(possessive.length).trim();
    return (
      <span className="inline-flex flex-wrap items-baseline gap-x-2">
        <span className="font-script text-4xl font-normal text-amber-200 drop-shadow-[0_0_20px_rgba(251,191,36,0.45)] lg:text-5xl">
          {possessive}
        </span>
        <span className="font-display whitespace-nowrap bg-gradient-to-r from-white via-amber-100 to-rose-200 bg-clip-text text-2xl text-transparent sm:text-3xl lg:text-4xl">
          {rest}
        </span>
      </span>
    );
  }
  return (
    <span className="font-display bg-gradient-to-r from-white via-amber-100 to-rose-200 bg-clip-text text-2xl text-transparent sm:text-3xl lg:text-4xl">
      {title}
    </span>
  );
}

export default function ConstellationSky({
  data,
  connectedLinks,
  solvedIds,
  visitedIds,
  countdown,
  countdownBypassed,
  musicState,
  onConnectNext,
  onSelectStar,
  onOpenFinale,
  onOpenPlaylist,
  onOpenCreator,
  onSummonWishStar,
  onReset,
}) {
  const skyRef = useRef(null);
  const [dragLine, setDragLine] = useState(null);
  const [hoverTargetMatch, setHoverTargetMatch] = useState(false);
  const [dragHint, setDragHint] = useState('');
  const [burstPos, setBurstPos] = useState(null);
  const [kissBurst, setKissBurst] = useState(null);
  const cornerTapRef = useRef({ count: 0, lastAt: 0 });
  const kissTimerRef = useRef(null);

  const stars = data.stars || [];
  const totalStars = stars.length;
  const totalLinks = Math.max(0, totalStars - 1);
  const isTimelineComplete = connectedLinks >= totalLinks;

  const activeSourceIndex = Math.min(connectedLinks, Math.max(0, totalStars - 1));
  const activeTargetIndex = connectedLinks + 1;
  const activeSourceStar = stars[activeSourceIndex];
  const activeTargetStar = stars[activeTargetIndex];

  const isStarSolved = (star) =>
    !star.puzzleEnabled || solvedIds.includes(star.id);

  const dragRef = useRef(null);
  const hintTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      if (kissTimerRef.current) clearTimeout(kissTimerRef.current);
    };
  }, []);

  const handleCornerStickerTap = (e) => {
    e.stopPropagation();
    const now = Date.now();
    const prev = cornerTapRef.current;
    const nextCount = now - prev.lastAt <= 1400 ? prev.count + 1 : 1;
    cornerTapRef.current = { count: nextCount, lastAt: now };

    if (nextCount >= 3) {
      cornerTapRef.current = { count: 0, lastAt: 0 };
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX || rect.left + rect.width / 2;
      const y = e.clientY || rect.top + rect.height / 2;
      if (kissTimerRef.current) clearTimeout(kissTimerRef.current);
      setKissBurst({ id: now, x, y });
      kissTimerRef.current = setTimeout(() => setKissBurst(null), 1500);
    }
  };

  const showHint = (msg) => {
    if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    setDragHint(msg);
    hintTimerRef.current = setTimeout(() => {
      setDragHint('');
    }, 2600);
  };

  useEffect(() => {
    const handlePointerMove = (e) => {
      const current = dragRef.current;
      if (!current || !skyRef.current) return;

      const distPx = Math.hypot(
        e.clientX - current.startClientX,
        e.clientY - current.startClientY
      );
      if (distPx > 7) {
        current.isDragging = true;
      }

      if (!current.isDragging) return;

      const rect = skyRef.current.getBoundingClientRect();
      const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));

      const originStar = stars[current.fromIndex];
      setDragLine({
        x1: originStar.x,
        y1: originStar.y,
        x2: xPct,
        y2: yPct,
        validStart: current.fromIndex === activeSourceIndex && !isTimelineComplete,
      });

      if (
        !isTimelineComplete &&
        current.fromIndex === activeSourceIndex &&
        activeTargetStar &&
        isStarSolved(activeSourceStar) &&
        isStarSolved(activeTargetStar)
      ) {
        const distPct = Math.hypot(
          xPct - activeTargetStar.x,
          yPct - activeTargetStar.y
        );
        setHoverTargetMatch(distPct < 10);
      } else {
        setHoverTargetMatch(false);
      }
    };

    const handlePointerUp = (e) => {
      const current = dragRef.current;
      if (!current) return;
      dragRef.current = null;

      if (!current.isDragging) {
        setDragLine(null);
        setHoverTargetMatch(false);
        const clickedStar = stars[current.fromIndex];
        if (clickedStar) onSelectStar(clickedStar);
        return;
      }

      if (skyRef.current && !isTimelineComplete && activeTargetStar) {
        const rect = skyRef.current.getBoundingClientRect();
        const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
        const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));

        const distPct = Math.hypot(
          xPct - activeTargetStar.x,
          yPct - activeTargetStar.y
        );

        const elAtPoint = document.elementFromPoint(e.clientX, e.clientY);
        const hitStarEl = elAtPoint?.closest?.('[data-star-index]');
        const hitIndex = hitStarEl ? Number(hitStarEl.getAttribute('data-star-index')) : -1;

        const bothSolved =
          isStarSolved(activeSourceStar) && isStarSolved(activeTargetStar);

        const isForwardSnap =
          current.fromIndex === activeSourceIndex &&
          (distPct < 10 || hitIndex === activeTargetIndex);
        const isReverseSnap =
          current.fromIndex === activeTargetIndex &&
          (Math.hypot(xPct - activeSourceStar.x, yPct - activeSourceStar.y) < 10 ||
            hitIndex === activeSourceIndex);

        if ((isForwardSnap || isReverseSnap) && !bothSolved) {
          showHint('Solve both stars’ creator puzzles first to reveal their chapter numbers!');
        } else if (isForwardSnap || isReverseSnap) {
          onConnectNext();
          setBurstPos({ x: activeTargetStar.x, y: activeTargetStar.y, id: Date.now() });
          setTimeout(() => setBurstPos(null), 900);
          showHint(
            `Chapter link woven: #${activeSourceIndex + 1} → #${activeTargetIndex + 1}`
          );
        } else {
          showHint('Follow the chronological chapter order once each star puzzle is solved.');
        }
      }

      setDragLine(null);
      setHoverTargetMatch(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [
    stars,
    solvedIds,
    activeSourceIndex,
    activeTargetIndex,
    activeSourceStar,
    activeTargetStar,
    isTimelineComplete,
    onConnectNext,
    onSelectStar,
  ]);

  const handleStarPointerDown = (e, index) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    dragRef.current = {
      fromIndex: index,
      startClientX: e.clientX,
      startClientY: e.clientY,
      isDragging: false,
    };
  };

  return (
    <div className="relative z-10 flex min-h-dvh flex-col justify-between px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8 sm:py-5">
      {/* Top HUD Header with Celebratory Birthday Gift Typography & Disco Collage Banner */}
      <header className="mx-auto flex w-full max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/25 bg-white/5 px-3 py-1 text-[11px] font-medium tracking-[0.16em] text-amber-200/90 uppercase backdrop-blur-md">
            <Gift className="h-3.5 w-3.5 text-rose-300" />
            <span>{data.gateConfig?.badge || 'Birthday Edition • 2026'}</span>
          </div>
          <h1 className="mt-1 text-3xl font-semibold tracking-wide sm:text-4xl">
            {renderBirthdayHeadline(data.universeTitle, data.recipientName)}
          </h1>
          <p className="mt-0.5 text-xs font-light tracking-wide text-slate-300/85 sm:text-sm">
            {data.universeSubtitle}
          </p>
        </div>

        {/* Celebratory Disco Collage "HAPPY Birthday" Banner Sticker */}
        <div className="hidden shrink-0 items-center justify-center lg:flex">
          <Sticker
            src={HERO_STICKERS.bannerDisco}
            alt="Happy Birthday Disco Collage"
            className="h-[72px] w-auto -rotate-1 transition-transform"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:shrink-0 sm:flex-nowrap sm:self-auto">
          <div
            data-testid="progress-pill"
            className="flex items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-slate-900/65 px-3 py-1.5 text-xs font-medium text-slate-100 backdrop-blur-xl"
          >
            <GitCommitHorizontal className="h-3.5 w-3.5 text-amber-300" />
            <span>
              {connectedLinks} / {totalLinks} Links
            </span>
          </div>

          <button
            type="button"
            data-testid="open-playlist-btn"
            onClick={onOpenPlaylist}
            style={
              musicState?.isPlaying
                ? {
                    transform: `scale(${1 + (musicState.bassEnergy || 0) * 0.05})`,
                  }
                : undefined
            }
            className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition-transform duration-75 ${
              musicState?.isPlaying
                ? 'song-btn-blended text-white'
                : 'glass-btn-rose text-rose-50'
            }`}
          >
            <Music2 className="h-3.5 w-3.5 text-rose-200" />
            <span>Song</span>
            {musicState?.isPlaying && (
              <span aria-hidden="true" className="ml-0.5 flex h-3 items-end gap-[2px]">
                <span className="eq-bar-1 h-full w-[2.5px] rounded-full bg-amber-200" />
                <span className="eq-bar-2 h-full w-[2.5px] rounded-full bg-rose-200" />
                <span className="eq-bar-3 h-full w-[2.5px] rounded-full bg-white" />
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="creator-studio-btn"
            onClick={onOpenCreator}
            className="glass-btn-gold inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold text-amber-50"
          >
            <Wand2 className="h-3.5 w-3.5 text-amber-300" />
            <span>Creator Studio</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            title="Lock sky & replay from start"
            className="glass-btn inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Replay</span>
          </button>
        </div>
      </header>

      {/* Subtle Mystery Guidance Bar (no spoiler hints!) */}
      <div className="mx-auto mt-2 flex w-full max-w-6xl items-center justify-center gap-3">
        <Sticker
          src={HERO_STICKERS.bannerDisco}
          alt="Happy Birthday Disco Collage"
          className="h-10 w-auto shrink-0 sm:h-12 lg:hidden"
        />
        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-slate-950/60 px-4 py-1.5 text-center text-xs text-slate-200/90 backdrop-blur-md">
          {dragHint ? (
            <span className="font-medium text-amber-200">{dragHint}</span>
          ) : isTimelineComplete ? (
            <span className="font-medium text-amber-200">
              ✨ Timeline woven! Tap the glowing Birthday Supernova in the center
            </span>
          ) : (
            <span>
              Tap each star to solve its puzzle &amp; reveal its chapter, then drag chapters in order
            </span>
          )}
        </div>
      </div>

      {/* Main Constellation Drag Canvas */}
      <main className="relative mx-auto my-2.5 w-full max-w-6xl flex-1">
        <div
          ref={skyRef}
          data-testid="constellation-canvas"
          className="relative h-[430px] w-full touch-none select-none overflow-hidden rounded-3xl border border-white/12 bg-transparent shadow-[0_0_90px_rgba(2,3,10,0.65)] sm:h-[min(60vh,510px)] lg:h-[min(63vh,550px)]"
        >
          {/* Faint Orbital Guide Ring */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[68%] w-[64%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-amber-200/10"
          />

          {/* ================================================================= */}
          {/* RICH SCRAPBOOK CORNER COLLAGES (z-[2], pointer-events-none)        */}
          {/* Positioned safely in outer corners away from all timeline stars.  */}
          {/* ================================================================= */}

          {/* Top-Left Celebration Cluster (rapid tap x3 -> Kiss Sticker!) */}
          <div
            data-testid="corner-cluster-tl"
            onClick={handleCornerStickerTap}
            title="Tap corner stickers rapidly for a surprise!"
            className="pointer-events-auto absolute left-0 top-0 z-[15] h-32 w-36 origin-top-left cursor-pointer scale-[0.52] sm:scale-[0.68] lg:scale-[0.88] xl:scale-100"
          >
            <Sticker
              src={PARTY_STICKERS.discoBall}
              className="sticker-drift absolute -left-2 -top-2 w-16 sm:w-20"
            />
            <Sticker
              src={PARTY_STICKERS.pinkBalloonsCluster}
              className="sticker-drift-alt absolute left-11 -top-1 w-16 sm:w-20"
            />
            <Sticker
              src={FLOWER_STICKERS.crimsonRose}
              className="absolute -left-1 top-14 w-12 -rotate-12 sm:top-16 sm:w-14"
            />
            <Sticker
              src={FLOWER_STICKERS.stargazerLily}
              className="absolute left-16 top-12 w-11 rotate-12 sm:left-20 sm:w-13"
            />
            <Sticker
              src={FLOWER_STICKERS.sakuraBlossom}
              className="absolute left-2 top-24 w-10 sm:w-12"
            />
            <Sticker
              src={ACCENT_CRAFT_STARS.marqueeRed}
              className="absolute left-28 top-1 w-7 -rotate-12 sm:left-32"
            />
            <Sticker
              src={ACCENT_CRAFT_STARS.blueFeltTiny}
              className="absolute left-28 top-14 w-5 rotate-12"
            />
            <Sticker
              src={PATCH_STARS.iceBlue}
              className="absolute left-12 top-26 w-7 -rotate-6"
            />
            <Sticker
              src={ACCENT_CRAFT_STARS.goldTiny}
              className="absolute left-38 top-6 w-5 rotate-12"
            />
            <Sticker
              src={PATCH_STARS.navyTiny}
              className="absolute left-22 top-25 w-5 -rotate-12"
            />
          </div>

          {/* Top-Right Balloons & Botanical Cluster */}
          <div
            data-testid="corner-cluster-tr"
            onClick={handleCornerStickerTap}
            title="Tap corner stickers rapidly for a surprise!"
            className="pointer-events-auto absolute right-0 top-0 z-[15] h-36 w-44 origin-top-right cursor-pointer scale-[0.52] sm:scale-[0.68] lg:scale-[0.88] xl:scale-100"
          >
            <Sticker
              src={PARTY_STICKERS.heartBalloon2}
              className="sticker-drift absolute -right-2 -top-2 w-20 sm:w-24"
            />
            <Sticker
              src={PARTY_STICKERS.heartBalloon1}
              className="sticker-drift-alt absolute right-14 -top-1 w-12 sm:right-18 sm:w-14"
            />
            <Sticker
              src={PARTY_STICKERS.silverStar1}
              className="sticker-drift absolute right-1 top-16 w-14 rotate-12 sm:w-16"
            />
            <Sticker
              src={PARTY_STICKERS.pinkLily}
              className="absolute right-14 top-12 w-14 -rotate-12 sm:right-18 sm:w-16"
            />
            <Sticker
              src={FLOWER_STICKERS.yellowPinkOrchid}
              className="absolute -right-1 top-28 w-12 sm:w-14"
            />
            <Sticker
              src={FLOWER_STICKERS.cherryBlossom}
              className="absolute right-24 top-1 w-11 -rotate-12 sm:right-30"
            />
            <Sticker
              src={PARTY_STICKERS.pinkSatinBow}
              className="absolute right-24 top-20 w-12 rotate-12 sm:right-28"
            />
            <Sticker
              src={ACCENT_CRAFT_STARS.lavenderQuilt}
              className="absolute right-36 top-2 w-7 -rotate-12 sm:right-40"
            />
            <Sticker
              src={ACCENT_CRAFT_STARS.iceTiny}
              className="absolute right-32 top-15 w-5 rotate-12"
            />
            <Sticker
              src={ACCENT_CRAFT_STARS.silverFoil}
              className="absolute right-40 top-24 w-6 -rotate-12"
            />
            <Sticker
              src={ACCENT_CRAFT_STARS.bubblegumFlat}
              className="absolute right-14 top-29 w-5 rotate-6"
            />
          </div>

          {/* Bottom-Left Painted Tulips & Cat Heart Cluster */}
          <div
            data-testid="corner-cluster-bl"
            onClick={handleCornerStickerTap}
            title="Tap corner stickers rapidly for a surprise!"
            className="pointer-events-auto absolute bottom-0 left-0 z-[15] h-40 w-44 origin-bottom-left cursor-pointer scale-[0.55] sm:scale-[0.68] lg:scale-[0.88] xl:scale-100"
          >
            <Sticker
              src={HERO_STICKERS.paintedTulips}
              className="absolute -bottom-3 -left-2 w-24 -rotate-6 sm:w-28"
            />
            <Sticker
              src={FLOWER_STICKERS.plumeria}
              className="absolute bottom-1 left-20 w-12 rotate-12 sm:left-22 sm:w-13"
            />
            <Sticker
              src={FLOWER_STICKERS.stripedHibiscus}
              className="absolute -left-1 bottom-24 w-12 -rotate-12 sm:bottom-28"
            />
            <Sticker
              src={FLOWER_STICKERS.softOrchid}
              className="absolute bottom-0 left-30 w-10 sm:left-32"
            />
            <Sticker
              src={CAT_STICKERS.catHeart}
              className="absolute bottom-11 left-22 w-13 -rotate-6 sm:left-24 sm:w-14"
            />
            <Sticker
              src={ACCENT_CRAFT_STARS.pearlPink}
              className="absolute bottom-2 left-38 w-7 rotate-12"
            />
            <Sticker
              src={ACCENT_CRAFT_STARS.goldGlitterFlat}
              className="absolute bottom-32 left-9 w-7 -rotate-12"
            />
            <Sticker
              src={ACCENT_CRAFT_STARS.newsprint}
              className="absolute bottom-24 left-18 w-6 rotate-12"
            />
            <Sticker
              src={ACCENT_CRAFT_STARS.pewterHammered}
              className="absolute bottom-14 left-36 w-6 -rotate-6"
            />
          </div>

          {/* Bottom-Right Wildflower Bouquet & Hug Cluster */}
          <div
            data-testid="corner-cluster-br"
            onClick={handleCornerStickerTap}
            title="Tap corner stickers rapidly for a surprise!"
            className="pointer-events-auto absolute bottom-0 right-0 z-[15] h-40 w-48 origin-bottom-right cursor-pointer scale-[0.55] sm:scale-[0.68] lg:scale-[0.88] xl:scale-100"
          >
            <Sticker
              src={HERO_STICKERS.wildflowers}
              className="absolute -bottom-3 -right-2 w-24 rotate-6 sm:w-28"
            />
            <Sticker
              src={PARTY_STICKERS.tulipBouquetRibbon}
              className="absolute -bottom-2 right-20 w-14 -rotate-12 sm:right-24 sm:w-16"
            />
            <Sticker
              src={PARTY_STICKERS.hibiscusLarge}
              className="absolute bottom-1 right-30 w-13 rotate-6 sm:right-34 sm:w-14"
            />
            <Sticker
              src={FLOWER_STICKERS.trumpetLily}
              className="absolute -right-1 bottom-26 w-12 -rotate-12 sm:bottom-30"
            />
            <Sticker
              src={PARTY_STICKERS.silverStar2}
              className="sticker-drift-alt absolute bottom-16 right-18 w-12 rotate-12 sm:right-22"
            />
            <Sticker
              src={CAT_STICKERS.pixelHug}
              className="absolute bottom-1 right-40 w-13 -rotate-6 sm:right-46"
            />
            <Sticker
              src={ACCENT_CRAFT_STARS.pinkFuzzy}
              className="absolute bottom-12 right-34 w-6 rotate-12"
            />
            <Sticker
              src={ACCENT_CRAFT_STARS.purpleGlitter}
              className="absolute bottom-34 right-10 w-6 -rotate-12"
            />
            <Sticker
              src={ACCENT_CRAFT_STARS.denimMid}
              className="absolute bottom-24 right-28 w-6 rotate-12"
            />
          </div>

          {/* Left-Edge Vinyl Record with 3 Dynamically Populated Memory Polaroid Windows */}
          <div className="absolute left-0 top-[50%] z-[8] hidden w-[68px] -translate-y-1/2 md:block lg:w-[96px] xl:w-[114px]">
            <VinylPolaroidCollage
              stars={stars}
              onSelectMemory={onSelectStar}
              className="w-full"
            />
          </div>

          {/* SVG Constellation Filaments + Live Drag Tether */}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          >
            <defs>
              <linearGradient id="forgedLineGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fde68a" stopOpacity="0.9" />
                <stop offset="50%" stopColor="#f472b6" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#fcd34d" stopOpacity="0.95" />
              </linearGradient>
            </defs>

            {/* Sequential Timeline Edges (uniform faint guides before woven; no blinking spoilers!) */}
            {stars.map((star, idx) => {
              const nextStar = stars[idx + 1];
              if (!nextStar) return null;
              const isConnected = idx < connectedLinks;

              return (
                <line
                  key={`${star.id}-${nextStar.id}`}
                  x1={star.x}
                  y1={star.y}
                  x2={nextStar.x}
                  y2={nextStar.y}
                  stroke={
                    isConnected
                      ? 'url(#forgedLineGrad)'
                      : 'rgba(148, 163, 184, 0.16)'
                  }
                  strokeWidth={isConnected ? '0.55' : '0.24'}
                  strokeDasharray={isConnected ? 'none' : '1.1 1.4'}
                  className="transition-all duration-500"
                />
              );
            })}

            {/* Radiating Supernova Beams when timeline complete */}
            {isTimelineComplete &&
              stars.map((star) => (
                <line
                  key={`supernova-${star.id}`}
                  x1={star.x}
                  y1={star.y}
                  x2={data.finaleConfig.x}
                  y2={data.finaleConfig.y}
                  stroke="rgba(251, 191, 36, 0.28)"
                  strokeWidth="0.22"
                />
              ))}

            {/* Live Rubber-Band Drag Tether */}
            {dragLine && (
              <line
                x1={dragLine.x1}
                y1={dragLine.y1}
                x2={dragLine.x2}
                y2={dragLine.y2}
                stroke={
                  hoverTargetMatch
                    ? '#fde047'
                    : dragLine.validStart
                      ? 'rgba(253, 224, 71, 0.78)'
                      : 'rgba(244, 114, 182, 0.55)'
                }
                strokeWidth={hoverTargetMatch ? '0.65' : '0.42'}
                strokeDasharray={hoverTargetMatch ? 'none' : '1.4 1'}
                strokeLinecap="round"
              />
            )}
          </svg>

          {/* Snap Burst Ring on Successful Link */}
          {burstPos && (
            <div
              aria-hidden="true"
              style={{ left: `${burstPos.x}%`, top: `${burstPos.y}%` }}
              className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
            >
              <span className="animate-pulse-ring block h-20 w-20 rounded-full border-2 border-amber-300 shadow-[0_0_30px_#fcd34d]" />
            </div>
          )}

          {/* Serene Non-Blinking Craft Star Nodes */}
          {stars.map((star, index) => {
            const isConnectedNode = index <= connectedLinks && connectedLinks > 0;
            const solved = isStarSolved(star);
            const isVisited = visitedIds.includes(star.id);
            const isLetter = star.type === 'letter';
            const starIconSrc =
              TIMELINE_CRAFT_STARS[index % TIMELINE_CRAFT_STARS.length];

            return (
              <button
                key={star.id}
                type="button"
                data-testid={`star-${star.id}`}
                data-star-index={index}
                onPointerDown={(e) => handleStarPointerDown(e, index)}
                style={{
                  left: `${star.x}%`,
                  top: `${star.y}%`,
                }}
                className="group absolute z-20 -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing focus:outline-none"
              >
                <div className="relative flex flex-col items-center">
                  {/* Subtle Hover / Magnetic Match Glow (only when actively dragging onto target) */}
                  {!isTimelineComplete && index === activeTargetIndex && hoverTargetMatch && (
                    <span className="pointer-events-none absolute -inset-4 rounded-full border-2 border-amber-300 bg-amber-300/20 blur-[2px] transition" />
                  )}

                  {/* Serene Static Aura (no blinking giveaways!) */}
                  <span
                    className={`pointer-events-none absolute -inset-2.5 rounded-full transition-all duration-300 ${
                      isConnectedNode
                        ? 'bg-amber-400/35 blur-md group-hover:bg-amber-300/50'
                        : solved
                          ? 'bg-amber-300/20 blur-md group-hover:bg-amber-300/35'
                          : isLetter
                            ? 'bg-rose-400/20 blur-md group-hover:bg-rose-400/35'
                            : 'bg-sky-300/18 blur-md group-hover:bg-amber-300/35'
                    }`}
                  />

                  {/* Craft Star Sticker Node */}
                  <span className="relative flex h-12 w-12 items-center justify-center transition-transform duration-300 group-hover:scale-115 sm:h-14 sm:w-14">
                    <img
                      src={starIconSrc}
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className={`pointer-events-none h-full w-full select-none object-contain transition-all duration-300 ${
                        isConnectedNode
                          ? 'drop-shadow-[0_0_14px_rgba(251,191,36,0.75)]'
                          : solved
                            ? 'drop-shadow-[0_0_10px_rgba(253,224,71,0.45)]'
                            : 'drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]'
                      }`}
                    />

                    {/* Reveal Chapter Number ONLY after puzzle is solved; otherwise serene '?' */}
                    <span
                      className={`pointer-events-none absolute -left-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold shadow-md ${
                        solved
                          ? 'bg-amber-300 text-slate-950'
                          : 'border border-white/40 bg-slate-900 text-slate-100'
                      }`}
                    >
                      {solved ? index + 1 : '?'}
                    </span>

                    {/* Subtle Type Micro-Badge (Memory Photo vs Open When Letter) */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute -bottom-0.5 -right-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full border shadow ${
                        isLetter
                          ? 'border-rose-200/60 bg-rose-950/90 text-rose-200'
                          : 'border-amber-200/60 bg-slate-900/90 text-amber-200'
                      }`}
                    >
                      {isLetter ? (
                        <Mail className="h-2.5 w-2.5" />
                      ) : (
                        <Camera className="h-2.5 w-2.5" />
                      )}
                    </span>

                    {/* Opened Checkmark */}
                    {isVisited && (
                      <span className="pointer-events-none absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400 text-slate-950 shadow">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                  </span>

                  {/* Star Label Pill */}
                  <span
                    className={`mt-1 max-w-[112px] rounded-full border px-2 py-0.5 text-center text-[10px] font-medium leading-tight backdrop-blur-md transition-all sm:max-w-[165px] sm:px-2.5 sm:text-xs ${
                      isConnectedNode
                        ? 'border-amber-300/45 bg-amber-950/65 text-amber-100'
                        : 'border-white/15 bg-slate-950/75 text-slate-200 group-hover:border-amber-200/45 group-hover:text-white'
                    }`}
                  >
                    {star.starLabel}
                  </span>
                </div>
              </button>
            );
          })}

          {/* Central Birthday Supernova Starburst */}
          {(() => {
            const isFinaleTimeLocked =
              countdown?.active &&
              !countdownBypassed &&
              data.countdownConfig?.lockScope !== 'sky';
            const canOpenSupernova = isTimelineComplete && !isFinaleTimeLocked;

            return (
              <button
                type="button"
                data-testid="supernova-btn"
                onClick={onOpenFinale}
                style={{
                  left: `${data.finaleConfig.x}%`,
                  top: `${data.finaleConfig.y}%`,
                }}
                className="group absolute z-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
              >
                <div className="relative flex flex-col items-center">
                  <span
                    className={`pointer-events-none absolute -inset-5 rounded-full blur-xl transition-all duration-500 ${
                      canOpenSupernova
                        ? 'bg-gradient-to-r from-amber-400/50 via-rose-400/45 to-amber-300/50 group-hover:blur-2xl'
                        : 'bg-slate-400/15 group-hover:bg-amber-300/20'
                    }`}
                  />

                  <span
                    className={`relative flex h-18 w-18 items-center justify-center transition-all duration-500 sm:h-22 sm:w-22 ${
                      canOpenSupernova
                        ? 'scale-110 group-hover:scale-120'
                        : 'opacity-85 group-hover:scale-105 group-hover:opacity-100'
                    }`}
                  >
                    <img
                      src={SUPERNOVA_CRAFT_STAR}
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className={`pointer-events-none h-full w-full select-none object-contain transition-all duration-500 ${
                        canOpenSupernova
                          ? 'drop-shadow-[0_0_24px_rgba(251,191,36,0.85)]'
                          : 'grayscale-[30%] drop-shadow-[0_6px_14px_rgba(0,0,0,0.7)]'
                      }`}
                    />

                    {/* Status Badge (Lock vs Clock vs Sparkles) */}
                    <span
                      className={`pointer-events-none absolute -bottom-0.5 right-0 flex h-6 w-6 items-center justify-center rounded-full border shadow-md ${
                        canOpenSupernova
                          ? 'border-amber-200 bg-gradient-to-br from-amber-300 to-rose-400 text-slate-950'
                          : 'border-white/30 bg-slate-900/90 text-slate-300'
                      }`}
                    >
                      {canOpenSupernova ? (
                        <Sparkles className="h-3.5 w-3.5" />
                      ) : isTimelineComplete && isFinaleTimeLocked ? (
                        <Clock className="h-3 w-3 text-amber-300" />
                      ) : (
                        <Lock className="h-3 w-3" />
                      )}
                    </span>
                  </span>

                  <span
                    className={`mt-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide backdrop-blur-md transition ${
                      canOpenSupernova
                        ? 'border-amber-200/70 bg-amber-400/20 text-amber-100 shadow-[0_0_20px_rgba(251,191,36,0.3)]'
                        : 'border-white/10 bg-slate-950/75 text-slate-300'
                    }`}
                  >
                    {canOpenSupernova
                      ? '✨ Open Birthday Supernova'
                      : isTimelineComplete && isFinaleTimeLocked
                        ? `⏳ ${formatCountdownCompact(countdown)}`
                        : data.finaleConfig.starLabel}
                  </span>
                </div>
              </button>
            );
          })()}
        </div>
      </main>

      {/* Bottom Legend & Guidance */}
      <footer className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 text-center text-xs text-slate-400 sm:flex-row sm:text-left">
        <div className="flex flex-wrap items-center justify-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <Camera className="h-3.5 w-3.5 text-amber-300" />
            Polaroid Memory
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5 text-rose-300" />
            &ldquo;Open When…&rdquo; Letter
          </span>
          <span className="text-slate-500">
            • {visitedIds.length}/{totalStars} cards opened
          </span>
          {onSummonWishStar && (
            <button
              type="button"
              data-testid="summon-wish-star-btn"
              onClick={onSummonWishStar}
              className="glass-btn inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium text-amber-200 hover:text-white"
            >
              <span>🌠 Wish Star</span>
            </button>
          )}
        </div>
        <p className="text-slate-300/80">
          {isTimelineComplete
            ? data.finaleConfig.unlockedBadge
            : data.finaleConfig.lockedMessage}
        </p>
      </footer>

      {/* Rapid Corner-Tap Kiss Sticker Zoom Overlay (pops from exact tap origin) */}
      {kissBurst && (
        <div
          key={kissBurst.id}
          aria-hidden="true"
          data-testid="kiss-zoom-overlay"
          style={{
            '--kiss-start-x': `${kissBurst.x}px`,
            '--kiss-start-y': `${kissBurst.y}px`,
          }}
          className="animate-kiss-pop pointer-events-none fixed z-50 flex items-center justify-center"
        >
          <div className="relative">
            <img
              src={HERO_STICKERS.kissingCouple}
              alt=""
              draggable={false}
              className="w-40 select-none object-contain drop-shadow-[0_14px_34px_rgba(244,114,182,0.6)] sm:w-52"
            />
            <img
              src={CAT_STICKERS.heartSolo}
              alt=""
              draggable={false}
              className="absolute -right-4 -top-4 w-10 rotate-12 select-none"
            />
          </div>
        </div>
      )}
    </div>
  );
}

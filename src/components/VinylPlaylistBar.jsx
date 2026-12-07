import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Disc3,
  Music2,
  Pause,
  Play,
  Shuffle,
  SkipBack,
  SkipForward,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { getTrackAudioBlob } from '../utils/audioStore';

function buildShuffledBag(length, excludeIdx) {
  const indices = Array.from({ length }, (_, i) => i).filter((i) => i !== excludeIdx);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices;
}

export default function VinylPlaylistModal({
  playlist = [],
  autoPlay = false,
  isOpen,
  onClose,
  onOpenSongsStudio,
  onMusicStateChange,
}) {
  const [shuffleEnabled, setShuffleEnabled] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [resolvedTrack, setResolvedTrack] = useState({ id: '', url: '' });
  const [beatBars, setBeatBars] = useState(() => Array(20).fill(0.08));
  const [bassEnergy, setBassEnergy] = useState(0);

  const audioRef = useRef(null);
  const objectUrlRef = useRef('');
  const autoPlayedRef = useRef(false);
  const shuffleBagRef = useRef([]);
  const isPlayingRef = useRef(false);
  isPlayingRef.current = isPlaying;

  // Web Audio real-time beat visualizer refs (singleton per <audio> element)
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceNodeRef = useRef(null);
  const vizRafRef = useRef(null);
  const freqDataRef = useRef(null);

  const [currentIdx, setCurrentIdx] = useState(() => {
    if (playlist.length <= 1) return 0;
    const bag = buildShuffledBag(playlist.length, -1);
    const first = bag.pop();
    shuffleBagRef.current = bag;
    return first;
  });

  const safeIdx = Math.min(currentIdx, Math.max(0, playlist.length - 1));
  const currentTrack = playlist[safeIdx];

  const ensureAudioAnalyser = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.78;
        if (!sourceNodeRef.current) {
          const source = ctx.createMediaElementSource(audio);
          source.connect(analyser);
          analyser.connect(ctx.destination);
          sourceNodeRef.current = source;
        }
        audioCtxRef.current = ctx;
        analyserRef.current = analyser;
        freqDataRef.current = new Uint8Array(analyser.frequencyBinCount);
      }
      if (audioCtxRef.current?.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
    } catch {
      // Fallback safely without blocking HTMLAudio playback
    }
  }, []);

  // Report live playback + beat energy to header Song button
  useEffect(() => {
    onMusicStateChange?.({
      isPlaying: isPlaying && Boolean(resolvedTrack.url),
      bassEnergy,
      trackTitle: currentTrack?.title || '',
    });
  }, [isPlaying, resolvedTrack.url, bassEnergy, currentTrack?.title, onMusicStateChange]);

  // Real-time beat-sync frequency animation loop while playing
  useEffect(() => {
    if (!isPlaying || !resolvedTrack.url) {
      if (vizRafRef.current) cancelAnimationFrame(vizRafRef.current);
      setBassEnergy(0);
      setBeatBars(Array(20).fill(0.08));
      return;
    }

    ensureAudioAnalyser();

    // iOS Safari & Android Chrome: resume AudioContext on first touch/pointer gesture
    const resumeOnGesture = () => {
      if (audioCtxRef.current?.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', resumeOnGesture, { passive: true });
    window.addEventListener('touchstart', resumeOnGesture, { passive: true });

    let frame = 0;

    const sampleBeat = () => {
      frame += 1;
      const analyser = analyserRef.current;
      const data = freqDataRef.current;

      if (analyser && data) {
        analyser.getByteFrequencyData(data);
        // Low-frequency bass energy (bins 0..5)
        let bassSum = 0;
        for (let i = 0; i < 6; i++) bassSum += data[i] || 0;
        const bass = Math.min(1, bassSum / (6 * 215));

        const nextBars = Array.from({ length: 20 }, (_, i) => {
          const binIdx = Math.min(data.length - 1, Math.floor((i / 20) * (data.length * 0.65)));
          const val = (data[binIdx] || 0) / 255;
          const wave = 0.06 + Math.abs(Math.sin(frame * 0.09 + i * 0.45)) * 0.08;
          return Math.max(wave, Math.min(1, val * 1.12));
        });

        setBassEnergy(bass);
        setBeatBars(nextBars);
      } else {
        // Fallback gentle animated bars if Web Audio context is unavailable
        const t = frame * 0.08;
        const nextBars = Array.from({ length: 20 }, (_, i) =>
          0.18 + Math.abs(Math.sin(t + i * 0.55)) * 0.55
        );
        setBassEnergy(0.35 + Math.sin(t * 2) * 0.25);
        setBeatBars(nextBars);
      }

      vizRafRef.current = requestAnimationFrame(sampleBeat);
    };

    vizRafRef.current = requestAnimationFrame(sampleBeat);
    return () => {
      if (vizRafRef.current) cancelAnimationFrame(vizRafRef.current);
      window.removeEventListener('pointerdown', resumeOnGesture);
      window.removeEventListener('touchstart', resumeOnGesture);
    };
  }, [isPlaying, resolvedTrack.url, ensureAudioAnalyser]);

  // Autoplay when entering main screen
  useEffect(() => {
    if (!autoPlay) {
      autoPlayedRef.current = false;
      setIsPlaying(false);
      return;
    }
    if (!autoPlayedRef.current && resolvedTrack.url) {
      autoPlayedRef.current = true;
      setIsPlaying(true);
    }
  }, [autoPlay, resolvedTrack.url]);

  // Resolve IndexedDB Blob URL or public/external audioUrl atomically per track id
  useEffect(() => {
    let cancelled = false;
    setResolvedTrack({ id: '', url: '' });

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = '';
    }

    async function resolve() {
      if (!currentTrack) return;
      if (currentTrack.hasLocalAudio) {
        const blob = await getTrackAudioBlob(currentTrack.id);
        if (!cancelled && blob) {
          const url = URL.createObjectURL(blob);
          objectUrlRef.current = url;
          setResolvedTrack({ id: currentTrack.id, url });
          return;
        }
      }
      if (!cancelled) {
        setResolvedTrack({ id: currentTrack.id, url: currentTrack.audioUrl || '' });
      }
    }

    resolve();
    return () => {
      cancelled = true;
    };
  }, [currentTrack?.id, currentTrack?.hasLocalAudio, currentTrack?.audioUrl]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (vizRafRef.current) cancelAnimationFrame(vizRafRef.current);
      if (audioRef.current) audioRef.current.pause();
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      if (audioCtxRef.current) audioCtxRef.current.close().catch(() => {});
    };
  }, []);

  // Play/pause reliably without stopping on AbortError during rapid track changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!isPlaying || !resolvedTrack.url || resolvedTrack.id !== currentTrack?.id) {
      audio.pause();
      return;
    }

    ensureAudioAnalyser();

    const absTarget = new URL(resolvedTrack.url, window.location.origin).href;
    if (audio.src !== absTarget) {
      audio.src = resolvedTrack.url;
      audio.load();
    }

    const tryPlay = () => {
      if (!isPlayingRef.current) return;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch((err) => {
          // Ignore AbortError caused by switching tracks / load() interruption
          if (err?.name === 'AbortError') return;
          if (err?.name === 'NotAllowedError') {
            setIsPlaying(false);
          }
        });
      }
    };

    tryPlay();
  }, [isPlaying, resolvedTrack.id, resolvedTrack.url, currentTrack?.id, ensureAudioAnalyser]);

  const handleNext = useCallback(() => {
    if (playlist.length === 0) return;
    if (playlist.length === 1) {
      const audio = audioRef.current;
      if (audio) {
        audio.currentTime = 0;
        if (isPlayingRef.current) audio.play().catch(() => {});
      }
      return;
    }
    if (shuffleEnabled) {
      let bag = shuffleBagRef.current.filter((i) => i < playlist.length && i !== safeIdx);
      if (bag.length === 0) {
        bag = buildShuffledBag(playlist.length, safeIdx);
      }
      const nextIdx = bag.pop();
      shuffleBagRef.current = bag;
      setCurrentIdx(nextIdx);
    } else {
      setCurrentIdx((prev) => (prev + 1) % playlist.length);
    }
  }, [playlist.length, shuffleEnabled, safeIdx]);

  const handlePrev = () => {
    if (playlist.length === 0) return;
    setCurrentIdx((prev) => (prev - 1 + playlist.length) % playlist.length);
  };

  const handleTrackEnded = () => {
    // Keep playing automatically on next track in infinite loop
    setIsPlaying(true);
    handleNext();
  };

  return (
    <>
      <audio
        ref={audioRef}
        onCanPlay={() => {
          if (isPlayingRef.current && audioRef.current?.paused) {
            audioRef.current.play().catch((err) => {
              if (err?.name === 'NotAllowedError') setIsPlaying(false);
            });
          }
        }}
        onEnded={handleTrackEnded}
        className="hidden"
      />

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="vinyl-playlist-title"
          data-testid="vinyl-playlist-modal"
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-in relative w-full max-w-md overflow-hidden rounded-3xl border border-amber-200/25 bg-slate-900/90 p-6 shadow-[0_25px_90px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
          >
            {/* Dynamic Beat-Reactive Ambient Aura */}
            <div
              aria-hidden="true"
              style={{
                opacity: isPlaying ? 0.25 + bassEnergy * 0.55 : 0.12,
                transform: `scale(${1 + bassEnergy * 0.25})`,
              }}
              className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-gradient-to-br from-rose-500/40 via-amber-400/35 to-fuchsia-500/30 blur-3xl transition-transform duration-75"
            />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close song player"
              className="glass-btn-smoked absolute right-4 top-4 z-20 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-200 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative z-10 flex items-center gap-3.5">
              {/* Beat-Sync Pulsing Vinyl Disc */}
              <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
                <span
                  aria-hidden="true"
                  style={{
                    transform: `scale(${1 + bassEnergy * 0.34})`,
                    opacity: isPlaying ? 0.35 + bassEnergy * 0.65 : 0.15,
                  }}
                  className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-r from-amber-300/50 via-rose-400/50 to-amber-200/50 blur-md transition-transform duration-75"
                />
                <div
                  style={{
                    animationDuration: '4.5s',
                    transform: `scale(${1 + bassEnergy * 0.08})`,
                  }}
                  className={`relative flex h-14 w-14 items-center justify-center rounded-full border-2 border-amber-300/60 bg-gradient-to-br from-slate-950 via-slate-800 to-slate-950 text-amber-200 shadow-[0_0_24px_rgba(251,191,36,0.35)] ${
                    isPlaying && resolvedTrack.url ? 'animate-spin' : ''
                  }`}
                >
                  <Disc3 className="h-8 w-8" />
                </div>
              </div>

              <div className="min-w-0 pr-8">
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-widest text-amber-300 uppercase">
                  <Volume2 className="h-3 w-3" />
                  Turn Up Your Volume • Beat Sync
                </span>
                <h3
                  id="vinyl-playlist-title"
                  className="font-display truncate text-2xl font-semibold text-white"
                >
                  {currentTrack?.title || 'No Songs Uploaded Yet'}
                </h3>
                <p className="truncate text-xs text-slate-400">
                  {currentTrack?.artist || 'Upload your custom songs in Creator Studio'}
                </p>
              </div>
            </div>

            {/* Real-Time Beat-Sync Spectrum Visualizer */}
            <div
              aria-hidden="true"
              data-testid="beat-visualizer"
              className="relative z-10 mt-4 flex h-14 items-end justify-between gap-1 rounded-2xl border border-white/10 bg-slate-950/75 px-3 py-2.5 shadow-inner"
            >
              {beatBars.map((level, i) => (
                <div
                  key={i}
                  style={{
                    height: `${Math.max(10, Math.round(level * 100))}%`,
                    opacity: isPlaying ? 0.55 + level * 0.45 : 0.25,
                  }}
                  className="flex-1 rounded-full bg-gradient-to-t from-rose-500 via-amber-300 to-amber-100 shadow-[0_0_10px_rgba(251,191,36,0.35)] transition-[height] duration-75"
                />
              ))}
            </div>

            {currentTrack?.note && (
              <p className="relative z-10 mt-3 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs text-slate-300">
                {currentTrack.note}
              </p>
            )}

            {/* Playback Controls */}
            <div className="relative z-10 mt-4 flex items-center justify-center gap-4">
              <button
                type="button"
                data-testid="vinyl-prev-btn"
                onClick={handlePrev}
                disabled={playlist.length === 0}
                aria-label="Previous song"
                className="glass-btn flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-slate-200 disabled:opacity-40"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                type="button"
                data-testid="vinyl-play-toggle"
                disabled={!resolvedTrack.url}
                onClick={() => {
                  ensureAudioAnalyser();
                  setIsPlaying((p) => !p);
                }}
                aria-label={isPlaying ? 'Pause song' : 'Play song'}
                className="glass-btn-gold flex h-12 w-12 cursor-pointer items-center justify-center rounded-full text-amber-50 disabled:opacity-40"
              >
                {isPlaying ? (
                  <Pause className="h-5 w-5" />
                ) : (
                  <Play className="ml-0.5 h-5 w-5" />
                )}
              </button>
              <button
                type="button"
                data-testid="vinyl-next-btn"
                onClick={handleNext}
                disabled={playlist.length === 0}
                aria-label="Next song"
                className="glass-btn flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-slate-200 disabled:opacity-40"
              >
                <SkipForward className="h-4 w-4" />
              </button>
              <button
                type="button"
                data-testid="vinyl-shuffle-toggle"
                onClick={() => setShuffleEnabled((s) => !s)}
                aria-label={shuffleEnabled ? 'Shuffle on' : 'Shuffle off'}
                title={shuffleEnabled ? 'Shuffle: On' : 'Shuffle: Off'}
                className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition ${
                  shuffleEnabled
                    ? 'glass-btn-rose text-rose-100'
                    : 'glass-btn text-slate-400'
                }`}
              >
                <Shuffle className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Custom Song Queue List */}
            <div className="relative z-10 mt-5 border-t border-white/10 pt-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                  Custom Songs ({playlist.length})
                </span>
                <button
                  type="button"
                  data-testid="open-songs-studio-btn"
                  onClick={onOpenSongsStudio}
                  className="glass-btn-gold inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold text-amber-50"
                >
                  <Upload className="h-3 w-3" />
                  <span>Upload / Edit Songs</span>
                </button>
              </div>

              <div className="custom-scroll max-h-40 space-y-1.5 overflow-y-auto pr-1">
                {playlist.length === 0 ? (
                  <p className="rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-center text-xs text-slate-400">
                    No songs yet. Click <strong>Upload / Edit Songs</strong> to add your own MP3, M4A, or Opus track!
                  </p>
                ) : (
                  playlist.map((track, idx) => {
                    const active = idx === safeIdx;
                    const hasAudio = Boolean(track.hasLocalAudio || track.audioUrl);
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => {
                          ensureAudioAnalyser();
                          setCurrentIdx(idx);
                          if (hasAudio) setIsPlaying(true);
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                          active
                            ? 'border-amber-300/50 bg-amber-400/15 text-white'
                            : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Music2 className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold">{track.title}</p>
                            <p className="truncate text-[10px] text-slate-400">
                              {track.artist}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            hasAudio
                              ? 'bg-emerald-400/15 text-emerald-300'
                              : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {hasAudio ? 'Ready' : 'No Audio'}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

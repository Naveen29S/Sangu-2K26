import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Sparkles } from 'lucide-react';

/**
 * Bright Shooting Wish Star with Pre-Arrival Notification,
 * 80% Shout Microphone Threshold (birthday person must SHOUT SOOO LOUD!),
 * and 1-second Full-Screen Flash.
 */
const SHOUT_THRESHOLD_PCT = 80;
const SHOUT_FULL_SCALE_RMS = 0.21;
const SHOUT_HOLD_MS = 260;

export default function WishStarSystem({
  enabled,
  manualTriggerId,
  onWishGranted,
  micEnabled,
  onToggleMic,
}) {
  const [phase, setPhase] = useState('idle'); // 'idle' | 'incoming' | 'passing' | 'flashing' | 'granted'
  const [micLevel, setMicLevel] = useState(0);
  const [micError, setMicError] = useState('');

  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const micEnabledRef = useRef(micEnabled);
  micEnabledRef.current = micEnabled;

  const streamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const rafRef = useRef(null);
  const timersRef = useRef([]);

  const clearPhaseTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  const stopMic = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    setMicLevel(0);
  }, []);

  const triggerWishFlash = useCallback(() => {
    if (phaseRef.current !== 'passing') return;
    clearPhaseTimers();
    setPhase('flashing');
    onWishGranted?.();

    // Hold full bright flash for ~1 second, then fade cleanly (~1.6s total)
    const t1 = setTimeout(() => {
      setPhase('granted');
    }, 1600);
    const t2 = setTimeout(() => {
      setPhase('idle');
    }, 4100);
    timersRef.current.push(t1, t2);
  }, [clearPhaseTimers, onWishGranted]);

  const startMic = useCallback(async () => {
    setMicError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError('Mic unavailable here—you can tap the Wish Star when it passes!');
      return false;
    }
    try {
      if (!streamRef.current) {
        let stream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              autoGainControl: false,
              noiseSuppression: true,
              echoCancellation: false,
            },
          });
        } catch (constraintErr) {
          if (
            constraintErr?.name === 'OverconstrainedError' ||
            constraintErr?.name === 'TypeError'
          ) {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          } else {
            throw constraintErr;
          }
        }

        if (!micEnabledRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return false;
        }

        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') {
          await ctx.resume().catch(() => {});
        }
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);

        streamRef.current = stream;
        audioCtxRef.current = ctx;
        analyserRef.current = analyser;

        const dataArray = new Uint8Array(analyser.fftSize);
        let shoutHoldMs = 0;
        let lastSampleTime = performance.now();

        const sample = (now) => {
          if (!analyserRef.current) return;
          const dt = Math.min(100, Math.max(0, now - lastSampleTime));
          lastSampleTime = now;

          analyserRef.current.getByteTimeDomainData(dataArray);
          let sumSq = 0;
          for (let i = 0; i < dataArray.length; i++) {
            const v = (dataArray[i] - 128) / 128;
            sumSq += v * v;
          }
          const rms = Math.sqrt(sumSq / dataArray.length);
          // Calibrated with AGC disabled so ambient noise/normal talking stay below ~50%
          // while genuinely SHOUTING SOOO LOUD surges past the 80% threshold.
          const pct = Math.min(100, Math.round((rms / SHOUT_FULL_SCALE_RMS) * 100));
          setMicLevel(pct);

          if (phaseRef.current === 'passing') {
            if (pct >= SHOUT_THRESHOLD_PCT) {
              shoutHoldMs += dt;
              if (shoutHoldMs >= SHOUT_HOLD_MS) {
                shoutHoldMs = 0;
                triggerWishFlash();
              }
            } else {
              shoutHoldMs = Math.max(
                0,
                shoutHoldMs - dt * (pct >= 65 ? 0.6 : 2.0)
              );
            }
          } else {
            shoutHoldMs = 0;
          }

          rafRef.current = requestAnimationFrame(sample);
        };
        rafRef.current = requestAnimationFrame(sample);
      }
      return true;
    } catch {
      setMicError('Mic permission declined—tap the bright Wish Star when it passes!');
      stopMic();
      return false;
    }
  }, [stopMic, triggerWishFlash]);

  useEffect(() => {
    if (micEnabled) {
      startMic();
    } else {
      stopMic();
    }
  }, [micEnabled, startMic, stopMic]);

  useEffect(() => {
    return () => {
      clearPhaseTimers();
      stopMic();
    };
  }, [clearPhaseTimers, stopMic]);

  const launchWishSequence = useCallback(() => {
    if (!enabled || phaseRef.current !== 'idle') return;
    clearPhaseTimers();
    setPhase('incoming');

    const tPass = setTimeout(() => {
      setPhase('passing');
    }, 3200);

    const tExpire = setTimeout(() => {
      if (phaseRef.current === 'passing') {
        setPhase('idle');
      }
    }, 9700);

    timersRef.current.push(tPass, tExpire);
  }, [enabled, clearPhaseTimers]);

  // Fixed cadence: first Wish Star appears 15s after entering unlocked sky (alert at 11.8s),
  // then every 1 minute (60s) afterward.
  useEffect(() => {
    if (!enabled) {
      clearPhaseTimers();
      setPhase('idle');
      return;
    }

    const PRE_ALERT_LEAD_MS = 3200;
    const FIRST_APPEAR_MS = 15000;
    const REPEAT_INTERVAL_MS = 60000;

    let firstTimer;
    let repeatInterval;

    firstTimer = setTimeout(() => {
      if (phaseRef.current === 'idle') {
        launchWishSequence();
      }
      repeatInterval = setInterval(() => {
        if (phaseRef.current === 'idle') {
          launchWishSequence();
        }
      }, REPEAT_INTERVAL_MS);
    }, FIRST_APPEAR_MS - PRE_ALERT_LEAD_MS);

    return () => {
      clearTimeout(firstTimer);
      if (repeatInterval) clearInterval(repeatInterval);
    };
  }, [enabled, launchWishSequence, clearPhaseTimers]);

  // Allow manual test/summon trigger
  useEffect(() => {
    if (manualTriggerId > 0 && enabled) {
      clearPhaseTimers();
      setPhase('idle');
      const t = setTimeout(() => launchWishSequence(), 30);
      return () => clearTimeout(t);
    }
  }, [manualTriggerId, enabled, launchWishSequence, clearPhaseTimers]);

  if (!enabled) return null;

  return (
    <>
      {/* Pre-Arrival & Passing Wish Star Notification Banner */}
      {(phase === 'incoming' || phase === 'passing' || phase === 'granted') && (
        <div
          role="status"
          data-testid="wish-star-banner"
          className="animate-modal-in fixed left-1/2 top-20 z-40 w-[92%] max-w-md -translate-x-1/2 rounded-2xl border border-amber-200/50 bg-slate-950/85 px-4 py-3 text-center shadow-[0_12px_45px_rgba(251,191,36,0.3)] backdrop-blur-xl sm:top-24"
        >
          {phase === 'incoming' && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-amber-100 sm:text-sm">
                🌠 A very bright <strong className="text-amber-300">Wish Star</strong> is about to pass across the sky!
              </p>
              <p className="text-[11px] text-slate-300">
                Take a deep breath—you must <strong className="text-amber-300">SHOUT SOOO LOUD</strong> ({SHOUT_THRESHOLD_PCT}%+ mic meter) for the Wish Star to hear!
              </p>
              {!micEnabled && (
                <button
                  type="button"
                  data-testid="wish-enable-mic-btn"
                  onClick={() => onToggleMic?.(true)}
                  className="glass-btn-gold inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-amber-50"
                >
                  <Mic className="h-3.5 w-3.5 text-amber-200" />
                  <span>Enable Shout Mic ({SHOUT_THRESHOLD_PCT}% Threshold)</span>
                </button>
              )}
            </div>
          )}

          {phase === 'passing' && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-amber-200 sm:text-sm">
                📣 Wish Star is passing! SHOUT YOUR WISH SOOO LOUD!!
              </p>

              {micEnabled ? (
                <div className="mx-auto max-w-xs space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <Mic className="h-3 w-3 text-amber-300" />
                      Shout Meter: <strong className="text-amber-200">{micLevel}%</strong>
                    </span>
                    <span className="font-semibold text-rose-300">SHOUT at {SHOUT_THRESHOLD_PCT}%+</span>
                  </div>
                  <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      style={{ width: `${micLevel}%` }}
                      className={`h-full rounded-full transition-[width] duration-75 ${
                        micLevel >= SHOUT_THRESHOLD_PCT
                          ? 'bg-gradient-to-r from-amber-200 via-yellow-300 to-white shadow-[0_0_12px_#ffffff]'
                          : micLevel >= 40
                            ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                            : 'bg-slate-400/70'
                      }`}
                    />
                    {/* 80% Shout Threshold Marker */}
                    <span
                      title={`${SHOUT_THRESHOLD_PCT}% Shout Threshold`}
                      className="absolute bottom-0 top-0 left-[80%] w-0.5 bg-rose-400 shadow-[0_0_6px_#fb7185]"
                    />
                  </div>
                  <p
                    data-testid="shout-meter-prompt"
                    className={`text-[10px] font-semibold tracking-wide ${
                      micLevel >= SHOUT_THRESHOLD_PCT
                        ? 'text-white'
                        : micLevel >= 60
                          ? 'text-amber-300'
                          : 'text-rose-200/90'
                    }`}
                  >
                    {micLevel >= SHOUT_THRESHOLD_PCT
                      ? 'YES!! KEEP SHOUTING!! SEALING YOUR WISH!! ✨'
                      : micLevel >= 60
                        ? 'ALMOST THERE!! SCREAM IT LOUDER!! 🔥'
                        : micLevel >= 30
                          ? 'NOT LOUD ENOUGH!! SHOUT AT TOP VOLUME!! 📣'
                          : 'WAY TOO QUIET!! SHOUT SOOO LOUD NOW!! 📢'}
                  </p>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    data-testid="wish-enable-mic-btn"
                    onClick={() => onToggleMic?.(true)}
                    className="glass-btn-gold inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-amber-50"
                  >
                    <Mic className="h-3 w-3" />
                    <span>Enable Shout Mic ({SHOUT_THRESHOLD_PCT}%)</span>
                  </button>
                  <button
                    type="button"
                    data-testid="wish-tap-fallback-btn"
                    onClick={triggerWishFlash}
                    className="glass-btn inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium text-amber-100"
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>Tap to Make Wish</span>
                  </button>
                </div>
              )}

              {micError && (
                <p className="text-[10px] text-rose-300">{micError}</p>
              )}
            </div>
          )}

          {phase === 'granted' && (
            <p className="text-xs font-semibold text-amber-100 sm:text-sm">
              🌟 Wish heard by the bright Wish Star &amp; sealed into your Birthday Coupon!
            </p>
          )}
        </div>
      )}

      {/* Very Bright Shooting Wish Star Gliding Across Sky */}
      {phase === 'passing' && (
        <button
          type="button"
          data-testid="bright-wish-star"
          onClick={triggerWishFlash}
          aria-label="Bright shooting Wish Star"
          className="animate-wish-star-glide fixed z-35 cursor-pointer focus:outline-none"
        >
          <div className="relative flex items-center justify-center">
            {/* Shimmering Comet Tail */}
            <div className="pointer-events-none absolute right-5 h-3 w-48 -rotate-[18deg] origin-right rounded-full bg-gradient-to-l from-white via-amber-200/80 to-transparent blur-[2px] sm:w-64" />
            {/* Intense Luminous Corona */}
            <div className="pointer-events-none absolute -inset-8 rounded-full bg-amber-200/60 blur-2xl" />
            <div className="pointer-events-none absolute -inset-4 rounded-full bg-white/80 blur-md" />
            {/* 4-Point Radiant Flare */}
            <div className="pointer-events-none absolute h-20 w-1 rounded-full bg-gradient-to-b from-transparent via-white to-transparent" />
            <div className="pointer-events-none absolute h-1 w-20 rounded-full bg-gradient-to-r from-transparent via-white to-transparent" />
            {/* Bright White-Gold Core */}
            <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-[0_0_45px_16px_rgba(255,250,210,0.95)]" />
          </div>
        </button>
      )}

      {/* Full-Screen Bright Flash Back to Normal when Wish Is Heard */}
      {phase === 'flashing' && (
        <div
          aria-hidden="true"
          data-testid="wish-flash-overlay"
          className="animate-wish-flash pointer-events-none fixed inset-0 z-50 bg-[radial-gradient(circle_at_center,#ffffff_0%,#fef3c7_45%,#fde68a_100%)]"
        />
      )}

      {/* Subtle Mic Status Indicator when Wish Mic is listening */}
      {micEnabled && phase === 'idle' && (
        <button
          type="button"
          onClick={() => onToggleMic?.(false)}
          title={`Wish Star Shout Mic active (${SHOUT_THRESHOLD_PCT}% loud-shout threshold). Click to turn off.`}
          className="glass-btn fixed bottom-3 right-3 z-30 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-medium text-amber-100"
        >
          <Mic className="h-3 w-3 text-emerald-300" />
          <span>Shout Mic: {micLevel}% ({SHOUT_THRESHOLD_PCT}% min)</span>
          <MicOff className="ml-0.5 h-2.5 w-2.5 text-slate-400" />
        </button>
      )}
    </>
  );
}

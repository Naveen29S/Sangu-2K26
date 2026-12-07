import { useEffect, useRef } from 'react';

const PASS_DURATION_MS = 6400;
const FLASH_DURATION_MS = 1600;

/**
 * Compute smooth, curving atmospheric meteor position at normalized progress u in [0, 1].
 */
function getMeteorPoint(u, w, h) {
  // Slight acceleration on atmospheric entry + gentle arc across upper-to-mid sky
  const eased = 0.25 * u + 0.75 * (1 - Math.pow(1 - u, 1.55));
  const x = w * (-0.05 + eased * 1.1);
  const y = h * (0.14 + eased * 0.56 + Math.sin(eased * Math.PI) * 0.07);
  return { x, y };
}

/**
 * Motion-graphics HTML5 Canvas for:
 *  - 'passing': Real-time shooting meteor with curved atmospheric entry, multi-layer plasma wake,
 *    and shedding cooling ablation spark particles, synced to an interactive hit target ref.
 *  - 'flashing': Multi-stage bolide airburst optical screen flash (shockwave ring, anamorphic
 *    lens flare, ~1s peak full-screen illumination, and glowing star-dust recovery).
 */
export default function MeteorCanvasFX({
  phase,
  headTargetRef,
  headPosRef,
  flashOrigin,
  onTriggerWish,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (phase !== 'passing' && phase !== 'flashing') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    let rafId = null;
    const startTime = performance.now();

    // State for 'passing' meteor physics
    const trail = [];
    const sparks = [];
    let prevHead = null;

    // Seed star-dust motes for 'flashing' recovery scene
    const originX = flashOrigin?.x ?? width * 0.52;
    const originY = flashOrigin?.y ?? height * 0.36;
    const burstMotes =
      phase === 'flashing'
        ? Array.from({ length: 42 }, (_, idx) => {
            const angle = (idx / 42) * Math.PI * 2 + Math.random() * 0.4;
            const speed = 1.6 + Math.random() * 6.5;
            return {
              x: originX,
              y: originY,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              r: 1 + Math.random() * 2.4,
              hue: idx % 3 === 0 ? '186,230,253' : '254,240,138',
              alpha: 0.5 + Math.random() * 0.5,
            };
          })
        : [];

    const drawPassing = (now) => {
      const elapsed = now - startTime;
      const u = Math.min(1, elapsed / PASS_DURATION_MS);
      const head = getMeteorPoint(u, width, height);

      if (headPosRef) {
        headPosRef.current = head;
      }
      if (headTargetRef?.current) {
        headTargetRef.current.style.transform = `translate3d(${head.x - 28}px, ${head.y - 28}px, 0)`;
      }

      const dx = prevHead ? head.x - prevHead.x : 4;
      const dy = prevHead ? head.y - prevHead.y : 2;
      const speed = Math.hypot(dx, dy) || 4;
      const ux = dx / speed;
      const uy = dy / speed;
      prevHead = head;

      trail.push({ x: head.x, y: head.y, t: now });
      while (trail.length > 0 && now - trail[0].t > 420) {
        trail.shift();
      }

      // Envelope fades in smoothly on atmospheric entry and burns out near horizon
      const envIn = Math.min(1, u / 0.08);
      const envOut = u > 0.84 ? Math.max(0, 1 - (u - 0.84) / 0.16) : 1;
      const flicker = 0.88 + 0.12 * Math.sin(elapsed * 0.045) * Math.cos(elapsed * 0.019);
      const intensity = envIn * envOut * flicker;

      // Spawn ablation sparks along backward trajectory vector
      if (intensity > 0.15) {
        const count = Math.random() < 0.25 ? 4 : 2;
        for (let i = 0; i < count; i++) {
          const spread = (Math.random() - 0.5) * 0.9;
          const cos = Math.cos(spread);
          const sin = Math.sin(spread);
          const rx = -ux * cos - -uy * sin;
          const ry = -ux * sin + -uy * cos;
          const eject = 0.7 + Math.random() * 2.4;
          sparks.push({
            x: head.x + (Math.random() - 0.5) * 3,
            y: head.y + (Math.random() - 0.5) * 3,
            vx: rx * eject,
            vy: ry * eject,
            life: 0,
            maxLife: 240 + Math.random() * 440,
            size: 0.9 + Math.random() * 1.9,
          });
        }
      }

      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // 1. Multi-layer tapered plasma wake
      if (trail.length > 1) {
        for (let i = 1; i < trail.length; i++) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          const frac = i / (trail.length - 1);
          const age = 1 - Math.min(1, (now - p1.t) / 420);
          const alpha = age * frac * intensity;
          if (alpha <= 0.01) continue;

          // Outer blue-cyan ionized sheath
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineCap = 'round';
          ctx.strokeStyle = `rgba(186, 230, 253, ${(alpha * 0.28).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.5, frac * 14 * intensity);
          ctx.stroke();

          // Warm golden-white inner wake
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.strokeStyle = `rgba(254, 240, 199, ${(alpha * 0.65).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.5, frac * 5.5 * intensity);
          ctx.stroke();

          // Incandescent filament core right behind meteoroid
          if (frac > 0.45) {
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.95).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.5, frac * 2.2 * intensity);
            ctx.stroke();
          }
        }
      }

      // 2. Cooling ablation particles & debris embers
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += 16.6;
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.965;
        s.vy = s.vy * 0.965 + 0.025; // subtle downward gravity drift

        const p = s.life / s.maxLife;
        const fade = (1 - p) * (1 - p) * intensity;
        // White-hot -> gold -> orange ember color cooling
        const r = 255;
        const g = Math.round(252 - p * 105);
        const b = Math.round(240 - p * 185);

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${fade.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * (1 - p * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Incandescent Meteoroid Head & Optical Corona
      if (intensity > 0.02) {
        const outerR = 46 * intensity;
        const grad = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, outerR);
        grad.addColorStop(0, `rgba(255, 255, 255, ${(0.98 * intensity).toFixed(3)})`);
        grad.addColorStop(0.22, `rgba(254, 249, 219, ${(0.78 * intensity).toFixed(3)})`);
        grad.addColorStop(0.5, `rgba(186, 230, 253, ${(0.32 * intensity).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(head.x, head.y, outerR, 0, Math.PI * 2);
        ctx.fill();

        // Crisp 4-point optical diffraction glint
        const rayLen = 28 * intensity;
        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.65 * intensity).toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(head.x - rayLen, head.y);
        ctx.lineTo(head.x + rayLen, head.y);
        ctx.moveTo(head.x, head.y - rayLen * 0.85);
        ctx.lineTo(head.x, head.y + rayLen * 0.85);
        ctx.stroke();

        // Blinding white nucleus
        ctx.fillStyle = `rgba(255, 255, 255, ${intensity.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 3.6 * intensity + 1, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      if (u < 1) {
        rafId = requestAnimationFrame(drawPassing);
      }
    };

    const drawFlashing = (now) => {
      const elapsed = now - startTime;
      const u = Math.min(1, elapsed / FLASH_DURATION_MS);

      // Multi-stage exposure envelope (~1s bright full-screen illumination)
      let screenAlpha = 0;
      if (u < 0.08) {
        // Rapid camera-flash ignition surge
        screenAlpha = (u / 0.08) * 0.96;
      } else if (u < 0.72) {
        // ~1.02s peak luminous hold with subtle organic airburst tremor
        const shimmer = 0.025 * Math.sin(elapsed * 0.032) + 0.015 * Math.cos(elapsed * 0.071);
        screenAlpha = Math.min(0.99, 0.95 + shimmer - ((u - 0.08) / 0.64) * 0.04);
      } else {
        // Smooth night-sky optical recovery
        const decay = (u - 0.72) / 0.28;
        screenAlpha = 0.91 * Math.pow(1 - decay, 1.85);
      }

      ctx.clearRect(0, 0, width, height);

      // Stage 1: Full-viewport atmospheric sky-flash anchored at burst coordinate
      const maxR = Math.hypot(
        Math.max(originX, width - originX),
        Math.max(originY, height - originY)
      );
      const expansion = u < 0.1 ? 0.25 + (u / 0.1) * 0.95 : 1.2 + u * 0.25;
      const skyGrad = ctx.createRadialGradient(
        originX,
        originY,
        0,
        originX,
        originY,
        maxR * expansion
      );
      skyGrad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, screenAlpha * 1.04).toFixed(3)})`);
      skyGrad.addColorStop(0.42, `rgba(255, 251, 235, ${(screenAlpha * 0.96).toFixed(3)})`);
      skyGrad.addColorStop(0.78, `rgba(254, 243, 199, ${(screenAlpha * 0.9).toFixed(3)})`);
      skyGrad.addColorStop(1, `rgba(224, 242, 254, ${(screenAlpha * 0.82).toFixed(3)})`);

      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Stage 2: Expanding atmospheric shockwave caustic ring (0 -> 650ms)
      if (u < 0.45) {
        const ringP = u / 0.45;
        const ringR = maxR * 0.92 * Math.pow(ringP, 0.72);
        const ringAlpha = (1 - ringP) * 0.55;
        ctx.strokeStyle = `rgba(255, 255, 255, ${ringAlpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(1.5, 18 * (1 - ringP));
        ctx.beginPath();
        ctx.arc(originX, originY, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Stage 3: Anamorphic horizontal lens flare streak
      const flareAlpha = u < 0.75 ? 0.75 * Math.sin(Math.min(1, u / 0.14) * (Math.PI / 2)) : (1 - u) * 3 * 0.75;
      if (flareAlpha > 0.01) {
        const flareW = width * (0.65 + u * 0.5);
        const flareGrad = ctx.createLinearGradient(
          originX - flareW,
          originY,
          originX + flareW,
          originY
        );
        flareGrad.addColorStop(0, 'rgba(186, 230, 253, 0)');
        flareGrad.addColorStop(0.35, `rgba(186, 230, 253, ${(flareAlpha * 0.35).toFixed(3)})`);
        flareGrad.addColorStop(0.5, `rgba(255, 255, 255, ${flareAlpha.toFixed(3)})`);
        flareGrad.addColorStop(0.65, `rgba(254, 240, 138, ${(flareAlpha * 0.35).toFixed(3)})`);
        flareGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');

        ctx.fillStyle = flareGrad;
        ctx.fillRect(originX - flareW, originY - 3, flareW * 2, 6);
      }

      // Stage 4: Radiating starlight dust / airburst sparks
      for (const m of burstMotes) {
        m.x += m.vx;
        m.y += m.vy;
        m.vx *= 0.975;
        m.vy *= 0.975;
        const moteAlpha = m.alpha * (1 - u);
        if (moteAlpha <= 0.01) continue;
        ctx.fillStyle = `rgba(${m.hue}, ${moteAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * (1 - u * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      if (u < 1) {
        rafId = requestAnimationFrame(drawFlashing);
      }
    };

    rafId = requestAnimationFrame(phase === 'passing' ? drawPassing : drawFlashing);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [phase, flashOrigin, headTargetRef, headPosRef]);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-testid={phase === 'flashing' ? 'wish-flash-overlay' : 'wish-meteor-canvas'}
        className={`pointer-events-none fixed inset-0 ${
          phase === 'flashing' ? 'z-50' : 'z-35'
        }`}
      />
      {phase === 'passing' && (
        <button
          ref={headTargetRef}
          type="button"
          data-testid="bright-wish-star"
          onClick={onTriggerWish}
          aria-label="Bright shooting Wish Star"
          className="fixed left-0 top-0 z-35 h-14 w-14 cursor-pointer rounded-full bg-transparent focus:outline-none"
        />
      )}
    </>
  );
}

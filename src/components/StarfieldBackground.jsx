import { useEffect, useRef } from 'react';

/**
 * Crisp High-DPI 3D Particle Spiral Galaxy, Cosmic Ocean Starfield & Realistic Meteors.
 * Built with individual luminous stars along 3D logarithmic spiral arms so it looks
 * like a true deep-space galaxy rather than blurry fog.
 */
export default function StarfieldBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let animId;

    const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };

    // 1. Build 3D Tilted Logarithmic Spiral Galaxy Particles (~2,200 crisp stars + H-II knots)
    const galaxyParticles = [];
    const totalGalaxyStars = 2200;
    const armCount = 2;

    for (let i = 0; i < totalGalaxyStars; i++) {
      // Skew distribution denser toward core and inner arms
      const rNorm = Math.pow(Math.random(), 1.45);
      const isCore = rNorm < 0.14;
      const armIndex = i % armCount;

      // Logarithmic spiral twist + realistic radial scatter
      const spiralTwist = rNorm * 4.35;
      const armBaseAngle = (armIndex / armCount) * Math.PI * 2;
      const scatterScale = isCore ? Math.PI * 2 : 0.22 + rNorm * 0.52;
      // Gaussian-ish scatter around spiral arm ridge
      const gauss = ((Math.random() + Math.random() + Math.random()) / 3 - 0.5) * 2;
      const angle = armBaseAngle + spiralTwist + gauss * scatterScale;

      // Slight vertical bulge near galactic core, razor-thin disk further out
      const thickness = isCore ? 0.08 : 0.018;
      const zOffset = ((Math.random() + Math.random()) / 2 - 0.5) * thickness;

      // Color by galactic region: warm gold core -> ice-white/cyan/sapphire spiral arms -> occasional rose star-forming knot
      let color;
      let isKnot = false;
      if (rNorm < 0.15) {
        color = Math.random() > 0.35 ? '255, 244, 214' : '253, 224, 148';
      } else if (Math.random() < 0.07 && rNorm < 0.72) {
        // Star-forming H-II region magenta/rose accent dot
        color = '244, 143, 195';
        isKnot = true;
      } else if (rNorm < 0.5) {
        color = Math.random() > 0.4 ? '214, 236, 255' : '165, 210, 255';
      } else {
        color = Math.random() > 0.5 ? '147, 197, 253' : '165, 180, 252';
      }

      galaxyParticles.push({
        r: rNorm,
        angle,
        zOffset,
        size: isKnot
          ? Math.random() * 1.5 + 1.1
          : isCore
            ? Math.random() * 1.4 + 0.5
            : Math.random() * 1.25 + 0.4,
        alpha: isCore
          ? Math.random() * 0.55 + 0.45
          : Math.max(0.22, (1 - rNorm * 0.55) * (Math.random() * 0.6 + 0.35)),
        color,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: Math.random() * 0.02 + 0.005,
      });
    }

    // 2. Build Deep-Space "Cosmic Ocean" Field Stars
    const spectralPalette = [
      '255, 255, 255',
      '202, 228, 255',
      '255, 236, 196',
      '255, 214, 228',
      '182, 228, 255',
    ];

    let fieldStars = [];
    const buildFieldStars = () => {
      const count = Math.min(460, Math.max(240, Math.floor((width * height) / 2800)));
      fieldStars = Array.from({ length: count }, (_, idx) => {
        const isHero = idx < 18;
        const depth = Math.random() * 0.85 + 0.15;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          radius: isHero ? Math.random() * 0.9 + 1.5 : Math.random() * 1.05 + 0.35,
          depth,
          vx: (Math.random() - 0.5) * 0.06 * depth,
          vy: (Math.random() - 0.5) * 0.04 * depth,
          color: spectralPalette[Math.floor(Math.random() * spectralPalette.length)],
          baseAlpha: isHero ? 0.92 : Math.random() * 0.65 + 0.25,
          phase: Math.random() * Math.PI * 2,
          twinkle: Math.random() * 0.03 + 0.008,
          isHero,
        };
      });
    };

    // 3. Realistic Meteors & Sparks
    const meteors = [];
    const sparks = [];

    const spawnMeteor = (isBolide = false) => {
      const fromTop = Math.random() > 0.3;
      const startX = fromTop ? Math.random() * width * 1.15 : width + 30;
      const startY = fromTop ? -25 : Math.random() * height * 0.42;
      const angle = Math.PI * 0.7 + (Math.random() - 0.5) * 0.24;
      const speed = isBolide ? Math.random() * 5 + 16 : Math.random() * 6 + 11;

      meteors.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: isBolide ? Math.random() * 100 + 210 : Math.random() * 75 + 105,
        width: isBolide ? 2.8 : Math.random() * 1.1 + 1.0,
        life: 0,
        maxLife: isBolide ? 72 : Math.random() * 30 + 40,
        isBolide,
        hue: isBolide
          ? '253, 224, 145'
          : Math.random() > 0.45
            ? '196, 232, 255'
            : '253, 212, 228',
      });
    };

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildFieldStars();
    };

    const handlePointerMove = (e) => {
      mouse.targetX = e.clientX / width - 0.5;
      mouse.targetY = e.clientY / height - 0.5;
    };

    handleResize();
    spawnMeteor(true);
    const earlyTimer = setTimeout(() => spawnMeteor(false), 650);

    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handlePointerMove);

    let galaxyRotation = 0;
    let frame = 0;

    const render = () => {
      frame += 1;
      galaxyRotation += 0.00055;
      mouse.x += (mouse.targetX - mouse.x) * 0.04;
      mouse.y += (mouse.targetY - mouse.y) * 0.04;

      // Crisp pitch-deep cosmic backdrop (no hazy fog!)
      const bg = ctx.createRadialGradient(
        width * 0.5,
        height * 0.49,
        10,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.8
      );
      bg.addColorStop(0, '#070b1f');
      bg.addColorStop(0.45, '#030512');
      bg.addColorStop(1, '#010207');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Draw Deep-Space Field Stars
      for (const s of fieldStars) {
        s.x = (s.x + s.vx + width) % width;
        s.y = (s.y + s.vy + height) % height;
        s.phase += s.twinkle;

        const px = (s.x - mouse.x * 22 * s.depth + width) % width;
        const py = (s.y - mouse.y * 16 * s.depth + height) % height;
        const alpha = Math.max(0.18, Math.min(1, s.baseAlpha + Math.sin(s.phase) * 0.28));

        if (s.isHero) {
          // Soft pinpoint corona + crisp 4-point diffraction flare
          const halo = ctx.createRadialGradient(px, py, 0, px, py, s.radius * 4.2);
          halo.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
          halo.addColorStop(0.3, `rgba(${s.color}, ${alpha * 0.45})`);
          halo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(px, py, s.radius * 4.2, 0, Math.PI * 2);
          ctx.fill();

          const spike = s.radius * 5.2;
          ctx.strokeStyle = `rgba(${s.color}, ${alpha * 0.55})`;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(px - spike, py);
          ctx.lineTo(px + spike, py);
          ctx.moveTo(px, py - spike);
          ctx.lineTo(px, py + spike);
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(${s.color}, ${alpha})`;
          ctx.fillRect(px, py, s.radius, s.radius);
        }
      }

      // Draw Rotating 3D Tilted Spiral Galaxy (centered behind the sky)
      const galCx = width * 0.5 - mouse.x * 16;
      const galCy = height * 0.49 - mouse.y * 12;
      const galRadius = Math.min(width, height) * 0.47;
      const tiltY = 0.46; // 3D perspective ellipse compression
      const diskRoll = -0.34; // Diagonal Andromeda tilt
      const cosRoll = Math.cos(diskRoll);
      const sinRoll = Math.sin(diskRoll);

      // Compact luminous galactic core glow (strictly local to core, not foggy across screen)
      const coreGlow = ctx.createRadialGradient(galCx, galCy, 0, galCx, galCy, galRadius * 0.34);
      coreGlow.addColorStop(0, 'rgba(255, 244, 210, 0.34)');
      coreGlow.addColorStop(0.28, 'rgba(251, 191, 36, 0.14)');
      coreGlow.addColorStop(0.65, 'rgba(99, 102, 241, 0.06)');
      coreGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(galCx, galCy, galRadius * 0.34, 0, Math.PI * 2);
      ctx.fill();

      // Render 2,200 crisp spiral galaxy star particles
      for (let i = 0; i < galaxyParticles.length; i++) {
        const p = galaxyParticles[i];
        p.twinklePhase += p.twinkleSpeed;

        const a = p.angle + galaxyRotation;
        const localX = Math.cos(a) * p.r * galRadius * 1.18;
        const localY = (Math.sin(a) * p.r * tiltY + p.zOffset) * galRadius;

        const screenX = galCx + localX * cosRoll - localY * sinRoll;
        const screenY = galCy + localX * sinRoll + localY * cosRoll;

        // Subtle front/back 3D depth shading
        const depthFactor = 0.78 + Math.sin(a) * 0.22;
        const alpha = Math.min(
          1,
          p.alpha * depthFactor * (0.85 + Math.sin(p.twinklePhase) * 0.15)
        );

        ctx.fillStyle = `rgba(${p.color}, ${alpha})`;
        if (p.size > 1.35) {
          ctx.beginPath();
          ctx.arc(screenX, screenY, p.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(screenX, screenY, p.size, p.size);
        }
      }

      // Periodic realistic meteors
      if (frame % 68 === 0 && Math.random() < 0.8) {
        spawnMeteor(Math.random() < 0.22);
      }

      // Draw crisp shooting meteors & sparks
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx;
        m.y += m.vy;
        m.life += 1;

        const progress = m.life / m.maxLife;
        const fade =
          progress < 0.15 ? progress / 0.15 : Math.max(0, 1 - (progress - 0.15) / 0.85);

        const speed = Math.hypot(m.vx, m.vy);
        const tailX = m.x - (m.vx / speed) * m.length;
        const tailY = m.y - (m.vy / speed) * m.length;

        const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 255, 255, ${fade})`);
        grad.addColorStop(0.2, `rgba(${m.hue}, ${fade * 0.9})`);
        grad.addColorStop(1, `rgba(${m.hue}, 0)`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = m.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        // Crisp incandescent meteor head
        const headGlow = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.width * 4.2);
        headGlow.addColorStop(0, `rgba(255, 255, 255, ${fade})`);
        headGlow.addColorStop(0.35, `rgba(${m.hue}, ${fade * 0.65})`);
        headGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = headGlow;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.width * 4.2, 0, Math.PI * 2);
        ctx.fill();

        if (Math.random() < (m.isBolide ? 0.88 : 0.45)) {
          sparks.push({
            x: m.x + (Math.random() - 0.5) * 2.5,
            y: m.y + (Math.random() - 0.5) * 2.5,
            vx: -m.vx * 0.1 + (Math.random() - 0.5) * 1.4,
            vy: -m.vy * 0.1 + (Math.random() - 0.5) * 1.4,
            life: 1,
            size: Math.random() * 1.5 + 0.5,
            hue: m.hue,
          });
        }

        if (m.life >= m.maxLife || m.x < -280 || m.y > height + 280) {
          meteors.splice(i, 1);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.life -= 0.048;
        if (sp.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(${sp.hue}, ${sp.life * 0.9})`;
        ctx.fillRect(sp.x, sp.y, sp.size, sp.size);
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      clearTimeout(earlyTimer);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full"
    />
  );
}

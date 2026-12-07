import { useEffect, useRef, useState } from 'react';
import {
  PARTY_PALETTE,
  createStars,
  drawFourPointStar,
  drawHeartShape,
  setupHiDPICanvas,
} from '../utils/particles';
import { shootingStarWishes } from '../data/messages';

export default function AmbientBackdrop({
  isMobile = false,
  reducedMotion = false,
  showMoon = false,
  enableShootingStars = true,
  hideForDrone = false,
  onStarWish,
}) {
  const canvasRef = useRef(null);
  const parallaxRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const [shootingStar, setShootingStar] = useState(null);
  const starTimerRef = useRef(null);
  const wishIdxRef = useRef(0);

  // Moving Canvas Aurora Wave Ribbons + Multi-Color Bokeh + Diamond Stars + Floating Hearts
  useEffect(() => {
    if (hideForDrone) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let animId = null;
    let isVisible = !document.hidden;
    let { width, height, ctx } = setupHiDPICanvas(canvas, isMobile ? 1.5 : 2);

    const starCount = reducedMotion ? 50 : isMobile ? 90 : 200;
    let stars = createStars(width, height, starCount).map((s, idx) => ({
      ...s,
      depth: 0.35 + (idx % 3) * 0.4,
      isFlare: idx % 12 === 0,
    }));

    const bokehCount = reducedMotion ? 0 : isMobile ? 8 : 18;
    let bokehOrbs = Array.from({ length: bokehCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 16 + Math.random() * 38,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.1 - Math.random() * 0.2,
      alpha: 0.04 + Math.random() * 0.065,
      color: PARTY_PALETTE[i % PARTY_PALETTE.length],
    }));

    const heartCount = reducedMotion ? 0 : isMobile ? 7 : 15;
    let hearts = Array.from({ length: heartCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: 0.24 + Math.random() * 0.34,
      vx: (Math.random() - 0.5) * 0.24,
      size: 6 + Math.random() * 8,
      alpha: 0.12 + Math.random() * 0.2,
      phase: Math.random() * Math.PI * 2,
      color: PARTY_PALETTE[i % PARTY_PALETTE.length],
    }));

    const handleResize = () => {
      const dims = setupHiDPICanvas(canvas, isMobile ? 1.5 : 2);
      width = dims.width;
      height = dims.height;
      ctx = dims.ctx;
      stars = createStars(width, height, starCount).map((s, idx) => ({
        ...s,
        depth: 0.35 + (idx % 3) * 0.4,
        isFlare: idx % 12 === 0,
      }));
    };

    const handlePointerMove = (e) => {
      if (isMobile || reducedMotion) return;
      const nx = (e.clientX / Math.max(1, width) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, height) - 0.5) * 2;
      parallaxRef.current.tx = nx * 18;
      parallaxRef.current.ty = ny * 14;
    };

    const handleVisibility = () => {
      isVisible = !document.hidden;
    };

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    let t = 0;
    // Soft spherical drifting nebula clouds — completely edge-free (zero horizontal banding lines)
    const drawNebulaCloud = (cx, cy, radius, colorInner, colorOuter, alpha) => {
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grad.addColorStop(0, colorInner);
      grad.addColorStop(0.45, colorOuter);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const constellationIndices = stars
      .map((_, idx) => idx)
      .filter((idx) => stars[idx].isFlare)
      .slice(0, 6);

    const render = () => {
      if (isVisible && ctx) {
        t += 0.016;
        const p = parallaxRef.current;
        p.x += (p.tx - p.x) * 0.05;
        p.y += (p.ty - p.y) * 0.05;

        ctx.clearRect(0, 0, width, height);

        // Drifting Edge-Free Multi-Hue Velvet Nebula Pools
        if (!reducedMotion) {
          const maxR = Math.max(width, height) * 0.42;
          drawNebulaCloud(
            width * 0.24 + Math.sin(t * 0.32) * 38,
            height * 0.28 + Math.cos(t * 0.26) * 28,
            maxR,
            'rgba(124, 224, 195, 0.28)',
            'rgba(58, 168, 155, 0.08)',
            0.22
          );
          drawNebulaCloud(
            width * 0.76 + Math.cos(t * 0.28) * 44,
            height * 0.66 + Math.sin(t * 0.24) * 32,
            maxR * 0.95,
            'rgba(242, 159, 158, 0.26)',
            'rgba(244, 156, 116, 0.08)',
            0.2
          );
          drawNebulaCloud(
            width * 0.52 + Math.sin(t * 0.22) * 30,
            height * 0.46 + Math.cos(t * 0.3) * 24,
            maxR * 0.78,
            'rgba(244, 206, 134, 0.22)',
            'rgba(244, 206, 134, 0.05)',
            0.16
          );
        }

        // Faint Sacred Geometry Constellation Threads connecting nearby flare stars
        if (constellationIndices.length >= 2) {
          ctx.save();
          ctx.strokeStyle = 'rgba(244, 206, 134, 0.09)';
          ctx.lineWidth = 0.75;
          for (let i = 0; i < constellationIndices.length - 1; i++) {
            const a = stars[constellationIndices[i]];
            const b = stars[constellationIndices[i + 1]];
            const ax = (a.x + p.x * a.depth + width) % width;
            const ay = (a.y + p.y * a.depth + height) % height;
            const bx = (b.x + p.x * b.depth + width) % width;
            const by = (b.y + p.y * b.depth + height) % height;
            if (Math.hypot(bx - ax, by - ay) < Math.min(width, height) * 0.45) {
              ctx.beginPath();
              ctx.moveTo(ax, ay);
              ctx.lineTo(bx, by);
              ctx.stroke();
            }
          }
          ctx.restore();
        }

        // Floating Luminous Atmospheric Bokeh Glows (radial soft edge — never gray hard discs)
        for (let i = 0; i < bokehOrbs.length; i++) {
          const b = bokehOrbs[i];
          b.x += b.vx;
          b.y += b.vy;
          if (b.y < -b.radius * 2) {
            b.y = height + b.radius * 2;
            b.x = Math.random() * width;
          }
          const bx = b.x + p.x * 0.4;
          const by = b.y + p.y * 0.4;
          const orbGrad = ctx.createRadialGradient(bx, by, 0, bx, by, b.radius);
          orbGrad.addColorStop(0, b.color);
          orbGrad.addColorStop(0.55, b.color);
          orbGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.globalAlpha = b.alpha * 0.42;
          ctx.fillStyle = orbGrad;
          ctx.beginPath();
          ctx.arc(bx, by, b.radius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Twinkling Prism Stars & Rotating Flares
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const alpha = reducedMotion
            ? s.baseAlpha
            : s.baseAlpha * (0.48 + 0.52 * Math.sin(t * s.twinkleSpeed + s.twinklePhase));
          const sx = (s.x + p.x * s.depth + width) % width;
          const sy = (s.y + p.y * s.depth + height) % height;

          ctx.globalAlpha = alpha;
          ctx.fillStyle = s.tint;
          if (s.isFlare) {
            drawFourPointStar(ctx, sx, sy, s.radius * 3.2, t * 0.3 + s.twinklePhase);
          } else {
            ctx.beginPath();
            ctx.arc(sx, sy, s.radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Drifting Colorful Heart Motes
        for (let i = 0; i < hearts.length; i++) {
          const h = hearts[i];
          h.y -= h.vy;
          h.x += h.vx + Math.sin(t * 0.9 + h.phase) * 0.22;
          if (h.y < -20) {
            h.y = height + 20;
            h.x = Math.random() * width;
          }
          ctx.globalAlpha = h.alpha;
          ctx.fillStyle = h.color;
          drawHeartShape(ctx, h.x + p.x * 0.8, h.y + p.y * 0.8, h.size);
        }
        ctx.globalAlpha = 1;
      }

      if (!reducedMotion) {
        animId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [hideForDrone, isMobile, reducedMotion]);

  // Interactive Shooting Stars
  useEffect(() => {
    if (!enableShootingStars || reducedMotion || hideForDrone) {
      setShootingStar(null);
      return undefined;
    }

    let cancelled = false;
    let rafId = null;

    const spawnStar = () => {
      if (cancelled) return;
      if (document.hidden) {
        starTimerRef.current = setTimeout(spawnStar, 2600);
        return;
      }
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const fromLeft = Math.random() > 0.35;
      const startX = fromLeft
        ? vw * (0.06 + Math.random() * 0.45)
        : vw * (0.55 + Math.random() * 0.35);
      const startY = vh * (0.1 + Math.random() * 0.24);
      const vx = fromLeft ? 3.1 : -3.1;
      const vy = 1.55;

      const startTime = performance.now();
      const duration = 3900;

      const step = (now) => {
        if (cancelled) return;
        const elapsed = now - startTime;
        if (elapsed > duration) {
          setShootingStar(null);
          starTimerRef.current = setTimeout(spawnStar, 4600 + Math.random() * 3800);
          return;
        }
        const progress = elapsed / 16.6;
        setShootingStar((prev) => {
          if (prev && prev.redirected) {
            const dt = (now - prev.redirectTime) / 16.6;
            const nx = prev.rx + prev.rvx * dt;
            const ny = prev.ry + prev.rvy * dt;
            if (ny < -60 || nx < -60 || nx > vw + 60) {
              return null;
            }
            return { ...prev, x: nx, y: ny };
          }
          return {
            x: startX + vx * progress,
            y: startY + vy * progress,
            vx,
            vy,
            redirected: false,
          };
        });
        rafId = requestAnimationFrame(step);
      };

      rafId = requestAnimationFrame(step);
    };

    starTimerRef.current = setTimeout(spawnStar, 1900);

    return () => {
      cancelled = true;
      if (starTimerRef.current) clearTimeout(starTimerRef.current);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [enableShootingStars, hideForDrone, reducedMotion]);

  const handleCatchStar = () => {
    if (!shootingStar || shootingStar.redirected) return;
    const wish = shootingStarWishes[wishIdxRef.current % shootingStarWishes.length];
    wishIdxRef.current += 1;

    setShootingStar((prev) =>
      prev
        ? {
          ...prev,
          redirected: true,
          redirectTime: performance.now(),
          rx: prev.x,
          ry: prev.y,
          rvx: -prev.vx * 1.45,
          rvy: -4.2,
        }
        : null
    );
    onStarWish?.(wish, { x: shootingStar.x, y: shootingStar.y });
  };

  if (hideForDrone) return null;

  return (
    <>
      <div className="ambient-backdrop" aria-hidden="true">
        <div className="aurora-layer">
          <div className="aurora-blob aurora-blob--cyan" />
          <div className="aurora-blob aurora-blob--magenta" />
          <div className="aurora-blob aurora-blob--gold" />
          <div className="aurora-blob aurora-blob--violet" />
        </div>

        <canvas
          ref={canvasRef}
          style={{ width: '100%', height: '100%', display: 'block', position: 'relative' }}
        />

        {showMoon && (
          <div className="crescent-moon-backdrop anim-float">
            <svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
              <defs>
                <radialGradient id="lunarAtmosphere" cx="48%" cy="48%" r="50%">
                  <stop offset="0%" stopColor="#FFF7DC" stopOpacity="0.28" />
                  <stop offset="42%" stopColor="#F4CE86" stopOpacity="0.11" />
                  <stop offset="76%" stopColor="#F4CE86" stopOpacity="0.02" />
                  <stop offset="100%" stopColor="#F4CE86" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="moonSurface" x1="28" y1="24" x2="88" y2="92" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFFDF8" />
                  <stop offset="52%" stopColor="#F8E2AF" />
                  <stop offset="100%" stopColor="#D7A75A" />
                </linearGradient>
                <mask id="crescentMoonMask">
                  <rect width="120" height="120" fill="black" />
                  <circle cx="56" cy="58" r="30" fill="white" />
                  <circle cx="71" cy="48" r="25" fill="black" />
                </mask>
              </defs>

              <circle cx="56" cy="58" r="56" fill="url(#lunarAtmosphere)" />

              <g mask="url(#crescentMoonMask)">
                <circle cx="56" cy="58" r="30" fill="url(#moonSurface)" />
                <circle cx="43" cy="50" r="5.5" fill="#B8873D" opacity="0.14" />
                <circle cx="38" cy="67" r="4" fill="#B8873D" opacity="0.12" />
                <circle cx="49" cy="76" r="3.2" fill="#B8873D" opacity="0.11" />
                <circle cx="54" cy="37" r="2.8" fill="#FFFDF8" opacity="0.25" />
              </g>

              <path d="M84 30l1.4 3.4 3.4 1.4-3.4 1.4-1.4 3.4-1.4-3.4-3.4-1.4 3.4-1.4Z" fill="#FFF8E8" opacity="0.88" />
              <path d="M93 52l0.9 2.2 2.2 0.9-2.2 0.9-0.9 2.2-0.9-2.2-2.2-0.9 2.2-0.9Z" fill="#F4CE86" opacity="0.72" />
              <circle cx="74" cy="24" r="1.2" fill="#FFF8F0" opacity="0.75" />
            </svg>
          </div>
        )}
      </div>

      {shootingStar && (
        <button
          type="button"
          className="shooting-star-btn"
          style={{
            left: `${shootingStar.x - 27}px`,
            top: `${shootingStar.y - 27}px`,
          }}
          onClick={handleCatchStar}
          aria-label="Tap the shooting star to reveal a hidden birthday wish"
          title="Catch the shooting star ✨"
        >
          <svg
            width="60"
            height="60"
            viewBox="0 0 60 60"
            aria-hidden="true"
            style={{ overflow: 'visible' }}
          >
            <defs>
              <linearGradient id="starTailGrad" x1="30" y1="30" x2="4" y2="12" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFF8F0" />
                <stop offset="48%" stopColor="#F4CE86" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#F29F9E" stopOpacity="0" />
              </linearGradient>
            </defs>
            <line
              x1="30"
              y1="30"
              x2={shootingStar.redirected ? 12 : 4}
              y2={shootingStar.redirected ? 50 : 12}
              stroke="url(#starTailGrad)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="30" cy="30" r="9" fill="#F4CE86" opacity="0.24" />
            <path
              d="M30 18l2.6 7.8L40 29l-7.4 2.6L30 40l-2.6-8.4L20 29l7.4-3.2L30 18Z"
              fill={shootingStar.redirected ? '#F29F9E' : '#FFF8F0'}
            />
          </svg>
        </button>
      )}
    </>
  );
}

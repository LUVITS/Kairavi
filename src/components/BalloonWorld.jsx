import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { birthdayConfig } from '../data/birthdayConfig';
import { balloonSurprises } from '../data/balloonSurprises';
import {
  GOLD_PALETTE,
  PARTY_PALETTE,
  createConfettiBurst,
  createHeartBurst,
  drawFourPointStar,
  drawHeartShape,
  setupHiDPICanvas,
} from '../utils/particles';
import Balloon from './Balloon';
import PhotoReveal from './PhotoReveal';

const BALLOON_BLUEPRINTS = [
  { id: 'balloon-01', num: 1, type: 'heart', color: 'coral', style: 'heart', xPct: 26, yPct: 16, mobileX: 24, mobileY: 6, size: 112 },
  { id: 'balloon-02', num: 2, type: 'golden', color: 'gold', style: 'metallic', xPct: 50, yPct: 9, mobileX: 50, mobileY: 38, size: 118 },
  { id: 'balloon-03', num: 3, type: 'secret', color: 'cyan', style: 'metallic', xPct: 74, yPct: 16, mobileX: 76, mobileY: 6, size: 108 },
  { id: 'balloon-04', num: 4, type: 'memory', color: 'pink', style: 'gloss', xPct: 14, yPct: 57, mobileX: 4, mobileY: 40, size: 108 },
  { id: 'balloon-05', num: 5, type: 'mystery', color: 'ivory', style: 'glitter', xPct: 38, yPct: 62, mobileX: 25, mobileY: 71, size: 110 },
  { id: 'balloon-06', num: 6, type: 'heart', color: 'plum', style: 'heart', xPct: 62, yPct: 62, mobileX: 96, mobileY: 40, size: 112 },
  { id: 'balloon-07', num: 7, type: 'memory', color: 'champagne', style: 'stars', xPct: 86, yPct: 57, mobileX: 75, mobileY: 71, size: 108 },
];

export default function BalloonWorld({
  isMobile = false,
  reducedMotion = false,
  onPopSound,
  onMagicSound,
  onGoldenSound,
  onContinueNext,
}) {
  const { balloonWorld } = birthdayConfig;
  const sceneRef = useRef(null);
  const stageRef = useRef(null);
  const fxCanvasRef = useRef(null);
  const balloonRefs = useRef({});
  const burstParticlesRef = useRef([]);
  const heartParticlesRef = useRef([]);
  const hoveredIdRef = useRef(null);
  const floatClockRef = useRef({});
  const hoverRateRef = useRef({});

  const [poppedIds, setPoppedIds] = useState([]);
  const [poppingIds, setPoppingIds] = useState([]);
  const [activeReveal, setActiveReveal] = useState(null);
  const autoAdvanceTimerRef = useRef(null);
  const onContinueNextRef = useRef(onContinueNext);
  onContinueNextRef.current = onContinueNext;

  const handleHoverChange = useCallback((id, isHovered) => {
    if (isHovered) {
      hoveredIdRef.current = id;
    } else if (hoveredIdRef.current === id) {
      hoveredIdRef.current = null;
    }
  }, []);

  const balloons = useMemo(
    () =>
      BALLOON_BLUEPRINTS.map((b, i) => ({
        ...b,
        size: isMobile ? Math.round(b.size * 0.68) : b.size,
        xPct: isMobile ? b.mobileX : b.xPct,
        yPct: isMobile ? b.mobileY : b.yPct,
        speed: 0.44 + (i % 3) * 0.08,
        phase: i * 1.17,
        ampX: isMobile ? 2 : 3.2,
        ampY: isMobile ? 3.5 : 4.8,
      })),
    [isMobile]
  );

  // Entrance GSAP choreography
  useEffect(() => {
    if (!sceneRef.current || reducedMotion) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.balloon-header > *', {
        y: 22,
        opacity: 0,
        duration: 0.65,
        stagger: 0.1,
        ease: 'power3.out',
      });
    }, sceneRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  // Calm, steady floating motion that pauses smoothly under hover/focus with zero jitter or dodge
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;

    let animId = null;

    const positionBalloons = (stepDelta = 0) => {
      const rect = stage.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;

      for (let i = 0; i < balloons.length; i++) {
        const b = balloons[i];
        const el = balloonRefs.current[b.id];
        if (!el) continue;

        const isHovered = hoveredIdRef.current === b.id;
        const currentRate = hoverRateRef.current[b.id] ?? 1;
        const targetRate = isHovered ? 0 : 1;
        const nextRate =
          targetRate === 0 && currentRate < 0.02
            ? 0
            : currentRate + (targetRate - currentRate) * 0.22;
        hoverRateRef.current[b.id] = nextRate;

        const prevClock = floatClockRef.current[b.id] ?? 0;
        const nextClock = prevClock + stepDelta * nextRate;
        floatClockRef.current[b.id] = nextClock;

        const padX = isMobile ? 12 : 32;
        const padY = isMobile ? 12 : 20;
        const usableW = Math.max(200, w - b.size - padX * 2);
        const usableH = Math.max(240, h - b.size * 1.45 - padY * 2);
        const baseX = padX + (b.xPct / 100) * usableW;
        const baseY = padY + (b.yPct / 100) * usableH;

        const dx = reducedMotion
          ? 0
          : Math.sin(nextClock * 0.78 * b.speed + b.phase) * b.ampX;
        const dy = reducedMotion
          ? 0
          : Math.cos(nextClock * 0.92 * b.speed + b.phase) * b.ampY;
        const rot = reducedMotion
          ? 0
          : Math.sin(nextClock * 0.68 * b.speed + b.phase) * 2.2;

        el.style.transform = `translate3d(${baseX + dx}px, ${baseY + dy}px, 0) rotate(${rot}deg)`;
      }
    };

    const tick = () => {
      if (!document.hidden) {
        positionBalloons(0.016);
      }
      if (!reducedMotion) {
        animId = requestAnimationFrame(tick);
      }
    };

    positionBalloons(0);
    if (!reducedMotion) {
      animId = requestAnimationFrame(tick);
    }

    const handleResize = () => positionBalloons(0);
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [balloons, isMobile, reducedMotion, poppedIds.length]);

  // Ambient rising fairy-dust + burst particles + hearts on Sky Canvas
  useEffect(() => {
    const canvas = fxCanvasRef.current;
    if (!canvas) return undefined;

    let { width, height, ctx } = setupHiDPICanvas(canvas, isMobile ? 1.5 : 2);
    let animId = null;

    const dust = reducedMotion
      ? []
      : Array.from({ length: isMobile ? 16 : 34 }, (_, i) => ({
          x: Math.random() * width,
          y: Math.random() * height,
          vy: -(0.28 + Math.random() * 0.45),
          size: 2.5 + Math.random() * 4,
          phase: Math.random() * Math.PI * 2,
          color: PARTY_PALETTE[i % PARTY_PALETTE.length],
        }));

    const handleResize = () => {
      const dims = setupHiDPICanvas(canvas, isMobile ? 1.5 : 2);
      width = dims.width;
      height = dims.height;
      ctx = dims.ctx;
    };
    window.addEventListener('resize', handleResize, { passive: true });

    let t = 0;
    const renderFx = () => {
      if (!document.hidden && ctx) {
        t += 0.025;
        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < dust.length; i++) {
          const d = dust[i];
          d.y += d.vy;
          d.x += Math.sin(t + d.phase) * 0.25;
          if (d.y < -16) {
            d.y = height + 16;
            d.x = Math.random() * width;
          }
          ctx.globalAlpha = 0.22 + 0.35 * Math.abs(Math.sin(t + d.phase));
          ctx.fillStyle = d.color;
          drawFourPointStar(ctx, d.x, d.y, d.size, t * 0.4 + d.phase);
        }

        const confetti = burstParticlesRef.current;
        for (let i = confetti.length - 1; i >= 0; i--) {
          const p = confetti[i];
          p.vx *= p.drag;
          p.vy = p.vy * p.drag + p.gravity;
          p.x += p.vx;
          p.y += p.vy;
          p.rotation += p.vr;
          p.alpha -= p.decay;
          if (p.alpha <= 0) {
            confetti.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          if (p.isRibbon) {
            ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        const hearts = heartParticlesRef.current;
        for (let i = hearts.length - 1; i >= 0; i--) {
          const h = hearts[i];
          h.x += h.vx + Math.sin(performance.now() * 0.005 + h.wobble) * 0.45;
          h.y += h.vy;
          h.vy += 0.025;
          h.alpha -= h.decay;
          if (h.alpha <= 0) {
            hearts.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = h.alpha;
          ctx.fillStyle = h.color;
          drawHeartShape(ctx, h.x, h.y, h.size);
        }
        ctx.globalAlpha = 1;
      }

      animId = requestAnimationFrame(renderFx);
    };

    animId = requestAnimationFrame(renderFx);
    return () => {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [isMobile, reducedMotion]);

  const spawnBurstAtClientCoords = useCallback(
    (clientX, clientY, type) => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      if (type === 'golden') {
        burstParticlesRef.current.push(
          ...createConfettiBurst(x, y, isMobile ? 64 : 110, GOLD_PALETTE),
          ...createConfettiBurst(rect.width * 0.3, rect.height * 0.35, isMobile ? 28 : 48, GOLD_PALETTE),
          ...createConfettiBurst(rect.width * 0.7, rect.height * 0.4, isMobile ? 28 : 48, GOLD_PALETTE)
        );
      } else if (type === 'heart') {
        heartParticlesRef.current.push(...createHeartBurst(x, y, isMobile ? 16 : 28));
        burstParticlesRef.current.push(...createConfettiBurst(x, y, isMobile ? 22 : 34, PARTY_PALETTE));
      } else {
        burstParticlesRef.current.push(...createConfettiBurst(x, y, isMobile ? 28 : 48, PARTY_PALETTE));
      }
    },
    [isMobile]
  );

  const handlePopBalloon = (balloon, coords) => {
    if (poppedIds.includes(balloon.id) || poppingIds.includes(balloon.id)) return;

    setPoppingIds((prev) => [...prev, balloon.id]);
    onPopSound?.(balloon.type === 'golden' ? 0.85 : 1 + (Math.random() - 0.5) * 0.16);
    spawnBurstAtClientCoords(coords.clientX, coords.clientY, balloon.type);

    setTimeout(() => {
      setPoppedIds((prev) => (prev.includes(balloon.id) ? prev : [...prev, balloon.id]));
      setPoppingIds((prev) => prev.filter((id) => id !== balloon.id));

      const surprise =
        balloonSurprises.find((s) => s.number === balloon.num) ||
        balloonSurprises[0];

      if (balloon.type === 'golden') {
        onGoldenSound?.();
      } else {
        onMagicSound?.();
      }

      if (surprise.variant === 'note' && surprise.note) {
        setActiveReveal({
          variant: 'note',
          badge: surprise.badge,
          note: surprise.note,
          subtext: '',
        });
      } else {
        setActiveReveal({
          variant:
            balloon.type === 'golden'
              ? 'golden'
              : balloon.type === 'heart'
                ? 'heart-photo'
                : 'photo',
          badge: surprise.badge,
          title: surprise.title,
          subtext: surprise.subtext,
          photo: {
            id: surprise.id,
            image: surprise.image,
            caption: surprise.title,
            date: surprise.badge,
            objectPosition: surprise.objectPosition || 'center center',
          },
        });
      }
    }, 220);
  };

  const allPopped = poppedIds.length >= balloons.length;

  // Automatically transition cleanly to Make a Wish once all 7 balloons are popped & the 7th surprise closes
  useEffect(() => {
    if (!allPopped || activeReveal) return undefined;
    autoAdvanceTimerRef.current = setTimeout(() => {
      onContinueNextRef.current?.();
    }, 650);
    return () => {
      if (autoAdvanceTimerRef.current) {
        clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
    };
  }, [allPopped, activeReveal]);

  return (
    <section ref={sceneRef} className="balloon-scene" aria-labelledby="balloon-world-heading">
      <header className="balloon-header">
        <div>
          <span className="eyebrow">Interactive Sky</span>
          <h1 id="balloon-world-heading" className="section-heading">
            {balloonWorld.heading}
          </h1>
          <p className="section-subtitle" style={{ marginTop: '0.35rem' }}>
            {isMobile ? balloonWorld.mobileSubheading : balloonWorld.subheading}
          </p>
        </div>

        <div className="balloon-header-actions">
          <div className="balloon-counter-pill glass-pill" aria-live="polite">
            <span>Surprises Unlocked:</span>
            <strong>
              {poppedIds.length} / {balloons.length}
            </strong>
          </div>
        </div>
      </header>

      <div
        ref={stageRef}
        className="balloon-sky-stage"
      >
        <div className="sky-mist" aria-hidden="true" />
        <canvas ref={fxCanvasRef} className="balloon-sky-canvas" aria-hidden="true" />

        {balloons.map((b) => {
          if (poppedIds.includes(b.id)) return null;
          return (
            <Balloon
              key={b.id}
              ref={(el) => {
                if (el) balloonRefs.current[b.id] = el;
              }}
              balloon={b}
              isPopping={poppingIds.includes(b.id)}
              onPop={handlePopBalloon}
              onHoverChange={handleHoverChange}
            />
          );
        })}
      </div>

      <PhotoReveal
        reveal={activeReveal}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        onClose={() => setActiveReveal(null)}
      />
    </section>
  );
}

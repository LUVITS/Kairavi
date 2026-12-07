import { useEffect, useRef } from 'react';
import {
  PARTY_PALETTE,
  drawFourPointStar,
  setupHiDPICanvas,
} from '../utils/particles';

export default function MagicWandCursor({
  isMobile = false,
  reducedMotion = false,
  burstSignal = null,
}) {
  const canvasRef = useRef(null);
  const sparksRef = useRef([]);
  const pointerRef = useRef({ x: -100, y: -100, active: false });

  useEffect(() => {
    if (!burstSignal || reducedMotion) return;
    const count = isMobile ? 12 : 20;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 3.4;
      sparksRef.current.push({
        x: burstSignal.x,
        y: burstSignal.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 0.6,
        size: 4 + Math.random() * 5,
        alpha: 1,
        decay: 0.022 + Math.random() * 0.015,
        rot: Math.random() * Math.PI,
        color: PARTY_PALETTE[i % PARTY_PALETTE.length],
      });
    }
  }, [burstSignal, isMobile, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let { width, height, ctx } = setupHiDPICanvas(canvas, isMobile ? 1.5 : 2);
    let animId = null;
    let lastEmit = 0;

    const addSparkle = (x, y, count = 2) => {
      const maxSparks = isMobile ? 48 : 95;
      if (sparksRef.current.length > maxSparks) return;
      for (let i = 0; i < count; i++) {
        sparksRef.current.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 1.1,
          vy: -0.4 - Math.random() * 0.9,
          size: 3 + Math.random() * 4.5,
          alpha: 0.92,
          decay: 0.026 + Math.random() * 0.018,
          rot: Math.random() * Math.PI,
          color: PARTY_PALETTE[Math.floor(Math.random() * PARTY_PALETTE.length)],
        });
      }
    };

    const onPointerMove = (e) => {
      pointerRef.current = { x: e.clientX, y: e.clientY, active: e.pointerType === 'mouse' };
      const now = performance.now();
      if (now - lastEmit > (isMobile ? 48 : 26)) {
        lastEmit = now;
        addSparkle(e.clientX, e.clientY, isMobile ? 1 : 2);
      }
    };

    const onPointerDown = (e) => {
      pointerRef.current = {
        x: e.clientX,
        y: e.clientY,
        active: e.pointerType === 'mouse',
      };
      addSparkle(e.clientX, e.clientY, isMobile ? 6 : 8);
    };

    const onResize = () => {
      const dims = setupHiDPICanvas(canvas, isMobile ? 1.5 : 2);
      width = dims.width;
      height = dims.height;
      ctx = dims.ctx;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    const tick = () => {
      if (!document.hidden && ctx) {
        ctx.clearRect(0, 0, width, height);

        const list = sparksRef.current;
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];
          p.x += p.vx;
          p.y += p.vy;
          p.rot += 0.04;
          p.alpha -= p.decay;
          if (p.alpha <= 0) {
            list.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          drawFourPointStar(ctx, p.x, p.y, p.size, p.rot);
        }

        // Subtle glowing wand star tip on desktop mouse hover
        if (!isMobile && pointerRef.current.active && pointerRef.current.x > 0) {
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = '#F4CE86';
          drawFourPointStar(ctx, pointerRef.current.x, pointerRef.current.y, 7.5, performance.now() * 0.002);
        }
        ctx.globalAlpha = 1;
      }
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);

    return () => {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);
    };
  }, [isMobile, reducedMotion]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 35,
      }}
    />
  );
}

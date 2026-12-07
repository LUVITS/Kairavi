import { useEffect, useRef } from 'react';
import {
  GOLD_PALETTE,
  PARTY_PALETTE,
  createConfettiBurst,
  createFireworkBurst,
  createHeartBurst,
  drawHeartShape,
  setupHiDPICanvas,
} from '../utils/particles';

function createHeartFireworkSparks(cx, cy, count = 46) {
  const sparks = [];
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = -(
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t)
    );
    sparks.push({
      x: cx,
      y: cy,
      prevX: cx,
      prevY: cy,
      vx: hx * 0.28,
      vy: hy * 0.28,
      gravity: 0.032,
      drag: 0.966,
      alpha: 1,
      decay: 0.009 + Math.random() * 0.007,
      color: i % 2 === 0 ? '#F29F9E' : '#F4CE86',
      size: 2.5,
    });
  }
  return sparks;
}

export default function Fireworks({
  isMobile = false,
  reducedMotion = false,
  onFireworkSound,
}) {
  const canvasRef = useRef(null);
  const soundRef = useRef(onFireworkSound);
  soundRef.current = onFireworkSound;
  const stateRef = useRef({ shells: [], sparks: [], confetti: [], hearts: [], flashes: [] });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let { width, height, ctx } = setupHiDPICanvas(canvas, isMobile ? 1.5 : 2);
    let animId = null;

    const { shells, sparks, confetti, hearts, flashes } = stateRef.current;

    const spawnExplosion = (bx, by, isHeart, baseColor) => {
      flashes.push({
        x: bx,
        y: by,
        radius: isMobile ? 48 : 76,
        alpha: 0.72,
        color: baseColor || '#F4CE86',
      });
      if (isHeart) {
        sparks.push(...createHeartFireworkSparks(bx, by, isMobile ? 32 : 48));
      } else {
        sparks.push(
          ...createFireworkBurst(
            bx,
            by,
            [...PARTY_PALETTE, ...GOLD_PALETTE],
            isMobile ? 52 : 84
          )
        );
      }
      confetti.push(
        ...createConfettiBurst(bx, by, isMobile ? 14 : 26, GOLD_PALETTE)
      );
      soundRef.current?.();
    };

    // Aim automatic fireworks across visible left/right open sky flanks & upper sky crown
    const pickOpenSkyTarget = () => {
      if (isMobile) {
        return {
          xFrac: 0.14 + Math.random() * 0.72,
          yFrac: 0.11 + Math.random() * 0.16,
        };
      }
      const lane = Math.random();
      if (lane < 0.42) {
        return {
          xFrac: 0.08 + Math.random() * 0.16,
          yFrac: 0.18 + Math.random() * 0.34,
        };
      }
      if (lane < 0.84) {
        return {
          xFrac: 0.76 + Math.random() * 0.16,
          yFrac: 0.18 + Math.random() * 0.34,
        };
      }
      return {
        xFrac: 0.3 + Math.random() * 0.4,
        yFrac: 0.08 + Math.random() * 0.1,
      };
    };

    const launchShell = (isHeart = false, fixedXFrac = null, fixedYFrac = null) => {
      const target = pickOpenSkyTarget();
      const txFrac = fixedXFrac ?? target.xFrac;
      const tyFrac = fixedYFrac ?? target.yFrac;
      const targetX = width * txFrac;
      const targetY = height * tyFrac;
      const startX = width * (txFrac + (Math.random() - 0.5) * 0.06);
      const startY = height + 8;
      const frames = 28 + Math.random() * 12;
      const gravity = 0.06;
      const vx = (targetX - startX) / frames;
      const vy = (targetY - startY - 0.5 * gravity * frames * frames) / frames;

      shells.push({
        x: startX,
        y: startY,
        prevX: startX,
        prevY: startY,
        vx,
        vy,
        gravity,
        targetY,
        color: PARTY_PALETTE[Math.floor(Math.random() * PARTY_PALETTE.length)],
        isHeart,
      });
    };

    // Immediate opening automatic bursts in open sky flanks + rapid climbing rockets
    spawnExplosion(
      width * (isMobile ? 0.24 : 0.15),
      height * (isMobile ? 0.18 : 0.28),
      false,
      '#F4CE86'
    );
    const waveOneTimer = setTimeout(() => {
      spawnExplosion(
        width * (isMobile ? 0.76 : 0.85),
        height * (isMobile ? 0.16 : 0.26),
        true,
        '#F29F9E'
      );
    }, 260);
    const waveTwoTimer = setTimeout(() => {
      launchShell(false, isMobile ? 0.5 : 0.18, isMobile ? 0.14 : 0.42);
      launchShell(true, isMobile ? 0.28 : 0.82, isMobile ? 0.2 : 0.4);
    }, 520);

    const launchInterval = setInterval(() => {
      if (document.hidden) return;
      if (shells.length < (isMobile ? 3 : 5)) {
        const alternateHeart = Math.random() > 0.58;
        if (isMobile) {
          launchShell(alternateHeart);
        } else {
          launchShell(alternateHeart, 0.08 + Math.random() * 0.16, 0.16 + Math.random() * 0.34);
          if (shells.length < 4 && Math.random() > 0.35) {
            launchShell(!alternateHeart, 0.76 + Math.random() * 0.16, 0.16 + Math.random() * 0.34);
          }
        }
      }
      if (hearts.length < (isMobile ? 6 : 12)) {
        hearts.push(
          ...createHeartBurst(width * (0.12 + Math.random() * 0.76), height * 0.9, 1)
        );
      }
    }, isMobile ? 1150 : 950);

    const onResize = () => {
      const dims = setupHiDPICanvas(canvas, isMobile ? 1.5 : 2);
      width = dims.width;
      height = dims.height;
      ctx = dims.ctx;
    };
    window.addEventListener('resize', onResize, { passive: true });

    const loop = () => {
      if (!document.hidden && ctx) {
        ctx.clearRect(0, 0, width, height);

        // Soft additive aerial bloom flashes at burst apexes
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = flashes.length - 1; i >= 0; i--) {
          const fl = flashes[i];
          const grad = ctx.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, fl.radius);
          grad.addColorStop(0, `rgba(255, 248, 226, ${fl.alpha})`);
          grad.addColorStop(0.45, `rgba(244, 206, 134, ${fl.alpha * 0.45})`);
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(fl.x, fl.y, fl.radius, 0, Math.PI * 2);
          ctx.fill();
          fl.radius += 2.4;
          fl.alpha -= 0.045;
          if (fl.alpha <= 0) flashes.splice(i, 1);
        }

        // Climbing rockets with bright comet trails
        for (let i = shells.length - 1; i >= 0; i--) {
          const sh = shells[i];
          sh.prevX = sh.x;
          sh.prevY = sh.y;
          sh.x += sh.vx;
          sh.y += sh.vy;
          sh.vy += sh.gravity;

          ctx.strokeStyle = sh.color;
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sh.prevX, sh.prevY);
          ctx.lineTo(sh.x, sh.y);
          ctx.stroke();

          ctx.fillStyle = '#FFF8F0';
          ctx.beginPath();
          ctx.arc(sh.x, sh.y, 2.8, 0, Math.PI * 2);
          ctx.fill();

          if (sh.y <= sh.targetY || sh.vy >= 0.4) {
            spawnExplosion(sh.x, sh.y, sh.isHeart, sh.color);
            shells.splice(i, 1);
          }
        }

        // Glowing burst trails
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.prevX = sp.x;
          sp.prevY = sp.y;
          sp.vx *= sp.drag;
          sp.vy = sp.vy * sp.drag + sp.gravity;
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.alpha -= sp.decay;
          if (sp.alpha <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = sp.alpha;
          ctx.strokeStyle = sp.color;
          ctx.lineWidth = sp.size;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sp.prevX, sp.prevY);
          ctx.lineTo(sp.x, sp.y);
          ctx.stroke();
        }
        ctx.restore();

        for (let i = confetti.length - 1; i >= 0; i--) {
          const c = confetti[i];
          c.vx *= c.drag;
          c.vy = c.vy * c.drag + c.gravity * 0.65;
          c.x += c.vx;
          c.y += c.vy;
          c.rotation += c.vr;
          c.alpha -= c.decay * 0.72;
          if (c.alpha <= 0) {
            confetti.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = c.alpha;
          ctx.translate(c.x, c.y);
          ctx.rotate(c.rotation);
          ctx.fillStyle = c.color;
          ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
          ctx.restore();
        }

        for (let i = hearts.length - 1; i >= 0; i--) {
          const h = hearts[i];
          h.x += h.vx * 0.5 + Math.sin(performance.now() * 0.003 + h.wobble) * 0.35;
          h.y -= Math.abs(h.vy) * 0.55 + 0.35;
          h.alpha -= h.decay * 0.55;
          if (h.alpha <= 0) {
            hearts.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = h.alpha * 0.85;
          ctx.fillStyle = h.color;
          drawHeartShape(ctx, h.x, h.y, h.size);
        }

        ctx.globalAlpha = 1;
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      clearInterval(launchInterval);
      clearTimeout(waveOneTimer);
      clearTimeout(waveTwoTimer);
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
    };
  }, [isMobile, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className="finale-fireworks-canvas"
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 5,
      }}
    />
  );
}

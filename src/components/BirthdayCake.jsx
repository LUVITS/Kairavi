import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { birthdayConfig } from '../data/birthdayConfig';
import {
  GOLD_PALETTE,
  PARTY_PALETTE,
  createConfettiBurst,
  drawFourPointStar,
  setupHiDPICanvas,
} from '../utils/particles';
import CandleBlower from './CandleBlower';

export default function BirthdayCake({
  isMobile = false,
  reducedMotion = false,
  onBlowSound,
  onContinueNext,
}) {
  const { cake } = birthdayConfig;
  const candleCount = cake.candleCount || 5;

  // Per-candle states: 'lit' | 'gusting' | 'ember' | 'out'
  const [candleStates, setCandleStates] = useState(() =>
    Array.from({ length: candleCount }, () => 'lit')
  );
  const [swipeIntensity, setSwipeIntensity] = useState(0);
  const [isBlowingOut, setIsBlowingOut] = useState(false);
  const [extinguished, setExtinguished] = useState(false);

  const stageRef = useRef(null);
  const fxCanvasRef = useRef(null);
  const windGustsRef = useRef([]);
  const smokePlumesRef = useRef([]);
  const confettiRef = useRef([]);
  const sparksRef = useRef([]);
  const timersRef = useRef([]);
  const swipeTrackRef = useRef({ active: false, lastX: 0, distance: 0 });

  const clearBlowTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearBlowTimers(), [clearBlowTimers]);

  // Entrance GSAP choreography
  useEffect(() => {
    if (!stageRef.current || reducedMotion) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.cake-entrance', {
        y: 26,
        opacity: 0,
        scale: 0.95,
        duration: 0.78,
        stagger: 0.12,
        ease: 'power3.out',
        clearProps: 'transform',
      });
    }, stageRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  const spawnCandleSmokePlume = useCallback((cx, cy, idx) => {
    // Seed a continuous curling ribbon of smoke + soft mist puffs for this wick
    for (let s = 0; s < 16; s++) {
      smokePlumesRef.current.push({
        x: cx + (Math.random() - 0.5) * 3,
        y: cy - s * 1.4,
        vx: 0.25 + (Math.random() - 0.5) * 0.22,
        vy: -(0.65 + Math.random() * 0.65),
        radius: 2.2 + s * 0.36,
        alpha: Math.max(0.06, 0.34 - s * 0.015),
        decay: 0.0028 + Math.random() * 0.0018,
        phase: idx * 1.3 + s * 0.45,
        delayFrames: s * 3,
      });
    }
    // Tiny rising incandescent spark from the extinguished wick
    for (let k = 0; k < 5; k++) {
      sparksRef.current.push({
        x: cx + (Math.random() - 0.5) * 4,
        y: cy,
        vx: 0.9 + Math.random() * 1.8,
        vy: -(1.2 + Math.random() * 1.4),
        size: 1.8 + Math.random() * 2.2,
        alpha: 0.95,
        color: k % 2 === 0 ? '#FFE29A' : '#FF8E53',
      });
    }
  }, []);

  const extinguishAllCandles = useCallback(() => {
    if (extinguished || isBlowingOut) return;
    setIsBlowingOut(true);
    setSwipeIntensity(0);
    onBlowSound?.();

    const canvas = fxCanvasRef.current;
    const rect = canvas ? canvas.getBoundingClientRect() : { width: 410, height: 320 };

    if (reducedMotion) {
      setCandleStates(Array.from({ length: candleCount }, () => 'out'));
      setIsBlowingOut(false);
      setExtinguished(true);
      return;
    }

    // Spawn directional wind-gust ribbons sweeping across the candle flames
    for (let w = 0; w < 6; w++) {
      windGustsRef.current.push({
        x: rect.width * (0.04 + w * 0.04),
        y: rect.height * (0.12 + (w % 3) * 0.045),
        vx: 9.5 + Math.random() * 4.5,
        vy: -0.2 + (Math.random() - 0.5) * 0.6,
        len: 48 + Math.random() * 44,
        alpha: 0.42,
        phase: w * 0.8,
      });
    }

    // Sequential left-to-right wind extinguish across the curved candle row
    const candleCoords = [
      { xFrac: 0.3553, yFrac: 0.1529 },
      { xFrac: 0.4276, yFrac: 0.1637 },
      { xFrac: 0.5, yFrac: 0.1691 },
      { xFrac: 0.5724, yFrac: 0.1637 },
      { xFrac: 0.6447, yFrac: 0.1529 },
    ];
    const svgH = rect.width * (278 / 380);
    const cakeTopInCanvas = rect.height - svgH;
    for (let i = 0; i < candleCount; i++) {
      const coord = candleCoords[i] || { xFrac: 0.3553 + (i / Math.max(1, candleCount - 1)) * 0.2894, yFrac: 0.16 };
      const gustDelay = i * 85;
      const tGust = setTimeout(() => {
        setCandleStates((prev) => {
          const next = [...prev];
          next[i] = 'gusting';
          return next;
        });

        const cx = rect.width * coord.xFrac;
        const cy = cakeTopInCanvas + svgH * coord.yFrac - 52;

        const tEmber = setTimeout(() => {
          setCandleStates((prev) => {
            const next = [...prev];
            next[i] = 'ember';
            return next;
          });
          spawnCandleSmokePlume(cx, cy, i);
        }, 230);
        timersRef.current.push(tEmber);

        const tCool = setTimeout(() => {
          setCandleStates((prev) => {
            const next = [...prev];
            next[i] = 'out';
            return next;
          });
        }, 1650);
        timersRef.current.push(tCool);
      }, gustDelay);
      timersRef.current.push(tGust);
    }

    const totalGustMs = (candleCount - 1) * 85 + 420;
    const tFinish = setTimeout(() => {
      setIsBlowingOut(false);
      setExtinguished(true);
      if (canvas) {
        confettiRef.current.push(
          ...createConfettiBurst(
            rect.width * 0.5,
            rect.height * 0.34,
            isMobile ? 48 : 84,
            [...GOLD_PALETTE, ...PARTY_PALETTE]
          )
        );
      }
    }, totalGustMs);
    timersRef.current.push(tFinish);
  }, [candleCount, extinguished, isBlowingOut, isMobile, onBlowSound, reducedMotion, spawnCandleSmokePlume]);

  // Canvas loop: glowing embers + directional wind streaks + curling candle smoke + celebration confetti
  useEffect(() => {
    const canvas = fxCanvasRef.current;
    if (!canvas) return undefined;

    let { width, height, ctx } = setupHiDPICanvas(canvas, isMobile ? 1.5 : 2);
    let animId = null;

    const onResize = () => {
      const dims = setupHiDPICanvas(canvas, isMobile ? 1.5 : 2);
      width = dims.width;
      height = dims.height;
      ctx = dims.ctx;
    };
    window.addEventListener('resize', onResize, { passive: true });

    let frame = 0;
    const render = () => {
      if (!document.hidden && ctx) {
        frame += 1;
        ctx.clearRect(0, 0, width, height);

        // Gentle floating ember sparkles around lit candles
        if (!extinguished && !isBlowingOut && !reducedMotion && frame % 16 === 0 && sparksRef.current.length < 16) {
          const svgH = width * (278 / 380);
          const wickY = height - svgH + svgH * 0.16 - 58;
          sparksRef.current.push({
            x: width * (0.34 + Math.random() * 0.32),
            y: wickY,
            vy: -0.45 - Math.random() * 0.55,
            vx: (Math.random() - 0.5) * 0.35,
            size: 2.2 + Math.random() * 2.8,
            alpha: 0.85,
            color: Math.random() > 0.4 ? '#F4CE86' : '#FFF8F0',
          });
        }

        // Directional wind gust air ribbons
        const winds = windGustsRef.current;
        for (let i = winds.length - 1; i >= 0; i--) {
          const w = winds[i];
          w.x += w.vx;
          w.y += w.vy + Math.sin(frame * 0.25 + w.phase) * 0.55;
          w.alpha -= 0.018;
          if (w.alpha <= 0 || w.x > width + 60) {
            winds.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = w.alpha;
          ctx.strokeStyle = 'rgba(255, 248, 240, 0.85)';
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(w.x - w.len, w.y + Math.sin(w.phase) * 4);
          ctx.quadraticCurveTo(w.x - w.len * 0.5, w.y - 5, w.x, w.y);
          ctx.stroke();
          ctx.restore();
        }

        const sp = sparksRef.current;
        for (let i = sp.length - 1; i >= 0; i--) {
          const p = sp[i];
          p.x += p.vx;
          p.y += p.vy;
          p.alpha -= 0.015;
          if (p.alpha <= 0) {
            sp.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          drawFourPointStar(ctx, p.x, p.y, p.size, frame * 0.04 + i);
        }

        // Realistic curling candle smoke plumes
        const smoke = smokePlumesRef.current;
        for (let i = smoke.length - 1; i >= 0; i--) {
          const p = smoke[i];
          if (p.delayFrames > 0) {
            p.delayFrames -= 1;
            continue;
          }
          p.x += p.vx + Math.sin(frame * 0.08 + p.phase) * 0.52;
          p.y += p.vy;
          p.radius += 0.12;
          p.alpha -= p.decay;
          if (p.alpha <= 0) {
            smoke.splice(i, 1);
            continue;
          }
          const grad = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, p.radius);
          grad.addColorStop(0, `rgba(242, 238, 232, ${p.alpha})`);
          grad.addColorStop(1, 'rgba(242, 238, 232, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }

        const conf = confettiRef.current;
        for (let i = conf.length - 1; i >= 0; i--) {
          const c = conf[i];
          c.vx *= c.drag;
          c.vy = c.vy * c.drag + c.gravity;
          c.x += c.vx;
          c.y += c.vy;
          c.rotation += c.vr;
          c.alpha -= c.decay;
          if (c.alpha <= 0) {
            conf.splice(i, 1);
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
        ctx.globalAlpha = 1;
      }
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
    };
  }, [extinguished, isBlowingOut, isMobile, reducedMotion]);

  const combinedBlow = swipeIntensity;

  const handlePointerDown = (e) => {
    if (extinguished || isBlowingOut) return;
    swipeTrackRef.current = { active: true, lastX: e.clientX, distance: 0 };
  };

  const handlePointerMove = (e) => {
    if (extinguished || isBlowingOut || !swipeTrackRef.current.active) return;
    const dx = Math.abs(e.clientX - swipeTrackRef.current.lastX);
    swipeTrackRef.current.lastX = e.clientX;
    swipeTrackRef.current.distance += dx;
    const progress = Math.min(1, swipeTrackRef.current.distance / 130);
    setSwipeIntensity(progress);
    if (progress >= 1) {
      swipeTrackRef.current.active = false;
      extinguishAllCandles();
    }
  };

  const handlePointerUp = () => {
    swipeTrackRef.current.active = false;
    if (!extinguished && !isBlowingOut) {
      setSwipeIntensity(0);
    }
  };

  const ageBadge =
    birthdayConfig.showAge && birthdayConfig.birthdayAge
      ? birthdayConfig.birthdayAge
      : null;

  return (
    <section className="cake-scene" aria-labelledby="cake-heading">
      <div
        className={`cake-room-dim ${extinguished ? 'is-lit-off' : ''}`}
        aria-hidden="true"
      />

      <div ref={stageRef} className="cake-stage">
        <div className="cake-header-slot cake-entrance">
          <span className="eyebrow">
            {extinguished ? 'Wish Sent to the Stars' : cake.preBlowPrompt}
          </span>
          <h1 id="cake-heading" className="section-heading" style={{ marginTop: '0.28rem' }}>
            {extinguished ? cake.postBlowHeading : cake.preBlowInstruction}
          </h1>
        </div>

        {/* Interactive Realistic 3D Patisserie Cake & Candles */}
        <div
          className="cake-interactive-area cake-entrance"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          aria-label="Birthday cake with candles — swipe across the flames or use the buttons below to blow them out"
        >
          <div
            className={`cake-glow-halo ${extinguished ? 'is-extinguished' : 'anim-halo-breathe'}`}
            aria-hidden="true"
          />

          <canvas ref={fxCanvasRef} className="cake-smoke-canvas" aria-hidden="true" />

          <div className="cake-visual-wrap">
            {/* Lit Candles seated directly into the 5 wax collars on the top frosting ellipse */}
            {[
              { xPct: '35.53%', yPct: '15.29%' },
              { xPct: '42.76%', yPct: '16.37%' },
              { xPct: '50.00%', yPct: '16.91%' },
              { xPct: '57.24%', yPct: '16.37%' },
              { xPct: '64.47%', yPct: '15.29%' },
            ].slice(0, candleCount).map((pos, idx) => {
              const state = candleStates[idx] || 'lit';
              const isLit = state === 'lit';
              const isGusting = state === 'gusting';
              const isEmber = state === 'ember';
              const bendDeg = isLit ? combinedBlow * (24 + idx * 3) : 0;
              const shrink = isLit ? Math.max(0.32, 1 - combinedBlow * 0.62) : 1;
              return (
                <div
                  key={idx}
                  className="candle-unit candle-unit--seated"
                  style={{ left: pos.xPct, top: pos.yPct }}
                >
                  <div
                    className="candle-flame-wrap"
                    style={{
                      opacity: isLit || isGusting ? 1 : 0,
                      transform: isLit ? `rotate(${bendDeg}deg) scale(${shrink})` : undefined,
                    }}
                  >
                    {(isLit || isGusting) && <div className="candle-flame-aura" />}
                    <div
                      className={`candle-flame ${isGusting ? 'is-gusting' : isLit && !reducedMotion ? 'is-lit' : ''
                        }`}
                    >
                      <div className="candle-flame-inner" />
                    </div>
                  </div>
                  <div className={`candle-wick ${isEmber ? 'is-ember' : ''}`} />
                  <div className="candle-stick" />
                </div>
              );
            })}

            {/* Realistic 3D Shaded Three-Tier Patisserie Cake */}
            <svg
              viewBox="0 12 380 278"
              width="100%"
              fill="none"
              aria-hidden="true"
              style={{
                height: 'auto',
                position: 'relative',
                zIndex: 3,
                filter: extinguished
                  ? 'drop-shadow(0 24px 48px rgba(0, 0, 0, 0.72))'
                  : 'drop-shadow(0 22px 46px rgba(0, 0, 0, 0.62))',
              }}
            >
              <defs>
                {/* Soft tabletop ambient shadow */}
                <radialGradient id="tableShadow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#020508" stopOpacity="0.82" />
                  <stop offset="65%" stopColor="#020508" stopOpacity="0.38" />
                  <stop offset="100%" stopColor="#020508" stopOpacity="0" />
                </radialGradient>

                {/* Brushed champagne brass pedestal */}
                <linearGradient id="brassMetal" x1="40" y1="215" x2="340" y2="275" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#A67E41" />
                  <stop offset="28%" stopColor="#F5DC9E" />
                  <stop offset="52%" stopColor="#FFF6DA" />
                  <stop offset="76%" stopColor="#D5A65A" />
                  <stop offset="100%" stopColor="#7C5925" />
                </linearGradient>

                <linearGradient id="porcelainPlate" x1="36" y1="205" x2="344" y2="235" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#D7CEC2" />
                  <stop offset="35%" stopColor="#FFFBF4" />
                  <stop offset="70%" stopColor="#F5ECE1" />
                  <stop offset="100%" stopColor="#B8ADA0" />
                </linearGradient>

                {/* Cylindrical 3D Sponge & Buttercream Tiers */}
                <linearGradient id="cylBase" x1="64" y1="150" x2="316" y2="150" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#8F4C54" />
                  <stop offset="20%" stopColor="#CA7D82" />
                  <stop offset="38%" stopColor="#F2B8B4" />
                  <stop offset="55%" stopColor="#E19999" />
                  <stop offset="82%" stopColor="#B4696F" />
                  <stop offset="100%" stopColor="#703840" />
                </linearGradient>

                <linearGradient id="cylMid" x1="96" y1="100" x2="284" y2="100" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#C49A7B" />
                  <stop offset="24%" stopColor="#F0D4BC" />
                  <stop offset="42%" stopColor="#FFF3E6" />
                  <stop offset="72%" stopColor="#E6BFA2" />
                  <stop offset="100%" stopColor="#A67B5E" />
                </linearGradient>

                <linearGradient id="cylTop" x1="126" y1="54" x2="254" y2="54" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#C8A286" />
                  <stop offset="28%" stopColor="#F6DEC7" />
                  <stop offset="48%" stopColor="#FFF9F2" />
                  <stop offset="78%" stopColor="#E8C6AA" />
                  <stop offset="100%" stopColor="#A87E62" />
                </linearGradient>

                {/* Rich Ivory & Dark-Rose Ganache Glazes */}
                <linearGradient id="ivoryGlaze" x1="64" y1="145" x2="316" y2="195" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#EDE0D1" />
                  <stop offset="36%" stopColor="#FFFDF9" />
                  <stop offset="75%" stopColor="#F4E5D2" />
                  <stop offset="100%" stopColor="#CDB8A0" />
                </linearGradient>

                <linearGradient id="caramelRoseGlaze" x1="96" y1="92" x2="284" y2="138" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#943844" />
                  <stop offset="38%" stopColor="#D6626E" />
                  <stop offset="62%" stopColor="#B84B58" />
                  <stop offset="100%" stopColor="#6D222D" />
                </linearGradient>

                <radialGradient id="topFrosting" cx="42%" cy="38%" r="62%">
                  <stop offset="0%" stopColor="#FFFDF9" />
                  <stop offset="65%" stopColor="#F7E8D7" />
                  <stop offset="100%" stopColor="#DEC2A6" />
                </radialGradient>

                <radialGradient id="berryRed" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#FF7585" />
                  <stop offset="45%" stopColor="#C9283B" />
                  <stop offset="100%" stopColor="#690D18" />
                </radialGradient>

                <radialGradient id="blueberry" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#8AA6D6" />
                  <stop offset="45%" stopColor="#465E91" />
                  <stop offset="100%" stopColor="#1F2C4A" />
                </radialGradient>
              </defs>

              {/* Tabletop Cast Shadow */}
              <ellipse cx="190" cy="272" rx="116" ry="13" fill="url(#tableShadow)" />

              {/* Sculpted Brass Pedestal Base & Stem */}
              <ellipse cx="190" cy="266" rx="74" ry="10" fill="url(#brassMetal)" />
              <path
                d="M166 226 C167 244, 152 256, 130 264 L250 264 C228 256, 213 244, 214 226 Z"
                fill="url(#brassMetal)"
              />
              <ellipse cx="190" cy="233" rx="28" ry="6" fill="#B58A48" />

              {/* Bevelled Porcelain Platter */}
              <ellipse cx="190" cy="221" rx="154" ry="20" fill="url(#brassMetal)" />
              <ellipse cx="190" cy="217" rx="148" ry="17" fill="url(#porcelainPlate)" />
              <ellipse cx="190" cy="214" rx="134" ry="14" fill="#0B0706" opacity="0.22" />

              {/* ================= BOTTOM TIER (3D CYLINDER) ================= */}
              <path
                d="M64 156 L64 206 A126 16 0 0 0 316 206 L316 156 Z"
                fill="url(#cylBase)"
              />
              {/* Delicate buttercream horizontal texture lines */}
              <path d="M66 184 A124 15 0 0 0 314 184" stroke="#FFF4EC" strokeOpacity="0.16" strokeWidth="1" />
              <path d="M66 196 A124 15 0 0 0 314 196" stroke="#7A3D45" strokeOpacity="0.2" strokeWidth="1" />

              {/* Bottom Tier Top Ellipse & Cast Shadow from Mid Tier */}
              <ellipse cx="190" cy="156" rx="126" ry="16" fill="#F8EBDD" />
              <ellipse cx="190" cy="154" rx="98" ry="13" fill="#6F373D" opacity="0.28" />

              {/* Glossy Ivory Ganache Drip Glaze over Bottom Tier */}
              <path
                d="M64 156 A126 16 0 0 1 316 156 L316 166 C309 180, 300 182, 296 169 C291 158, 286 162, 281 182 C276 198, 265 198, 261 178 C257 164, 249 166, 243 176 C237 187, 228 184, 224 170 C219 158, 211 163, 206 188 C201 203, 190 202, 186 183 C182 167, 174 166, 168 179 C162 191, 152 188, 148 174 C143 160, 134 163, 128 186 C122 199, 111 196, 108 176 C104 161, 95 164, 89 175 C82 186, 72 181, 68 168 L64 162 Z"
                fill="url(#ivoryGlaze)"
              />
              {/* Specular drip sheen highlights */}
              <path d="M115 178 C116 185, 118 190, 120 192" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
              <path d="M194 182 C195 190, 196 195, 198 197" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
              <path d="M268 179 C269 186, 271 190, 273 192" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />

              {/* Bottom Pearl Buttercream Piping Seam */}
              {Array.from({ length: 19 }, (_, k) => {
                const ang = (k / 18) * Math.PI;
                const px = 190 - Math.cos(ang) * 123;
                const py = 207 + Math.sin(ang) * 15;
                return (
                  <g key={`bp-${k}`}>
                    <circle cx={px} cy={py + 1.2} r="4.6" fill="#4E252B" opacity="0.26" />
                    <circle cx={px} cy={py} r="4.4" fill="#FFF7EE" />
                    <circle cx={px - 1.3} cy={py - 1.3} r="1.4" fill="#FFFFFF" opacity="0.85" />
                  </g>
                );
              })}

              {/* ================= MIDDLE TIER (3D CYLINDER) ================= */}
              <path
                d="M96 102 L96 147 A94 13 0 0 0 284 147 L284 102 Z"
                fill="url(#cylMid)"
              />
              <ellipse cx="190" cy="102" rx="94" ry="13" fill="#FFF2E4" />
              <ellipse cx="190" cy="100" rx="68" ry="10" fill="#8C5F43" opacity="0.22" />

              {/* Silky Berry-Rose Ganache Drip Glaze on Middle Tier */}
              <path
                d="M96 102 A94 13 0 0 1 284 102 L284 111 C278 123, 270 124, 266 113 C262 104, 255 107, 250 124 C246 135, 237 134, 234 120 C230 109, 222 111, 217 122 C212 132, 204 130, 200 116 C196 106, 189 109, 184 127 C179 138, 171 137, 168 122 C164 110, 156 112, 151 124 C146 134, 138 131, 134 118 C130 107, 121 108, 116 121 C111 129, 102 125, 99 114 Z"
                fill="url(#caramelRoseGlaze)"
              />
              <path d="M175 121 C176 127, 177 131, 179 133" stroke="#FFD6DC" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
              <path d="M241 119 C242 124, 243 128, 245 129" stroke="#FFD6DC" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />

              {/* Middle Tier Piped Cream Rosettes & Fresh Berries */}
              {Array.from({ length: 15 }, (_, k) => {
                const ang = (k / 14) * Math.PI;
                const px = 190 - Math.cos(ang) * 92;
                const py = 148 + Math.sin(ang) * 12.5;
                return (
                  <g key={`mp-${k}`}>
                    <circle cx={px} cy={py + 1} r="3.9" fill="#6D4533" opacity="0.22" />
                    <circle cx={px} cy={py} r="3.7" fill="#FFF9F2" />
                    <circle cx={px - 1} cy={py - 1} r="1.2" fill="#FFFFFF" opacity="0.85" />
                  </g>
                );
              })}

              {/* Garnish Berries resting on Bottom Tier Rim */}
              {[
                { x: 108, y: 147, type: 'strawberry' },
                { x: 120, y: 151, type: 'blueberry' },
                { x: 270, y: 147, type: 'strawberry' },
                { x: 258, y: 152, type: 'blueberry' },
              ].map((item, idx) =>
                item.type === 'strawberry' ? (
                  <g key={`b-${idx}`} transform={`translate(${item.x}, ${item.y})`}>
                    <path d="M0 -8 C6 -8, 8 -2, 5 5 C3 9, 0 11, 0 11 C0 11, -3 9, -5 5 C-8 -2, -6 -8, 0 -8 Z" fill="url(#berryRed)" />
                    <path d="M-5 -7 Q0 -11 5 -7 Q1 -5 -5 -7 Z" fill="#4E7A4B" />
                    <ellipse cx="-2.2" cy="-3" rx="1.4" ry="2.6" transform="rotate(-18 -2.2 -3)" fill="#FFE6EA" opacity="0.55" />
                  </g>
                ) : (
                  <g key={`b-${idx}`} transform={`translate(${item.x}, ${item.y})`}>
                    <circle cx="0" cy="0" r="4.8" fill="url(#blueberry)" />
                    <circle cx="-1.5" cy="-1.6" r="1.2" fill="#DCE8FF" opacity="0.6" />
                  </g>
                )
              )}

              {/* ================= TOP TIER (3D CYLINDER) ================= */}
              <path
                d="M126 56 L126 95 A64 10 0 0 0 254 95 L254 56 Z"
                fill="url(#cylTop)"
              />
              <ellipse cx="190" cy="56" rx="64" ry="10.5" fill="url(#topFrosting)" />
              {/* Buttercream swirl ring on top ellipse */}
              <ellipse cx="190" cy="56" rx="54" ry="7.8" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.2" />

              {/* Top Tier Pearl Border */}
              {Array.from({ length: 11 }, (_, k) => {
                const ang = (k / 10) * Math.PI;
                const px = 190 - Math.cos(ang) * 62;
                const py = 95.5 + Math.sin(ang) * 9.5;
                return (
                  <g key={`tp-${k}`}>
                    <circle cx={px} cy={py} r="3.2" fill="#FFF9F2" />
                    <circle cx={px - 0.9} cy={py - 0.9} r="1" fill="#FFFFFF" />
                  </g>
                );
              })}

              {/* Delicate Patisserie Gold-Leaf Shimmer Flecks */}
              <g fill="#F4CE86" opacity="0.82">
                <path d="M138 172l2.5-1.5 1.5 2.5-2.5 1.5Z" />
                <path d="M234 176l2-1.8 1.8 2-2 1.8Z" />
                <path d="M198 122l2.2-1.4 1.4 2.2-2.2 1.4Z" />
                <path d="M161 128l1.8-1.2 1.2 1.8-1.8 1.2Z" />
                <circle cx="190" cy="193" r="1.4" />
              </g>

              {/* Gold Leaf Accent & Top Berries */}
              <circle cx="144" cy="96" r="4.2" fill="url(#berryRed)" />
              <circle cx="236" cy="96" r="4.2" fill="url(#berryRed)" />
              <circle cx="152" cy="99" r="3.4" fill="url(#blueberry)" />
              <circle cx="228" cy="99" r="3.4" fill="url(#blueberry)" />

              {/* Melted Wax Collars on the Top Frosting Arc */}
              {[135, 162.5, 190, 217.5, 245].map((cx, idx) => {
                const cy = idx === 2 ? 59 : idx === 1 || idx === 3 ? 57.5 : 54.5;
                return (
                  <ellipse
                    key={`collar-${idx}`}
                    cx={cx}
                    cy={cy}
                    rx="7.5"
                    ry="2.6"
                    fill="#FFF7EB"
                    stroke="#E5CBB0"
                    strokeWidth="0.7"
                  />
                );
              })}

              {/* Optional Configurable Age Topper Crest */}
              {ageBadge && (
                <g transform="translate(190, 77)">
                  <circle cx="0" cy="0" r="13.5" fill="#132A33" stroke="#F4CE86" strokeWidth="1.6" />
                  <text
                    x="0"
                    y="4.5"
                    textAnchor="middle"
                    fill="#F4CE86"
                    fontFamily="'Plus Jakarta Sans', sans-serif"
                    fontWeight="700"
                    fontSize="12"
                  >
                    {ageBadge}
                  </text>
                </g>
              )}
            </svg>
          </div>
        </div>

        <div className="cake-entrance cake-controls-slot">
          <CandleBlower
            extinguished={extinguished}
            isBlowingOut={isBlowingOut}
            onTouchBlow={extinguishAllCandles}
            onContinueNext={onContinueNext}
          />
        </div>
      </div>
    </section>
  );
}

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { birthdayConfig } from '../data/birthdayConfig';
import {
  GOLD_PALETTE,
  PARTY_PALETTE,
  createConfettiBurst,
  setupHiDPICanvas,
} from '../utils/particles';

export default function IntroAnimation({
  isMobile = false,
  reducedMotion = false,
  onComplete,
  onEnvelopeClickSound,
}) {
  const { intro } = birthdayConfig;
  const [visibleLines, setVisibleLines] = useState(
    reducedMotion ? intro.lines.length : 0
  );
  const [openingEnvelope, setOpeningEnvelope] = useState(false);

  const stageRef = useRef(null);
  const flapRef = useRef(null);
  const sealRef = useRef(null);
  const cardRef = useRef(null);
  const beamRef = useRef(null);
  const burstCanvasRef = useRef(null);
  const particlesRef = useRef([]);

  // Entrance GSAP choreography for envelope
  useEffect(() => {
    if (!stageRef.current || reducedMotion) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.intro-envelope-stage', {
        scale: 0.72,
        y: 28,
        opacity: 0,
        duration: 0.85,
        ease: 'back.out(1.6)',
        clearProps: 'transform',
      });
    }, stageRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  // Burst canvas for opening sparkle explosion
  useEffect(() => {
    const canvas = burstCanvasRef.current;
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

    const render = () => {
      if (!document.hidden && ctx) {
        ctx.clearRect(0, 0, width, height);
        const list = particlesRef.current;
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];
          p.vx *= p.drag;
          p.vy = p.vy * p.drag + p.gravity;
          p.x += p.vx;
          p.y += p.vy;
          p.rotation += p.vr;
          p.alpha -= p.decay;
          if (p.alpha <= 0) {
            list.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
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
  }, [isMobile]);

  // Sequential emotional lines reveal (controls remain clickable immediately — zero wait!)
  useEffect(() => {
    if (reducedMotion) {
      setVisibleLines(intro.lines.length);
      return undefined;
    }

    const timers = [];
    let delay = 280;

    intro.lines.forEach((line, idx) => {
      const t = setTimeout(() => {
        setVisibleLines(idx + 1);
      }, delay);
      timers.push(t);
      delay += line.pauseAfterMs;
    });

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [intro.lines, reducedMotion]);

  const triggerBegin = () => {
    if (openingEnvelope) return;
    setOpeningEnvelope(true);
    onEnvelopeClickSound?.();

    const canvas = burstCanvasRef.current;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      particlesRef.current.push(
        ...createConfettiBurst(
          rect.width * 0.5,
          rect.height * 0.34,
          isMobile ? 38 : 72,
          [...GOLD_PALETTE, ...PARTY_PALETTE]
        )
      );
    }

    if (reducedMotion) {
      onComplete?.();
      return;
    }

    gsap.set(cardRef.current, { y: 0, scale: 1 });
    const tl = gsap.timeline({
      onComplete: () => onComplete?.(),
    });

    if (sealRef.current) {
      tl.to(sealRef.current, {
        scale: 1.45,
        y: -8,
        rotation: -12,
        opacity: 0,
        duration: 0.24,
        ease: 'power2.out',
      });
    }
    if (flapRef.current) {
      tl.to(
        flapRef.current,
        {
          rotationX: 175,
          transformPerspective: 1100,
          duration: 0.48,
          ease: 'power3.inOut',
        },
        '-=0.12'
      );
      tl.set(flapRef.current, { zIndex: 2 }, '-=0.22');
    }
    if (beamRef.current) {
      tl.to(
        beamRef.current,
        {
          opacity: 0.95,
          scale: 1.5,
          duration: 0.46,
          ease: 'power2.out',
        },
        '-=0.35'
      );
    }
    if (cardRef.current) {
      tl.to(
        cardRef.current,
        {
          y: -66,
          scale: 1.07,
          duration: 0.56,
          ease: 'back.out(1.45)',
        },
        '-=0.14'
      );
    }
    tl.to({}, { duration: 0.42 });
  };

  return (
    <section ref={stageRef} className="intro-scene" aria-labelledby="intro-main-line">
      <canvas
        ref={burstCanvasRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 8,
        }}
      />

      {/* Glowing 3D Sealed Envelope Centerpiece */}
      <div className="intro-envelope-stage">
        <div ref={beamRef} className="intro-envelope-halo anim-halo-breathe" aria-hidden="true" />

        <svg width="24" height="24" viewBox="0 0 24 24" className="intro-sparkle intro-sparkle--l" aria-hidden="true">
          <path d="M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8Z" fill="#F4CE86" />
        </svg>
        <svg width="22" height="22" viewBox="0 0 24 24" className="intro-sparkle intro-sparkle--r" aria-hidden="true">
          <path d="M12 2l1.6 4.8L18 8.4l-4.4 1.6L12 14.8l-1.6-4.8L6 8.4l4.4-1.6Z" fill="#F29F9E" />
        </svg>

        <button
          type="button"
          className="intro-envelope-btn"
          onClick={triggerBegin}
          aria-label={intro.envelopeLabel}
          title={intro.envelopeLabel}
        >
          {/* Layer 1: Envelope Back Frame & Champagne Silk Lining */}
          <div className="intro-env-back" aria-hidden="true">
            <div className="intro-env-lining" />
          </div>

          {/* Layer 2: Embossed Invitation Card emerging from inside pocket */}
          <div ref={cardRef} className="intro-env-card" aria-hidden="true">
            <span className="intro-env-card-tag">FOR YOU</span>
            <span className="intro-env-card-line" />
            <span className="intro-env-card-line intro-env-card-line--short" />
          </div>

          {/* Layer 3: Front V-Pocket (masks lower portion cleanly) */}
          <div className="intro-env-pocket" aria-hidden="true">
            <svg viewBox="0 0 220 148" preserveAspectRatio="none" className="intro-env-svg">
              <defs>
                <linearGradient id="introPocketBody" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#173542" />
                  <stop offset="100%" stopColor="#0B1C25" />
                </linearGradient>
                <linearGradient id="introRim" x1="0" y1="0" x2="220" y2="148" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#F29F9E" stopOpacity="0.86" />
                  <stop offset="50%" stopColor="#F4CE86" stopOpacity="1" />
                  <stop offset="100%" stopColor="#7CE0C3" stopOpacity="0.82" />
                </linearGradient>
              </defs>
              <path
                d="M0 12 L110 82 L220 12 L220 134 Q220 148 206 148 L14 148 Q0 148 0 134 Z"
                fill="url(#introPocketBody)"
              />
              <path
                d="M4 145 L100 74 Q110 67 120 74 L216 145"
                fill="none"
                stroke="url(#introRim)"
                strokeOpacity="0.45"
                strokeWidth="1.4"
              />
              <path
                d="M0 12 L110 82 L220 12"
                fill="none"
                stroke="url(#introRim)"
                strokeOpacity="0.52"
                strokeWidth="1.4"
              />
              <rect
                x="1"
                y="1"
                width="218"
                height="146"
                rx="15"
                fill="none"
                stroke="url(#introRim)"
                strokeWidth="1.8"
              />
            </svg>
          </div>

          {/* Layer 4: 3D Articulated Hinged Top Flap */}
          <div ref={flapRef} className="intro-env-flap" aria-hidden="true">
            <div className="intro-env-flap-front">
              <svg viewBox="0 0 220 94" preserveAspectRatio="none" className="intro-env-svg">
                <defs>
                  <linearGradient id="introFlapOuter" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1E4352" />
                    <stop offset="100%" stopColor="#112934" />
                  </linearGradient>
                </defs>
                <path
                  d="M14 1 L206 1 Q219 1 219 14 L120 84 Q110 91 100 84 L1 14 Q1 1 14 1 Z"
                  fill="url(#introFlapOuter)"
                  stroke="#F4CE86"
                  strokeOpacity="0.72"
                  strokeWidth="1.5"
                />
              </svg>
            </div>
            <div className="intro-env-flap-back">
              <svg viewBox="0 0 220 94" preserveAspectRatio="none" className="intro-env-svg">
                <defs>
                  <linearGradient id="introFlapInner" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#15323F" />
                    <stop offset="100%" stopColor="#264D5C" />
                  </linearGradient>
                </defs>
                <path
                  d="M14 1 L206 1 Q219 1 219 14 L120 84 Q110 91 100 84 L1 14 Q1 1 14 1 Z"
                  fill="url(#introFlapInner)"
                  stroke="#F4CE86"
                  strokeOpacity="0.6"
                  strokeWidth="1.4"
                />
              </svg>
            </div>
          </div>

          {/* Layer 5: Glowing Wax Heart Seal */}
          <div ref={sealRef} className="intro-env-seal" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#10212A">
              <path d="M12 2l2.2 6L20 10l-5.8 2L12 18l-2.2-6L4 10l5.8-2Z" />
            </svg>
          </div>
        </button>
      </div>

      {/* Character-by-character staggered cinematic lines */}
      <div className="intro-lines-stack" aria-live="polite">
        {intro.lines.map((line, lineIdx) => {
          const isVisible = lineIdx < visibleLines;
          const isHero = line.style === 'hero';
          return (
            <div
              key={line.text}
              id={isHero ? 'intro-main-line' : undefined}
              className={`intro-line intro-line--${line.style} ${isVisible ? 'is-visible' : ''
                }`}
            >
              {reducedMotion
                ? line.text
                : (() => {
                  let globalCharIdx = 0;
                  return line.text.split(' ').map((word, wordIdx, wordsArr) => (
                    <span
                      key={`${lineIdx}-w-${wordIdx}`}
                      style={{ display: 'inline-block', whiteSpace: 'nowrap' }}
                    >
                      {Array.from(word).map((char, cIdx) => {
                        const delayMs = globalCharIdx * 22;
                        globalCharIdx += 1;
                        return (
                          <span
                            key={`${lineIdx}-${wordIdx}-${cIdx}`}
                            className="intro-char"
                            style={{
                              animationDelay: isVisible ? `${delayMs}ms` : '0ms',
                            }}
                          >
                            {char}
                          </span>
                        );
                      })}
                      {wordIdx < wordsArr.length - 1 && (
                        <span className="intro-char" style={{ width: '0.28em' }}>
                          {'\u00A0'}
                        </span>
                      )}
                    </span>
                  ));
                })()}

              {isHero && (
                <svg className="intro-flourish" viewBox="0 0 280 18" fill="none" aria-hidden="true">
                  <path
                    d="M10 11 C 78 2, 130 16, 198 7 C 232 3, 256 9, 270 10"
                    stroke="url(#flourishGrad)"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="flourishGrad" x1="10" y1="0" x2="270" y2="0" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#F29F9E" stopOpacity="0.2" />
                      <stop offset="50%" stopColor="#F4CE86" stopOpacity="0.95" />
                      <stop offset="100%" stopColor="#7CE0C3" stopOpacity="0.2" />
                    </linearGradient>
                  </defs>
                </svg>
              )}
            </div>
          );
        })}
      </div>

      {/* Centered Action Control */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.55rem',
        }}
      >
        <button
          type="button"
          className="btn-primary anim-pulse-glow"
          onClick={triggerBegin}
        >
          {intro.ctaLabel}
        </button>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>
          {intro.envelopeLabel}
        </span>
      </div>
    </section>
  );
}

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { birthdayConfig } from '../data/birthdayConfig';
import { GOLD_PALETTE, createConfettiBurst, setupHiDPICanvas } from '../utils/particles';

export default function BirthdayLetter({
  reducedMotion = false,
  onEnvelopeSound,
  onContinueNext,
}) {
  const { letter } = birthdayConfig;
  const [phase, setPhase] = useState('sealed'); // 'sealed' | 'opening' | 'opened'

  const sceneRef = useRef(null);
  const headerRef = useRef(null);
  const stageShellRef = useRef(null);
  const envGroupRef = useRef(null);
  const flapRef = useRef(null);
  const sealRef = useRef(null);
  const haloRef = useRef(null);
  const promptRef = useRef(null);
  const letterCardRef = useRef(null);
  const topHalfRef = useRef(null);
  const centerHalfRef = useRef(null);
  const bottomHalfRef = useRef(null);
  const creaseTopRef = useRef(null);
  const creaseBottomRef = useRef(null);
  const sheenRef = useRef(null);
  const burstCanvasRef = useRef(null);
  const particlesRef = useRef([]);
  const tlRef = useRef(null);
  const naturalHeightRef = useRef(540);

  // Subtle entrance when arriving at the Letter chapter
  useEffect(() => {
    if (!sceneRef.current || reducedMotion) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.letter-entrance', {
        y: 22,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform',
      });
    }, sceneRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  // Pre-fold the 3-panel stationery compactly (1/3 height!) tucked neatly inside the closed envelope
  useLayoutEffect(() => {
    if (phase !== 'sealed') return;
    const card = letterCardRef.current;
    const topHalf = topHalfRef.current;
    const centerHalf = centerHalfRef.current;
    const bottomHalf = bottomHalfRef.current;
    const envGroup = envGroupRef.current;
    const stageShell = stageShellRef.current;
    if (!card || !topHalf || !centerHalf || !bottomHalf || !envGroup || !stageShell) return;

    gsap.set(card, { scale: 1 });
    const envRect = envGroup.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    const cardW = cardRect.width || 640;
    const cardH = cardRect.height || card.offsetHeight || 540;
    naturalHeightRef.current = cardH;
    const panelH = cardH / 3;
    // Size compact 1/3 packet to nest comfortably INSIDE the navy V-pocket width & depth
    const foldScale = Math.min(
      0.51,
      (envRect.width * 0.75) / cardW,
      (envRect.height * 0.64) / panelH
    );

    gsap.set(stageShell, { height: envRect.height });
    gsap.set(card, {
      position: 'absolute',
      top: '50%',
      left: '50%',
      xPercent: -50,
      yPercent: -50,
      x: 0,
      y: envRect.height * 0.14,
      scale: foldScale,
      rotationZ: 0,
      zIndex: 4,
      transformPerspective: 1700,
      autoAlpha: 0,
    });
    gsap.set(topHalf, { rotationX: -178, transformPerspective: 1700, zIndex: 5 });
    gsap.set(centerHalf, { borderRadius: 6 });
    gsap.set(bottomHalf, { rotationX: 178, transformPerspective: 1700, zIndex: 3 });

    const flapEl = flapRef.current;
    if (flapEl) {
      gsap.set(flapEl, { rotationX: 0, transformPerspective: 1350, zIndex: 7 });
    }
    if (creaseTopRef.current) {
      gsap.set(creaseTopRef.current, { opacity: 0.14 });
    }
    if (creaseBottomRef.current) {
      gsap.set(creaseBottomRef.current, { opacity: 0.14 });
    }
    if (sheenRef.current) {
      gsap.set(sheenRef.current, { xPercent: -120, opacity: 0 });
    }
  }, [phase]);

  // Burst particle canvas for wax seal shatter sparkles
  useEffect(() => {
    const canvas = burstCanvasRef.current;
    if (!canvas) return undefined;
    let { width, height, ctx } = setupHiDPICanvas(canvas, 1.75);
    let rafId = 0;

    const onResize = () => {
      const dims = setupHiDPICanvas(canvas, 1.75);
      width = dims.width;
      height = dims.height;
      ctx = dims.ctx;
    };
    window.addEventListener('resize', onResize, { passive: true });

    const render = () => {
      if (ctx) {
        ctx.clearRect(0, 0, width, height);
        const list = particlesRef.current;
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];
          p.vx *= p.drag;
          p.vy = p.vy * p.drag + p.gravity * 0.55;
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
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      tlRef.current?.kill();
    };
  }, []);

  const handleOpenLetter = () => {
    if (phase !== 'sealed') return;
    onEnvelopeSound?.();

    const card = letterCardRef.current;
    const topHalf = topHalfRef.current;
    const centerHalf = centerHalfRef.current;
    const bottomHalf = bottomHalfRef.current;
    const flap = flapRef.current;
    const seal = sealRef.current;
    const stageShell = stageShellRef.current;
    const envGroup = envGroupRef.current;
    if (!card || !topHalf || !centerHalf || !bottomHalf || !flap || !stageShell || !envGroup) {
      setPhase('opened');
      return;
    }

    setPhase('opening');

    // Emit warm gold sparkles directly from wax seal coordinates
    const canvas = burstCanvasRef.current;
    if (canvas && seal) {
      const sRect = seal.getBoundingClientRect();
      const cx = sRect.left + sRect.width * 0.5;
      const cy = sRect.top + sRect.height * 0.5;
      particlesRef.current.push(
        ...createConfettiBurst(cx, cy, 44, [...GOLD_PALETTE, '#FFF8F0', '#F29F9E'])
      );
    }

    const envRect = envGroup.getBoundingClientRect();
    const cardH = naturalHeightRef.current || card.offsetHeight || 540;

    // Note: Keep ALL layout & GPU transforms settled BEFORE onComplete so setPhase('opened') never blinks or shifts!
    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(stageShell, { height: 'auto' });
        gsap.set(card, {
          position: 'relative',
          top: 'auto',
          left: 'auto',
          xPercent: 0,
          yPercent: 0,
          x: 0,
          y: 0,
          clearProps: 'zIndex',
        });
        setPhase('opened');
      },
    });
    tlRef.current = tl;

    // 1. Wax seal pops gently while helper prompt collapses smoothly up-front (preventing any end-of-animation jump)
    if (seal) {
      tl.to(seal, {
        scale: 1.35,
        y: -12,
        rotation: -18,
        opacity: 0,
        duration: 0.38,
        ease: 'power2.out',
      });
    }
    if (promptRef.current) {
      tl.to(
        promptRef.current,
        { opacity: 0, height: 0, marginTop: 0, duration: 0.36, ease: 'power2.out' },
        '<'
      );
    }
    if (headerRef.current) {
      tl.to(headerRef.current, { opacity: 0, y: -12, duration: 0.38, ease: 'power2.out' }, '<');
    }
    if (haloRef.current) {
      tl.to(haloRef.current, { scale: 1.46, opacity: 0.9, duration: 0.65, ease: 'power2.out' }, '<');
    }

    // 2. Top envelope flap hinges completely open (+178deg around top seam) BEFORE white packet slides out
    tl.to(
      flap,
      {
        rotationX: 178,
        transformPerspective: 1350,
        duration: 0.82,
        ease: 'power2.inOut',
      },
      '-=0.14'
    );
    // Halfway through flap lift, drop flap behind card (zIndex 2) and make crisp white packet visible inside V-pocket (zIndex 4 < pocket zIndex 6)
    tl.set(flap, { zIndex: 2 }, '-=0.41');
    tl.set(card, { autoAlpha: 1 }, '<');

    // 3. White folded letter emerges smoothly upward FROM INSIDE the envelope pocket (clipped behind front V-pocket zIndex 6 until clearing rim!)
    tl.to(card, {
      y: -envRect.height * 0.9,
      rotationZ: -0.5,
      duration: 0.95,
      ease: 'power2.out',
    });

    // 4. Only AFTER completely leaving the envelope, step card cleanly in front (zIndex 20) as envelope recedes
    tl.set(card, { zIndex: 20 });

    const envParts = stageShell.querySelectorAll('.env-part');
    tl.to(envParts, {
      y: 125,
      scale: 0.88,
      opacity: 0,
      duration: 0.74,
      ease: 'power2.inOut',
    });

    tl.to(
      stageShell,
      {
        height: cardH,
        duration: 0.78,
        ease: 'power2.inOut',
      },
      '<'
    );

    tl.to(
      card,
      {
        scale: 1,
        rotationZ: 0,
        y: 0,
        duration: 0.78,
        ease: 'power3.inOut',
      },
      '<'
    );

    // 5A. Top flap unfolds slowly UPWARD (-178deg -> 0deg), revealing the folded center stationery beneath
    tl.to(
      topHalf,
      {
        rotationX: 0,
        transformPerspective: 1700,
        duration: 1.15,
        ease: 'power2.inOut',
      },
      '+=0.14'
    );

    if (creaseTopRef.current) {
      tl.to(
        creaseTopRef.current,
        { opacity: 0.56, duration: 0.52, ease: 'power2.out' },
        '-=1.02'
      ).to(creaseTopRef.current, { opacity: 0.16, duration: 0.54, ease: 'power2.out' });
    }

    // 5B. Staggered seamlessly: Bottom flap unfolds slowly DOWNWARD (+178deg -> 0deg) with signature & next button inside!
    tl.to(
      bottomHalf,
      {
        rotationX: 0,
        transformPerspective: 1700,
        duration: 1.15,
        ease: 'power2.inOut',
      },
      '-=0.58'
    );

    // Smoothly straighten Center's temporary outer corner rounding to 0 right as Bottom opens flat
    tl.to(
      centerHalf,
      {
        borderRadius: 0,
        duration: 0.34,
        ease: 'power1.out',
      },
      '<'
    );

    if (creaseBottomRef.current) {
      tl.to(
        creaseBottomRef.current,
        { opacity: 0.56, duration: 0.52, ease: 'power2.out' },
        '-=1.02'
      ).to(creaseBottomRef.current, { opacity: 0.16, duration: 0.54, ease: 'power2.out' });
    }

    if (headerRef.current) {
      tl.to(
        headerRef.current,
        { opacity: 1, y: 0, duration: 0.65, ease: 'power2.out' },
        '-=0.82'
      );
    }

    if (sheenRef.current) {
      tl.to(sheenRef.current, { opacity: 0.44, duration: 0.22 }, '-=0.58')
        .to(sheenRef.current, { xPercent: 140, duration: 0.72, ease: 'power2.inOut' }, '<')
        .to(sheenRef.current, { opacity: 0, duration: 0.28 });
    }
  };

  const paras = letter.paragraphs || [];
  const middleEnd = paras.length > 3 ? Math.ceil((paras.length - 1) / 2) + 1 : 2;
  const topParas = paras.length > 0 ? [paras[0]] : [''];
  const middleParas = paras.length > 3 ? paras.slice(1, middleEnd) : [paras[1] || ''];
  const bottomParas = paras.length > 3 ? paras.slice(middleEnd) : paras.slice(2);

  return (
    <section ref={sceneRef} className="letter-scene" aria-labelledby="letter-heading">
      <canvas
        ref={burstCanvasRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 30,
        }}
      />

      <div ref={headerRef} className="letter-entrance">
        <span className="eyebrow">{letter.eyebrow}</span>
        <h1 id="letter-heading" className="section-heading" style={{ marginTop: '0.3rem' }}>
          {letter.heading}
        </h1>
      </div>

      <div
        ref={stageShellRef}
        className={`letter-stage-shell ${phase === 'opened' ? 'is-opened' : ''}`}
      >
        {/* Envelope Assembly (stays centered & gently vanishes; keeps zero DOM/height jumps) */}
        <div
          ref={envGroupRef}
          className={`letter-envelope-frame ${phase === 'sealed' ? 'is-interactive' : ''}`}
          aria-hidden={phase !== 'sealed'}
          style={{ pointerEvents: phase === 'sealed' ? 'auto' : 'none' }}
        >
          <div
            ref={haloRef}
            className="intro-envelope-halo env-part anim-halo-breathe"
            aria-hidden="true"
          />

          {phase === 'sealed' && (
            <button
              type="button"
              className="letter-env-hit-btn"
              onClick={handleOpenLetter}
              aria-label={letter.envelopePrompt}
            />
          )}

          <div className="letter-env-back env-part">
            <div className="letter-env-lining" />
          </div>

          {/* Front V-Pocket */}
          <div className="letter-env-pocket env-part" aria-hidden="true">
            <svg viewBox="0 0 380 250" preserveAspectRatio="none" className="letter-env-svg">
              <defs>
                <linearGradient id="pocketSideL" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#16303c" />
                  <stop offset="100%" stopColor="#0d2029" />
                </linearGradient>
                <linearGradient id="pocketSideR" x1="1" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#173340" />
                  <stop offset="100%" stopColor="#0b1b23" />
                </linearGradient>
                <linearGradient id="pocketBottom" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1b3b49" />
                  <stop offset="100%" stopColor="#0e222b" />
                </linearGradient>
              </defs>
              <path
                d="M0 14 L190 132 L380 14 L380 232 Q380 250 362 250 L18 250 Q0 250 0 232 Z"
                fill="url(#pocketSideL)"
              />
              <path
                d="M190 132 L380 14 L380 232 Q380 250 362 250 L190 132 Z"
                fill="url(#pocketSideR)"
              />
              <path
                d="M4 246 L176 122 Q190 112 204 122 L376 246 Q368 250 362 250 L18 250 Q12 250 4 246 Z"
                fill="url(#pocketBottom)"
              />
              <path d="M0 14 L190 132 L380 14" fill="none" stroke="rgba(244, 206, 134, 0.36)" strokeWidth="1.25" />
              <path d="M8 245 L176 123 Q190 113 204 123 L372 245" fill="none" stroke="rgba(244, 206, 134, 0.42)" strokeWidth="1.25" />
              <rect x="1" y="1" width="378" height="248" rx="17" fill="none" stroke="rgba(244, 206, 134, 0.46)" strokeWidth="1.4" />
            </svg>
          </div>

          {/* Upper 3D Flush-Hinged Flap */}
          <div ref={flapRef} className="letter-env-flap env-part" aria-hidden="true">
            <div className="letter-env-flap-face">
              <svg viewBox="0 0 380 150" preserveAspectRatio="none" className="letter-env-svg">
                <defs>
                  <linearGradient id="flapOuterGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#204656" />
                    <stop offset="100%" stopColor="#122b36" />
                  </linearGradient>
                </defs>
                <path
                  d="M15 1.2 L365 1.2 Q378.5 1.2 378.5 14.5 L378.5 18 L204 134 Q190 143 176 134 L1.5 18 L1.5 14.5 Q1.5 1.2 15 1.2 Z"
                  fill="url(#flapOuterGrad)"
                  stroke="rgba(244, 206, 134, 0.56)"
                  strokeWidth="1.4"
                />
              </svg>
            </div>
            <div className="letter-env-flap-inner">
              <svg viewBox="0 0 380 150" preserveAspectRatio="none" className="letter-env-svg">
                <defs>
                  <linearGradient id="flapInnerGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#15323E" />
                    <stop offset="100%" stopColor="#274F5F" />
                  </linearGradient>
                </defs>
                <path
                  d="M15 1.2 L365 1.2 Q378.5 1.2 378.5 14.5 L378.5 18 L204 134 Q190 143 176 134 L1.5 18 L1.5 14.5 Q1.5 1.2 15 1.2 Z"
                  fill="url(#flapInnerGrad)"
                  stroke="rgba(244, 206, 134, 0.48)"
                  strokeWidth="1.3"
                />
                <path
                  d="M18 10 L190 122 L362 10"
                  fill="none"
                  stroke="rgba(244, 206, 134, 0.28)"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
              </svg>
            </div>
          </div>

          <div ref={sealRef} className="letter-wax-seal env-part" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#181210">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </div>
        </div>

        {/* Genuine 3-Panel Tri-Fold Stationery */}
        <article
          ref={letterCardRef}
          className={`letter-paper-3d ${phase === 'opened' ? 'is-opened' : ''}`}
          aria-hidden={phase === 'sealed'}
        >
          {/* Panel 1 (Top Fold): folded DOWN (-178deg) -> unfolds UPWARD (0deg) */}
          <div ref={topHalfRef} className="letter-fold-top">
            <div className="letter-fold-top-front">
              <div className="letter-inner-border letter-inner-border--top" />
              <p
                className="handwritten-note"
                style={{
                  fontSize: 'clamp(1.48rem, 2.8vw, 1.88rem)',
                  color: '#7A5230',
                  marginBottom: '0.5rem',
                  position: 'relative',
                }}
              >
                {letter.salutation}
              </p>
              {topParas.map((text, idx) => (
                <p key={idx}>{text}</p>
              ))}
            </div>

            {/* Front outer embossed cover visible while tucked in envelope & right after pull-out */}
            <div className="letter-fold-top-outside" aria-hidden="true">
              <div className="letter-cover-crest">
                <span className="letter-cover-tag">{letter.eyebrow}</span>
                <p className="handwritten-note letter-cover-script">For You</p>
                <div className="letter-cover-divider">
                  <span />
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="#c7954d">
                    <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z" />
                  </svg>
                  <span />
                </div>
              </div>
            </div>
          </div>

          {/* Panel 2 (Center Spine Anchor Sheet with authentic physical fold lines) */}
          <div ref={centerHalfRef} className="letter-fold-center">
            <div className="letter-fold-crease-line letter-fold-crease-line--top" aria-hidden="true" />
            <div ref={creaseTopRef} className="letter-crease-shadow letter-crease-shadow--top" aria-hidden="true" />
            <div ref={creaseBottomRef} className="letter-crease-shadow letter-crease-shadow--bottom" aria-hidden="true" />
            <div className="letter-fold-crease-line letter-fold-crease-line--bottom" aria-hidden="true" />
            <div className="letter-inner-border letter-inner-border--center" />
            {middleParas.map((text, idx) => (
              <p key={idx}>{text}</p>
            ))}
          </div>

          {/* Panel 3 (Bottom Fold): folded UP (+178deg) -> unfolds DOWNWARD (0deg) */}
          <div ref={bottomHalfRef} className="letter-fold-bottom-wrap">
            <div className="letter-fold-bottom">
              <div className="letter-inner-border letter-inner-border--bottom" />
              <div>
                {bottomParas.map((text, idx) => (
                  <p key={idx}>{text}</p>
                ))}
              </div>

              <div className="letter-signature-row">
                <div>
                  {letter.closing && (
                    <p style={{ marginBottom: '0.12rem', color: '#5D4D3E' }}>{letter.closing}</p>
                  )}
                  <p
                    className="handwritten-note"
                    style={{
                      fontSize: 'clamp(1.42rem, 2.5vw, 1.8rem)',
                      color: '#1D262B',
                      margin: 0,
                    }}
                  >
                    {letter.signature}
                  </p>
                </div>

                {onContinueNext && (
                  <button
                    type="button"
                    className="btn-primary anim-pulse-glow letter-inline-next-btn"
                    onClick={onContinueNext}
                    disabled={phase !== 'opened'}
                  >
                    {letter.nextLabel}
                  </button>
                )}
              </div>
            </div>

            {/* Back face visible briefly behind lifting top flap before bottom flap drops down */}
            <div className="letter-fold-bottom-outside" aria-hidden="true">
              <div className="letter-cover-crest">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="#c7954d" opacity="0.72">
                  <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z" />
                </svg>
                <span className="letter-cover-tag">With All My Warmth</span>
              </div>
            </div>
          </div>

          {/* Clipped Specular Paper Sheen on Full Unfold */}
          <div className="letter-sheen-clip" aria-hidden="true">
            <div ref={sheenRef} className="letter-paper-sheen" />
          </div>
        </article>
      </div>

      <div
        ref={promptRef}
        className="letter-prompt-wrap"
        aria-hidden={phase !== 'sealed'}
      >
        <p className="section-subtitle letter-prompt" style={{ margin: 0 }}>
          {letter.envelopePrompt}
        </p>
      </div>
    </section>
  );
}

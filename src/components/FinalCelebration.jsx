import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { birthdayConfig } from '../data/birthdayConfig';
import Fireworks from './Fireworks';

export default function FinalCelebration({
  isMobile = false,
  reducedMotion = false,
  onFireworkSound,
  onCelebrationSound,
  onReplay,
}) {
  const { finale, recipientName } = birthdayConfig;
  const [isEnded, setIsEnded] = useState(false);
  const [closeHintVisible, setCloseHintVisible] = useState(false);
  const sceneRef = useRef(null);
  const closeHintTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (closeHintTimerRef.current) clearTimeout(closeHintTimerRef.current);
    };
  }, []);

  const handleCloseSite = () => {
    try {
      window.close();
      window.open('', '_self')?.close();
    } catch {
      // Ignore browser-blocked close calls on standalone tabs
    }
    if (closeHintTimerRef.current) clearTimeout(closeHintTimerRef.current);
    closeHintTimerRef.current = setTimeout(() => {
      if (!window.closed) {
        setCloseHintVisible(true);
      }
    }, 180);
  };

  useEffect(() => {
    onCelebrationSound?.();
  }, [onCelebrationSound]);

  useEffect(() => {
    if (!sceneRef.current || reducedMotion) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.finale-stagger', {
        y: 22,
        opacity: 0,
        duration: 0.72,
        stagger: 0.11,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, sceneRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      ref={sceneRef}
      className="finale-scene"
      aria-labelledby="finale-heading"
    >
      <Fireworks
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        onFireworkSound={onFireworkSound}
      />

      {!isEnded ? (
        <div className="finale-card glass-panel">
          <div className="finale-card-rim" aria-hidden="true" />

          {/* Celebratory Starlight Seal Crest */}
          <div className="finale-crest finale-stagger" aria-hidden="true">
            <span className="finale-crest-line" />
            <div className="finale-crest-badge">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l2.35 6.85L21 12l-6.65 3.15L12 22l-2.35-6.85L3 12l6.65-3.15L12 2z" />
              </svg>
            </div>
            <span className="finale-crest-line" />
          </div>

          <h1 id="finale-heading" className="finale-hero-title finale-stagger">
            {finale.heading}
          </h1>

          <p
            className="handwritten-note finale-stagger"
            style={{
              color: 'var(--accent-gold)',
              fontSize: 'clamp(1.5rem, 2.8vw, 2.02rem)',
              margin: 0,
            }}
          >
            {recipientName}
          </p>

          <p className="section-subtitle finale-stagger" style={{ margin: '0.1rem auto 0' }}>
            {finale.subtext}
          </p>

          <div className="finale-end-mark finale-stagger">
            <span className="finale-end-rule" aria-hidden="true" />
            <span>{finale.closingTag || 'The End · Wishes Kept Forever'}</span>
            <span className="finale-end-rule" aria-hidden="true" />
          </div>

          <div
            className="finale-actions finale-stagger"
            style={{
              display: 'flex',
              justifyContent: 'center',
              marginTop: '0.45rem',
              width: '100%',
            }}
          >
            <button
              type="button"
              className="btn-primary anim-pulse-glow"
              onClick={() => setIsEnded(true)}
            >
              END
            </button>
          </div>
        </div>
      ) : (
        <div className="finale-card finale-curtain-closed glass-panel anim-card-emerge">
          <div className="finale-card-rim" aria-hidden="true" />
          <div className="finale-crest" aria-hidden="true">
            <span className="finale-crest-line" />
            <div className="finale-crest-badge">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l2.35 6.85L21 12l-6.65 3.15L12 22l-2.35-6.85L3 12l6.65-3.15L12 2z" />
              </svg>
            </div>
            <span className="finale-crest-line" />
          </div>
          <h1 id="finale-heading" className="finale-hero-title">
            THE END
          </h1>
          <p className="handwritten-note" style={{ color: 'var(--accent-gold)', fontSize: 'clamp(1.45rem, 2.8vw, 1.95rem)', margin: 0 }}>
            With endless warmth — Happy Birthday, {recipientName} ✨
          </p>
          <p className="section-subtitle" style={{ margin: '0.2rem auto 0', maxWidth: '40ch' }}>
            Every wish and memory from tonight stays right here under the stars.
          </p>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '0.85rem',
              marginTop: '0.45rem',
              width: '100%',
            }}
          >
            <button
              type="button"
              className="btn-primary anim-pulse-glow"
              onClick={onReplay}
            >
              Replay Journey
            </button>
            <button
              type="button"
              className="btn-primary anim-pulse-glow"
              onClick={handleCloseSite}
            >
              Close the Site
            </button>
          </div>
          {closeHintVisible && (
            <p
              className="section-subtitle"
              role="status"
              style={{
                margin: '0.15rem auto 0',
                fontSize: '0.84rem',
                color: 'var(--accent-gold)',
              }}
            >
              Browser security blocks auto-closing this tab directly — you may close this tab anytime ✨
            </p>
          )}
        </div>
      )}
    </section>
  );
}

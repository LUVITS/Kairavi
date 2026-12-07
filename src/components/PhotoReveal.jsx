import { useEffect, useRef } from 'react';
import {
  GOLD_PALETTE,
  PARTY_PALETTE,
  createHeartBurst,
  drawFourPointStar,
  drawHeartShape,
  setupHiDPICanvas,
} from '../utils/particles';

export default function PhotoReveal({ reveal, isMobile = false, reducedMotion = false, onClose }) {
  const dialogRef = useRef(null);
  const fxCanvasRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (reveal && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (!reveal && dialog.open) {
      dialog.close();
    }
  }, [reveal]);

  // Magical orbiting heart & golden star particles inside reveal dialog
  useEffect(() => {
    if (!reveal || reducedMotion) return undefined;
    const canvas = fxCanvasRef.current;
    if (!canvas) return undefined;

    let { width, height, ctx } = setupHiDPICanvas(canvas, isMobile ? 1.5 : 2);
    let animId = null;

    const hearts = createHeartBurst(width * 0.5, height * 0.45, isMobile ? 12 : 20).map((h) => ({
      ...h,
      vy: -0.45 - Math.random() * 0.9,
      decay: 0.004 + Math.random() * 0.004,
    }));

    const stars = Array.from({ length: isMobile ? 10 : 18 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 3 + Math.random() * 4.5,
      phase: Math.random() * Math.PI * 2,
      color: (reveal.variant === 'golden' ? GOLD_PALETTE : PARTY_PALETTE)[i % 4],
    }));

    const onResize = () => {
      const dims = setupHiDPICanvas(canvas, isMobile ? 1.5 : 2);
      width = dims.width;
      height = dims.height;
      ctx = dims.ctx;
    };
    window.addEventListener('resize', onResize, { passive: true });

    let t = 0;
    const loop = () => {
      if (!document.hidden && ctx) {
        t += 0.03;
        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t + s.phase));
          ctx.fillStyle = s.color;
          drawFourPointStar(ctx, s.x, s.y, s.size, t * 0.5 + s.phase);
        }

        for (let i = hearts.length - 1; i >= 0; i--) {
          const h = hearts[i];
          h.x += h.vx * 0.3 + Math.sin(t + h.wobble) * 0.35;
          h.y += h.vy;
          h.alpha -= h.decay;
          if (h.alpha <= 0 || h.y < -20) {
            h.x = width * (0.2 + Math.random() * 0.6);
            h.y = height * (0.65 + Math.random() * 0.25);
            h.alpha = 0.85;
          }
          ctx.globalAlpha = h.alpha * 0.72;
          ctx.fillStyle = h.color;
          drawHeartShape(ctx, h.x, h.y, h.size);
        }
        ctx.globalAlpha = 1;
      }
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    return () => {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
    };
  }, [reveal, isMobile, reducedMotion]);

  const handleClose = () => {
    onClose?.();
  };

  return (
    <>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <clipPath id="heartClipPath" clipPathUnits="objectBoundingBox">
            <path d="M 0.5,0.94 C 0.22,0.75 0.03,0.54 0.03,0.32 C 0.03,0.14 0.17,0.03 0.34,0.03 C 0.43,0.03 0.48,0.08 0.5,0.14 C 0.52,0.08 0.57,0.03 0.66,0.03 C 0.83,0.03 0.97,0.14 0.97,0.32 C 0.97,0.54 0.78,0.75 0.5,0.94 Z" />
          </clipPath>
        </defs>
      </svg>

      <dialog
        ref={dialogRef}
        className="editorial-dialog"
        aria-labelledby="reveal-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
        }}
      >
        {reveal && (
          <div
            className={`reveal-card anim-card-emerge ${
              reveal.variant === 'golden' ? 'reveal-golden-card' : ''
            }`}
            style={{ overflow: 'hidden' }}
          >
            <canvas
              ref={fxCanvasRef}
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                zIndex: 0,
              }}
            />

            <span className="eyebrow" style={{ position: 'relative', zIndex: 1 }}>
              {reveal.badge || 'Balloon Surprise'}
            </span>

            {reveal.photo && (
              <div
                className={`reveal-photo-frame ${
                  reveal.variant === 'heart-photo'
                    ? 'reveal-photo-frame--heart'
                    : ''
                }`}
                style={{ position: 'relative', zIndex: 1 }}
              >
                <div className="reveal-photo-img-wrap">
                  <img
                    src={reveal.photo.image}
                    alt={reveal.photo.caption}
                    className="reveal-photo-img"
                    style={{
                      objectPosition:
                        reveal.photo.objectPosition || 'center center',
                    }}
                  />
                </div>
                {reveal.variant !== 'heart-photo' && (
                  <p
                    className="handwritten-note"
                    style={{
                      margin: '0.65rem 0 0',
                      color: '#1D262B',
                    }}
                  >
                    {reveal.photo.date}
                  </p>
                )}
              </div>
            )}

            {reveal.note && (
              <div
                className="reveal-folded-note anim-paper-unfold"
                style={{ position: 'relative', zIndex: 1 }}
              >
                <span
                  className="eyebrow"
                  style={{ color: '#6F5A45', marginBottom: '0.45rem' }}
                >
                  {reveal.note.tag || 'Secret Note'}
                </span>
                <h2
                  id="reveal-dialog-title"
                  style={{
                    color: '#1D262B',
                    fontSize: 'clamp(1.45rem, 3vw, 1.9rem)',
                    marginBottom: '0.65rem',
                  }}
                >
                  {reveal.note.title}
                </h2>
                <p
                  style={{
                    color: '#2F3B42',
                    lineHeight: 1.72,
                    fontSize: '0.98rem',
                    margin: 0,
                  }}
                >
                  {reveal.note.body}
                </p>
                {reveal.note.footnote && (
                  <p
                    className="handwritten-note"
                    style={{
                      color: '#6F5A45',
                      marginTop: '0.85rem',
                      marginBottom: 0,
                    }}
                  >
                    {reveal.note.footnote}
                  </p>
                )}
              </div>
            )}

            {!reveal.note && (
              <h2
                id="reveal-dialog-title"
                className="section-heading"
                style={{
                  fontSize: 'clamp(1.45rem, 3.2vw, 2rem)',
                  position: 'relative',
                  zIndex: 1,
                }}
              >
                {reveal.title || reveal.photo?.caption}
              </h2>
            )}

            {reveal.subtext && (
              <p
                className="section-subtitle"
                style={{ fontSize: '0.94rem', position: 'relative', zIndex: 1 }}
              >
                {reveal.subtext}
              </p>
            )}

            <button
              type="button"
              className="btn-primary"
              onClick={handleClose}
              style={{ position: 'relative', zIndex: 1 }}
              autoFocus
            >
              1119181229
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { birthdayConfig } from '../data/birthdayConfig';
import { photos } from '../data/photos';

const TWO_PI = Math.PI * 2;

const normalizeAngle = (rad) => {
  let a = rad % TWO_PI;
  if (a > Math.PI) a -= TWO_PI;
  if (a < -Math.PI) a += TWO_PI;
  return a;
};

export default function MemoryGallery({
  isMobile = false,
  reducedMotion = false,
  onMagicSound,
  onContinueNext,
}) {
  const { gallery } = birthdayConfig;
  const curatedPhotos = useMemo(() => photos.slice(0, 5), []);
  const count = curatedPhotos.length;
  const stepAngle = TWO_PI / count;

  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState(null);

  const sceneRef = useRef(null);
  const stageRef = useRef(null);
  const cardRefs = useRef([]);
  const sheenRefs = useRef([]);
  const ringRef = useRef(null);
  const dialogRef = useRef(null);

  // Continuous circular roll state in radians (`theta = 0` centers photo index 0)
  const thetaRef = useRef(0);
  const targetThetaRef = useRef(null);
  const speedRateRef = useRef(1);
  const hoveredRef = useRef(false);
  const pointerEngagedRef = useRef(false);
  const dragRef = useRef({ active: false, startX: 0, startTheta: 0, moved: false, vx: 0, lastX: 0 });
  const lastActiveRef = useRef(0);

  useEffect(() => {
    if (!sceneRef.current || reducedMotion) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.gallery-entrance', {
        y: 22,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, sceneRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (lightboxIdx !== null && !dialog.open) {
      dialog.showModal?.();
    } else if (lightboxIdx === null && dialog.open) {
      dialog.close?.();
    }
  }, [lightboxIdx]);

  // Continuous slow 3D circular orbital reel (`requestAnimationFrame` for butter-smooth 60fps depth, turn & lighting)
  useEffect(() => {
    let animId = 0;
    let lastTime = performance.now();

    const applyOrbitTransforms = (theta) => {
      const stageW = stageRef.current?.clientWidth || (isMobile ? 360 : 1040);
      const maxSafeX = Math.max(96, stageW * 0.5 - (isMobile ? 96 : 138));
      const radiusX = isMobile ? Math.min(116, maxSafeX) : Math.min(345, maxSafeX);
      const radiusZ = isMobile ? 105 : 185;
      const archY = isMobile ? 14 : 20;

      let closestIdx = 0;
      let highestCos = -2;

      for (let i = 0; i < count; i++) {
        const card = cardRefs.current[i];
        if (!card) continue;

        const phi = normalizeAngle(i * stepAngle - theta);
        const sinP = Math.sin(phi);
        const cosP = Math.cos(phi);
        const depth = (cosP + 1) * 0.5; // 1 = front center, 0 = far rear of circle

        if (cosP > highestCos) {
          highestCos = cosP;
          closestIdx = i;
        }

        const x = radiusX * sinP;
        // Keep Z strictly positive (>= +20px) so all 5 cards stay in front of z=0 background layers for rock-solid hover & click hit-testing
        const z = 20 + radiusZ * (cosP + 1);
        const y = -archY * (1 - cosP) * 0.68 + (1 - depth) * 5;
        const rotY = -sinP * (isMobile ? 19 : 27);
        const tiltZ = sinP * (isMobile ? 1.4 : 2.1);
        const scale = (isMobile ? 0.56 : 0.58) + (isMobile ? 0.24 : 0.22) * depth;

        const opacity = 0.48 + 0.52 * Math.pow(depth, 0.72);
        const zIndex = Math.round(depth * 100) + 10;
        const brightness = 0.78 + 0.26 * Math.pow(depth, 0.88);
        const saturate = 0.85 + 0.18 * depth;

        card.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateY(${rotY.toFixed(2)}deg) rotateZ(${tiltZ.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        card.style.opacity = opacity.toFixed(3);
        card.style.zIndex = String(zIndex);
        card.style.filter = `brightness(${brightness.toFixed(3)}) saturate(${saturate.toFixed(3)})`;
        card.style.setProperty('--edge-x', `${(-sinP * 4.5).toFixed(2)}px`);
        card.dataset.front = cosP > 0.86 ? 'true' : 'false';

        // Real cylindrical catchlight sweep across glass/gloss sheen while rotating
        const sheenEl = sheenRefs.current[i];
        if (sheenEl) {
          const sheenPos = 50 - sinP * 68;
          const sheenAlpha = Math.max(0, cosP * 0.52 - Math.abs(sinP) * 0.18);
          sheenEl.style.backgroundPosition = `${sheenPos.toFixed(1)}% 50%`;
          sheenEl.style.opacity = sheenAlpha.toFixed(3);
        }
      }

      // Synchronize orbital ring dial rotation seamlessly with the photo carousel
      if (ringRef.current) {
        const ringDeg = (-theta * 180) / Math.PI;
        ringRef.current.style.transform = `rotateX(76deg) rotateZ(${ringDeg.toFixed(2)}deg)`;
      }

      if (closestIdx !== lastActiveRef.current) {
        lastActiveRef.current = closestIdx;
        setActiveIdx(closestIdx);
      }
    };

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!document.hidden) {
        if (dragRef.current.active) {
          // User is manually dragging the circular reel
        } else if (targetThetaRef.current !== null) {
          // Smooth easing toward a selected photo / arrow / dot angle
          const diff = normalizeAngle(targetThetaRef.current - thetaRef.current);
          if (Math.abs(diff) < 0.003) {
            thetaRef.current = targetThetaRef.current;
            targetThetaRef.current = null;
          } else {
            thetaRef.current += diff * Math.min(1, dt * 6.2);
          }
        } else {
          // Calm, graceful automatic circular orbit (~0.26 rad/s => full 360deg rotation in ~24.2s)
          const baseOmega = reducedMotion ? 0.16 : 0.26;
          const paused = hoveredRef.current || lightboxIdx !== null;
          const targetRate = paused ? 0 : 1;
          const accel = paused ? 18 : 7.5;
          speedRateRef.current += (targetRate - speedRateRef.current) * Math.min(1, dt * accel);
          if (paused && speedRateRef.current < 0.015) {
            speedRateRef.current = 0;
          }

          if (Math.abs(dragRef.current.vx) > 0.002) {
            thetaRef.current += dragRef.current.vx * dt;
            dragRef.current.vx *= Math.pow(0.08, dt);
          } else {
            dragRef.current.vx = 0;
          }

          thetaRef.current += dt * baseOmega * speedRateRef.current;
        }
      }

      applyOrbitTransforms(thetaRef.current);
      animId = requestAnimationFrame(tick);
    };

    applyOrbitTransforms(thetaRef.current);
    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [count, isMobile, lightboxIdx, reducedMotion, stepAngle]);

  const rotateToIndex = (idx) => {
    onMagicSound?.();
    const desired = idx * stepAngle;
    const delta = normalizeAngle(desired - thetaRef.current);
    targetThetaRef.current = thetaRef.current + delta;
  };

  const stepReel = (dir) => {
    const nextIdx = (activeIdx + dir + count) % count;
    rotateToIndex(nextIdx);
  };

  const handleCardClick = (idx) => {
    if (dragRef.current.moved) return;
    const phi = normalizeAngle(idx * stepAngle - thetaRef.current);
    if (Math.cos(phi) > 0.86) {
      onMagicSound?.();
      setLightboxIdx(idx);
    } else {
      rotateToIndex(idx);
    }
  };

  const handlePointerDown = (e) => {
    if (e.button && e.button !== 0) return;
    targetThetaRef.current = null;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startTheta: thetaRef.current,
      moved: false,
      vx: 0,
      lastX: e.clientX,
      lastTime: performance.now(),
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    if (Math.abs(dx) > 6) {
      dragRef.current.moved = true;
    }
    const sensitivity = isMobile ? 0.0085 : 0.0046;
    thetaRef.current = dragRef.current.startTheta - dx * sensitivity;

    const now = performance.now();
    const dt = Math.max(0.008, (now - dragRef.current.lastTime) / 1000);
    dragRef.current.vx = -((e.clientX - dragRef.current.lastX) * sensitivity) / dt;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastTime = now;
  };

  const handlePointerUp = () => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setTimeout(() => {
      dragRef.current.moved = false;
    }, 40);
  };

  const currentModalPhoto = lightboxIdx !== null ? curatedPhotos[lightboxIdx] : null;

  return (
    <section ref={sceneRef} className="gallery-scene" aria-labelledby="gallery-heading">
      <header className="gallery-header gallery-entrance">
        <span className="eyebrow">{gallery.eyebrow}</span>
        <h1 id="gallery-heading" className="section-heading">
          {gallery.heading}
        </h1>
        <p className="section-subtitle">{gallery.subheading}</p>
      </header>

      {/* 3D Continuous Circular Orbital Memory Reel */}
      <div
        ref={stageRef}
        className="memories-showcase memories-orbit-stage gallery-entrance"
        role="region"
        aria-label="3D circular orbital showcase of 5 cherished photographs"
        onPointerMove={(e) => {
          pointerEngagedRef.current = true;
          handlePointerMove(e);
        }}
        onMouseLeave={() => {
          hoveredRef.current = false;
          handlePointerUp();
        }}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {/* Physical 3D perspective orbital track + warm spotlight beneath rotating carousel */}
        <div className="memories-orbit-floor" aria-hidden="true">
          <div className="memories-orbit-spotlight" />
          <div ref={ringRef} className="memories-orbital-ring">
            <span className="orbital-tick" />
            <span className="orbital-tick" />
            <span className="orbital-tick" />
            <span className="orbital-tick" />
            <span className="orbital-tick" />
          </div>
        </div>

        <div className="memories-orbit-track">
          {curatedPhotos.map((photo, idx) => (
            <button
              key={photo.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              type="button"
              className="memory-showcase-card memory-orbit-card"
              data-front={idx === activeIdx ? 'true' : 'false'}
              onMouseEnter={() => {
                if (pointerEngagedRef.current) hoveredRef.current = true;
              }}
              onMouseMove={() => {
                pointerEngagedRef.current = true;
                hoveredRef.current = true;
              }}
              onMouseLeave={() => {
                hoveredRef.current = false;
              }}
              onClick={() => handleCardClick(idx)}
              aria-label={`Memory ${idx + 1} of ${count}${photo.caption ? `: ${photo.caption}` : ''}`}
            >
              <div className="memory-card-corner memory-card-corner--tl" aria-hidden="true" />
              <div className="memory-card-corner memory-card-corner--tr" aria-hidden="true" />
              <div className="memory-card-corner memory-card-corner--bl" aria-hidden="true" />
              <div className="memory-card-corner memory-card-corner--br" aria-hidden="true" />

              <div className="memory-showcase-thumb">
                <img
                  src={photo.image}
                  alt={photo.caption || `Memory ${idx + 1}`}
                  draggable={false}
                  style={{ objectPosition: photo.objectPosition || 'center center' }}
                />
                <div
                  ref={(el) => {
                    sheenRefs.current[idx] = el;
                  }}
                  className="memory-card-sheen"
                  aria-hidden="true"
                />
              </div>

              <div className="memory-showcase-meta">
                <div className="memory-showcase-head">
                  <span className="memory-showcase-date">{photo.date}</span>
                  <span className="memory-showcase-index">
                    {String(idx + 1).padStart(2, '0')}/{String(count).padStart(2, '0')}
                  </span>
                </div>
                <span className="memory-showcase-caption">{photo.caption}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Orbital Spin Controls & Focus Indicators */}
      <div className="memories-nav-row gallery-entrance">
        <button
          type="button"
          className="btn-ghost"
          onClick={() => stepReel(-1)}
          aria-label="Rotate backward to previous photograph"
        >
          ←
        </button>

        <div className="memories-dots" role="tablist" aria-label="Rotate carousel to photograph">
          {curatedPhotos.map((p, idx) => (
            <button
              key={`dot-${p.id}`}
              type="button"
              className="memories-dot"
              aria-label={`Rotate to photograph ${idx + 1}${p.date ? `: ${p.date}` : ''}`}
              aria-current={idx === activeIdx ? 'true' : undefined}
              onClick={() => rotateToIndex(idx)}
            />
          ))}
        </div>

        <button
          type="button"
          className="btn-ghost"
          onClick={() => stepReel(1)}
          aria-label="Rotate forward to next photograph"
        >
          →
        </button>
      </div>

      <div className="gallery-entrance" style={{ display: 'flex', justifyContent: 'center' }}>
        <button type="button" className="btn-primary anim-pulse-glow" onClick={onContinueNext}>
          {gallery.nextLabel}
        </button>
      </div>

      {/* High-Resolution Lightbox Inspection */}
      <dialog
        ref={dialogRef}
        className="editorial-dialog"
        aria-labelledby="gallery-lightbox-title"
        onCancel={(e) => {
          e.preventDefault();
          setLightboxIdx(null);
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) setLightboxIdx(null);
        }}
      >
        {currentModalPhoto && (
          <div className="reveal-card anim-card-emerge">
            {currentModalPhoto.date && <span className="eyebrow">{currentModalPhoto.date}</span>}
            <div className="reveal-photo-frame">
              <div className="reveal-photo-img-wrap">
                <img
                  src={currentModalPhoto.image}
                  alt={currentModalPhoto.caption || `Memory ${lightboxIdx + 1}`}
                  className="reveal-photo-img"
                  style={{
                    objectPosition:
                      currentModalPhoto.objectPosition || 'center center',
                  }}
                />
              </div>
              {currentModalPhoto.caption && (
                <p className="handwritten-note" style={{ margin: '0.75rem 0 0', color: '#1D262B' }}>
                  {currentModalPhoto.caption}
                </p>
              )}
            </div>
            <h2 id="gallery-lightbox-title" className="visually-hidden">
              {currentModalPhoto.caption || `Memory ${lightboxIdx + 1}`}
            </h2>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() =>
                  setLightboxIdx((prev) => (prev - 1 + count) % count)
                }
                aria-label="Previous photograph"
              >
                ← Prev
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setLightboxIdx(null)}
                autoFocus
              >
                Close
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() =>
                  setLightboxIdx((prev) => (prev + 1) % count)
                }
                aria-label="Next photograph"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}

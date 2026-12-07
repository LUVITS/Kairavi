import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { birthdayConfig } from '../data/birthdayConfig';

export default function WelcomeScreen({
  isDesktopLike,
  reducedMotion = false,
  onChooseDesktop,
  onChooseMobile,
  onSkipIntro,
  onJumpDroneShow,
}) {
  const { welcome } = birthdayConfig;
  const dialogRef = useRef(null);
  const cardRef = useRef(null);
  const [copied, setCopied] = useState(false);

  // Staggered GSAP entrance choreography
  useEffect(() => {
    const el = cardRef.current;
    if (!el || reducedMotion) return undefined;

    const ctx = gsap.context(() => {
      gsap.from('.welcome-stagger', {
        y: 26,
        opacity: 0,
        filter: 'blur(6px)',
        duration: 0.78,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'filter,transform',
      });
    }, el);

    return () => ctx.revert();
  }, [reducedMotion]);

  // Subtle 3D perspective tilt on desktop pointer move
  const handleCardPointerMove = (e) => {
    if (!isDesktopLike || reducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -5;
    const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 6;
    cardRef.current.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  };

  const handleCardPointerLeave = () => {
    if (!cardRef.current) return;
    cardRef.current.style.transform = 'rotateX(0deg) rotateY(0deg)';
  };

  const handlePrimaryClick = () => {
    if (isDesktopLike) {
      onChooseDesktop();
    } else if (dialogRef.current && typeof dialogRef.current.showModal === 'function') {
      dialogRef.current.showModal();
    } else {
      onChooseDesktop();
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  const closeLaptopModal = () => {
    dialogRef.current?.close();
  };

  return (
    <section className="welcome-scene" aria-labelledby="welcome-heading">
      <div
        ref={cardRef}
        className="welcome-card glass-panel"
        onPointerMove={handleCardPointerMove}
        onPointerLeave={handleCardPointerLeave}
      >
        <span className="eyebrow welcome-stagger">{welcome.eyebrow}</span>

        {/* Orbital Star Crest + Animated Laptop Preview Illustration */}
        <div className="welcome-orbit-wrap welcome-stagger">
          <div className="welcome-orbit-ring anim-orbit" aria-hidden="true" />
          <svg
            className="laptop-illustration anim-float"
            viewBox="0 0 260 178"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="screenGrad" x1="36" y1="22" x2="224" y2="128" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#122B37" />
                <stop offset="52%" stopColor="#091720" />
                <stop offset="100%" stopColor="#183540" />
              </linearGradient>
              <linearGradient id="chassisGrad" x1="0" y1="0" x2="260" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#7CE0C3" stopOpacity="0.6" />
                <stop offset="50%" stopColor="#F4CE86" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#F29F9E" stopOpacity="0.68" />
              </linearGradient>
              <radialGradient id="screenAura" cx="50%" cy="50%" r="55%">
                <stop offset="0%" stopColor="#F4CE86" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#F4CE86" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Ambient glow pool beneath laptop */}
            <ellipse cx="130" cy="158" rx="98" ry="13" fill="#F4CE86" opacity="0.16" />

            {/* Orbiting mini stars outside screen */}
            <path d="M24 62l2.2 5.4L31.6 70l-5.4 2.2L24 77.6l-2.2-5.4L16.4 70l5.4-2.6Z" fill="#F4CE86" opacity="0.85" />
            <path d="M236 44l1.8 4.4 4.4 1.8-4.4 1.8-1.8 4.4-1.8-4.4-4.4-1.8 4.4-1.8Z" fill="#F29F9E" opacity="0.88" />
            <circle cx="228" cy="112" r="2.2" fill="#7CE0C3" opacity="0.75" />

            {/* Lid bezel */}
            <rect
              x="38"
              y="18"
              width="184"
              height="118"
              rx="15"
              fill="#0A1720"
              stroke="url(#chassisGrad)"
              strokeWidth="2"
            />

            {/* Screen */}
            <rect x="46" y="26" width="168" height="102" rx="9" fill="url(#screenGrad)" />
            <circle cx="130" cy="76" r="46" fill="url(#screenAura)" />

            {/* Crescent Moon & Mini Constellation inside screen */}
            <path
              d="M168 41a15 15 0 1 0 15 22 11.8 11.8 0 0 1-15-22Z"
              fill="#F4CE86"
              opacity="0.94"
            />
            <circle cx="76" cy="46" r="1.8" fill="#FFF8F0" opacity="0.85" />
            <circle cx="94" cy="56" r="1.3" fill="#F29F9E" opacity="0.85" />
            <circle cx="190" cy="48" r="1.7" fill="#7CE0C3" opacity="0.85" />
            <circle cx="66" cy="96" r="1.5" fill="#F4CE86" opacity="0.78" />

            {/* Twin Floating Balloons inside Laptop Preview */}
            <ellipse cx="114" cy="69" rx="14" ry="18" fill="#F29F9E" opacity="0.94" />
            <ellipse cx="109" cy="62" rx="3.8" ry="5.5" fill="#FFF8F0" opacity="0.45" />
            <path d="M114 87q2 10-3 20" stroke="#F4CE86" strokeWidth="1.2" strokeLinecap="round" />

            <ellipse cx="136" cy="79" rx="11" ry="14" fill="#7CE0C3" opacity="0.9" />
            <ellipse cx="132" cy="74" rx="2.8" ry="4" fill="#FFF8F0" opacity="0.42" />
            <path d="M136 93q-2 8 2 16" stroke="#FFF8F0" strokeOpacity="0.65" strokeWidth="1.1" strokeLinecap="round" />

            {/* Golden sparkle burst & tiny celebration cake preview on screen */}
            <path d="M98 86l1.5 3.6L103 91l-3.5 1.4L98 96l-1.5-3.6L93 91l3.5-1.4Z" fill="#F4CE86" />
            <rect x="66" y="88" width="22" height="12" rx="3" fill="#F7E7CE" opacity="0.88" />
            <rect x="69" y="81" width="16" height="8" rx="2.5" fill="#F29F9E" opacity="0.9" />
            <line x1="77" y1="74" x2="77" y2="81" stroke="#FFF8F0" strokeWidth="1.4" />
            <circle cx="77" cy="72" r="2.2" fill="#F4CE86" />

            {/* Subtle inner bezel reflection frame */}
            <rect
              x="46"
              y="26"
              width="168"
              height="102"
              rx="9"
              fill="none"
              stroke="rgba(244, 206, 134, 0.25)"
              strokeWidth="0.9"
            />

            {/* Laptop Base */}
            <path
              d="M20 140h220a4 4 0 0 1 4 4v2a11 11 0 0 1-11 11H27a11 11 0 0 1-11-11v-2a4 4 0 0 1 4-4Z"
              fill="#0E212B"
              stroke="url(#chassisGrad)"
              strokeWidth="1.6"
            />
            <rect x="110" y="141" width="40" height="4" rx="2" fill="#F4CE86" opacity="0.6" />
          </svg>
        </div>

        <h1 id="welcome-heading" className="display-title welcome-stagger">
          {welcome.heading}
        </h1>

        <p className="section-subtitle welcome-stagger">{welcome.subheading}</p>

        {/* Detailed Chapter Teaser Strip */}
        <div className="welcome-chapter-strip welcome-stagger" aria-hidden="true">
          <span>Balloons</span>
          <span className="strip-dot" />
          <span>Candle Wish</span>
          <span className="strip-dot" />
          <span>Letter</span>
          <span className="strip-dot" />
          <span>Memories</span>
          <span className="strip-dot" />
          <span>Drone Sky</span>
        </div>

        <div className="welcome-actions welcome-stagger">
          <button
            type="button"
            className="btn-primary anim-pulse-glow"
            onClick={handlePrimaryClick}
          >
            {welcome.laptopButton}
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={onChooseMobile}
          >
            {welcome.mobileButton}
          </button>
        </div>

        <p className="welcome-hint welcome-stagger">
          {isDesktopLike ? welcome.desktopContinueHint : welcome.laptopHint}
        </p>

        <div
          className="welcome-stagger"
          style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', justifyContent: 'center' }}
        >
          <button
            type="button"
            className="btn-ghost"
            onClick={onSkipIntro}
          >
            {welcome.skipIntroLabel}
          </button>
          <button
            type="button"
            className="btn-ghost"
            style={{ color: 'var(--accent-cyan)' }}
            onClick={onJumpDroneShow}
          >
            Launch Drone Light Show ✨
          </button>
        </div>
      </div>

      {/* Laptop Recommendation Modal for Phone Visitors */}
      <dialog
        ref={dialogRef}
        className="editorial-dialog"
        aria-labelledby="laptop-modal-title"
      >
        <div className="laptop-modal-card glass-panel">
          <span className="eyebrow">Best Viewed Wide</span>
          <h2 id="laptop-modal-title" className="section-heading">
            Save This Link for Your Laptop
          </h2>
          <p className="section-subtitle">{welcome.laptopHint}</p>

          <div className="copy-link-row">
            <input
              type="text"
              readOnly
              value={typeof window !== 'undefined' ? window.location.href : ''}
              aria-label="Surprise link URL"
            />
            <button
              type="button"
              className="btn-secondary"
              style={{ minBlockSize: '40px', padding: '0.45rem 1rem', fontSize: '0.82rem' }}
              onClick={handleCopyUrl}
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>

          <div className="welcome-actions" style={{ marginTop: '0.5rem' }}>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                closeLaptopModal();
                onChooseMobile();
              }}
            >
              Continue Right Here Instead
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={closeLaptopModal}
            >
              Close
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}

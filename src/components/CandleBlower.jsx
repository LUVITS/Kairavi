import { birthdayConfig } from '../data/birthdayConfig';

export default function CandleBlower({
  extinguished,
  isBlowingOut = false,
  onTouchBlow,
  onContinueNext,
}) {
  const { cake } = birthdayConfig;

  if (extinguished) {
    return (
      <div className="cake-controls anim-card-emerge">
        <p className="section-subtitle" style={{ margin: 0, maxWidth: '46ch' }}>
          {cake.postBlowSubtext}
        </p>

        <button
          type="button"
          className="btn-primary anim-pulse-glow"
          onClick={onContinueNext}
        >
          {cake.nextLabel}
        </button>
      </div>
    );
  }

  return (
    <div className="cake-controls">
      <button
        type="button"
        className="btn-primary anim-pulse-glow"
        onClick={onTouchBlow}
        disabled={isBlowingOut}
      >
        {isBlowingOut ? 'Blowing Out Candles...' : cake.touchButtonLabel}
      </button>

      <p style={{ fontSize: '0.82rem', color: 'var(--text-subtle)', margin: 0 }}>
        {cake.swipeHint}
      </p>
    </div>
  );
}

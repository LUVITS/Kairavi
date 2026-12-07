import { forwardRef } from 'react';

const BALLOON_PALETTES = {
  pink: { main: '#FAD1D4', mid: '#F29F9E', deep: '#9E4852', rim: '#FFF8F0' },
  cyan: { main: '#C4F5E8', mid: '#7CE0C3', deep: '#1E7360', rim: '#FFFFFF' },
  coral: { main: '#FFD2BD', mid: '#F49C74', deep: '#A34824', rim: '#FFF8F0' },
  lavender: { main: '#F6E8D5', mid: '#DEC09C', deep: '#7D5C3B', rim: '#FFFFFF' },
  champagne: { main: '#FCECC2', mid: '#F4CE86', deep: '#9B6C1D', rim: '#FFFFFF' },
  plum: { main: '#F3C9D4', mid: '#D47B8F', deep: '#752D41', rim: '#FFF8F0' },
  ivory: { main: '#FFF8F0', mid: '#EADBC8', deep: '#8B745D', rim: '#FFFFFF' },
  gold: { main: '#FFF5CE', mid: '#F4CE86', deep: '#9A6714', rim: '#FFFFFF' },
};

const Balloon = forwardRef(function Balloon(
  { balloon, isPopping, onPop, onHoverChange },
  ref
) {
  const palette = BALLOON_PALETTES[balloon.color] || BALLOON_PALETTES.pink;
  const gradId = `bgrad-${balloon.id}`;
  const isHeart = balloon.type === 'heart';
  const isGlitter = balloon.type === 'mystery' || balloon.style === 'glitter';
  const isMetallic = balloon.type === 'golden' || balloon.type === 'secret';
  const isStars = balloon.style === 'stars';

  const labelByType = {
    memory: 'Memory balloon — tap to pop for a 2-second photo surprise',
    secret: 'Secret message balloon — tap to unfold a hidden note',
    golden: 'Rare golden balloon — tap for a golden celebration surprise',
    heart: 'Heart balloon — tap to release hearts and reveal a framed photo',
    mystery: 'Mystery balloon — something special inside',
  };

  const handleTrigger = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onPop(balloon, {
      clientX: e.clientX || rect.left + rect.width / 2,
      clientY: e.clientY || rect.top + rect.height / 2,
    });
  };

  return (
    <button
      ref={ref}
      type="button"
      className={`balloon-item ${isPopping ? 'balloon-item--popping' : ''}`}
      onClick={handleTrigger}
      onMouseEnter={() => onHoverChange?.(balloon.id, true)}
      onMouseLeave={() => onHoverChange?.(balloon.id, false)}
      onFocus={() => onHoverChange?.(balloon.id, true)}
      onBlur={() => onHoverChange?.(balloon.id, false)}
      aria-label={labelByType[balloon.type] || 'Pop birthday balloon'}
      style={{
        width: `${balloon.size}px`,
      }}
    >
      {balloon.type === 'mystery' && (
        <span className="balloon-mystery-tag">Something inside...</span>
      )}

      <svg
        viewBox="0 0 116 176"
        width="100%"
        fill="none"
        aria-hidden="true"
        className="balloon-item-svg"
        style={{ height: 'auto', overflow: 'visible' }}
      >
        <defs>
          <radialGradient id={gradId} cx="34%" cy="26%" r="70%">
            <stop offset="0%" stopColor={palette.rim} stopOpacity={isGlitter ? '0.72' : '0.98'} />
            <stop offset="28%" stopColor={palette.main} stopOpacity={isGlitter ? '0.52' : '0.97'} />
            <stop offset="72%" stopColor={palette.mid} stopOpacity={isGlitter ? '0.38' : '0.98'} />
            <stop offset="100%" stopColor={palette.deep} stopOpacity={isGlitter ? '0.56' : '1'} />
          </radialGradient>
        </defs>

        {balloon.type === 'golden' && (
          <g>
            <ellipse cx="58" cy="58" rx="50" ry="56" fill="#F4CE86" opacity="0.28" />
            <ellipse
              cx="58"
              cy="58"
              rx="48"
              ry="16"
              transform="rotate(-22 58 58)"
              stroke="#7CE0C3"
              strokeOpacity="0.65"
              strokeWidth="1.3"
              strokeDasharray="4 4"
            />
            <path d="M104 28l1.6 3.8L110 33l-4.4 1.6L104 38.4l-1.6-3.8L98 33l4.4-1.2Z" fill="#FFF8F0" />
          </g>
        )}

        <path
          d="M58 112 Q 48 128, 60 142 T 54 170"
          stroke={isMetallic ? '#F4CE86' : 'rgba(255, 248, 240, 0.78)'}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <circle
          cx="54"
          cy="170"
          r="2.4"
          fill={isMetallic ? '#7CE0C3' : '#F29F9E'}
          opacity="0.92"
        />

        {isHeart ? (
          <g>
            <path
              d="M58 106 C30 85, 11 64, 11 42 C11 22, 26 11, 43 11 C51 11, 56 16, 58 22 C60 16, 65 11, 73 11 C90 11, 105 22, 105 42 C105 64, 86 85, 58 106 Z"
              fill={`url(#${gradId})`}
              stroke="rgba(255, 248, 240, 0.58)"
              strokeWidth="1.3"
            />
            <ellipse
              cx="34"
              cy="34"
              rx="7.5"
              ry="13"
              transform="rotate(-24 34 34)"
              fill="#FFF8F0"
              opacity="0.52"
            />
          </g>
        ) : (
          <g>
            <path
              d="M58 8 C83 8, 101 28, 101 56 C101 84, 78 106, 58 108 C38 106, 15 84, 15 56 C15 28, 33 8, 58 8 Z"
              fill={`url(#${gradId})`}
              stroke={isGlitter ? '#F4CE86' : 'rgba(255, 248, 240, 0.44)'}
              strokeWidth={isGlitter ? '1.6' : '1.1'}
            />
            <ellipse
              cx="37"
              cy="38"
              rx="8.5"
              ry="17"
              transform="rotate(-18 37 38)"
              fill="#FFF8F0"
              opacity={isMetallic ? '0.66' : '0.46'}
            />
            <circle cx="44" cy="21" r="3.2" fill="#FFF8F0" opacity="0.65" />
          </g>
        )}

        {isGlitter && (
          <g opacity="0.98">
            <circle cx="40" cy="48" r="2.5" fill="#F4CE86" />
            <circle cx="68" cy="36" r="2.8" fill="#F29F9E" />
            <circle cx="55" cy="74" r="2.4" fill="#7CE0C3" />
            <circle cx="76" cy="60" r="2.2" fill="#F7E7CE" />
            <circle cx="47" cy="58" r="1.8" fill="#F49C74" />
            <path d="M62 46l1.7 3.8 3.8 1.7-3.8 1.7-1.7 3.8-1.7-3.8-3.8-1.7 3.8-1.7Z" fill="#FFF8F0" />
          </g>
        )}

        {(isStars || balloon.type === 'golden' || balloon.type === 'secret') && (
          <g fill="#FFF9F5" opacity="0.92">
            <path d="M72 34l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5Z" />
            <path d="M42 72l1.2 2.9 2.9 1.2-2.9 1.2-1.2 2.9-1.2-2.9-2.9-1.2 2.9-1.2Z" />
            {balloon.type === 'secret' && (
              <path d="M56 49h14v10H56z" fill="none" stroke="#FFF9F5" strokeWidth="1.4" opacity="0.85" />
            )}
          </g>
        )}

        <path d="M54 108 L62 108 L58 114 Z" fill={palette.deep} />
      </svg>
    </button>
  );
});

export default Balloon;

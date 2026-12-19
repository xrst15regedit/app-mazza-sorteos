import React from 'react';

interface LogoProps {
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Original MazzaSorteos brand identity:
 * Neon Cyber-Indigo -> Electric Cyan -> Emerald squircle emblem
 * featuring a stylized geometric "M" crown and a 4-point golden AI/magic star.
 */
export const MazzaLogo: React.FC<LogoProps> = ({ showText = true, size = 'md' }) => {
  const iconSize = size === 'lg' ? 46 : size === 'sm' ? 34 : 40;
  const fontSize = size === 'lg' ? 27 : size === 'sm' ? 20 : 23;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: size === 'lg' ? 12 : 10,
        userSelect: 'none',
      }}
    >
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        style={{
          filter: 'drop-shadow(0 4px 12px rgba(6, 182, 212, 0.32))',
          flexShrink: 0,
        }}
      >
        <defs>
          <linearGradient id="mazzaBadgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="52%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
          <linearGradient id="mazzaStarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>

        {/* Rounded squircle base */}
        <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#mazzaBadgeGrad)" />
        <rect
          x="5.5"
          y="5.5"
          width="53"
          height="53"
          rx="14.5"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.5"
        />

        {/* Stylized geometric M */}
        <path
          d="M16 45V23L32 36L48 23V45"
          stroke="#FFFFFF"
          strokeWidth="5.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* 4-point Golden Sparkle Star above the M */}
        <path
          d="M32 10L34.4 15.6L40 18L34.4 20.4L32 26L29.6 20.4L24 18L29.6 15.6L32 10Z"
          fill="url(#mazzaStarGrad)"
        />
      </svg>

      {showText && (
        <span
          style={{
            fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
            fontSize,
            lineHeight: 1,
            letterSpacing: '-0.03em',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span>
            <span style={{ fontWeight: 800, color: 'var(--text-main)' }}>Mazza</span>
            <span className="ms-gradient-text" style={{ fontWeight: 800 }}>
              Sorteos
            </span>
          </span>
        </span>
      )}
    </span>
  );
};

export const SparkleBadgeIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 2L14.6 8.4L21 11L14.6 13.6L12 20L9.4 13.6L3 11L9.4 8.4L12 2Z"
      fill="#F59E0B"
    />
  </svg>
);

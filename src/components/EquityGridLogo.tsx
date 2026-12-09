import React, { useEffect, useState } from 'react';

const BRAND_WORDMARK = 'EquityGrid';

interface TypewriterWordmarkProps {
  className?: string;
  stepDelayMs?: number;
}

/**
 * Animates the pixelated "EquityGrid" wordmark letter-by-letter on mount,
 * then transitions into a continuous sleek neon-cyan / silver blink-pulse.
 */
export const TypewriterWordmark: React.FC<TypewriterWordmarkProps> = ({
  className = '',
  stepDelayMs = 62,
}) => {
  const [visibleCount, setVisibleCount] = useState<number>(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return BRAND_WORDMARK.length;
    }
    return 1;
  });

  useEffect(() => {
    if (visibleCount >= BRAND_WORDMARK.length) return;
    const timer = window.setTimeout(() => {
      setVisibleCount((prev) => Math.min(BRAND_WORDMARK.length, prev + 1));
    }, stepDelayMs);
    return () => window.clearTimeout(timer);
  }, [visibleCount, stepDelayMs]);

  const isFullyTyped = visibleCount >= BRAND_WORDMARK.length;

  return (
    <span
      aria-label={BRAND_WORDMARK}
      className={`inline-flex items-center ${className}`}
    >
      <span
        aria-hidden="true"
        className={`transition-colors duration-300 ${
          isFullyTyped
            ? 'eg-wordmark-blink'
            : 'text-[#0F172A] dark:text-[#F1F5F9]'
        }`}
      >
        {BRAND_WORDMARK.slice(0, visibleCount)}
      </span>
    </span>
  );
};

interface EquityGridLogoProps {
  variant?: 'header' | 'hero';
  showWordmark?: boolean;
}

/**
 * Bespoke futuristic EquityGrid emblem combining an isometric 3D coordinate cube/grid
 * with an upward market pulse vector and animated glowing electric-cyan nodes.
 */
export const EquityGridLogo: React.FC<EquityGridLogoProps> = ({
  variant = 'header',
  showWordmark = true,
}) => {
  if (variant === 'hero') {
    return (
      <div className="relative flex flex-col items-center">
        <div className="eg-emblem-glow eg-glass-card relative w-24 h-24 rounded-2xl border border-[#CBD5E1] dark:border-[#1E2E4D] flex items-center justify-center overflow-hidden">
          <div
            aria-hidden="true"
            className="eg-welcome-scanline pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-transparent via-[#0284C7]/18 dark:via-[#38BDF8]/22 to-transparent border-y border-[#0284C7]/25 dark:border-[#38BDF8]/35"
          />
          <svg
            width="68"
            height="68"
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
            className="relative z-10 text-[#0F172A] dark:text-[#F1F5F9]"
          >
            {/* Isometric 3D Coordinate Cube */}
            <path
              d="M32 6 L54 18.5 L54 45.5 L32 58 L10 45.5 L10 18.5 Z"
              fill="var(--eg-surface)"
              fillOpacity="0.88"
              stroke="currentColor"
              strokeOpacity="0.85"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            {/* Isometric inner axis & grid facets */}
            <path
              d="M10 18.5 L32 31 L54 18.5 M32 31 L32 58"
              stroke="currentColor"
              strokeOpacity="0.22"
              strokeWidth="1.2"
            />
            <path
              d="M21 12.2 L43 24.8 M43 12.2 L21 24.8"
              stroke="currentColor"
              strokeOpacity="0.16"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <path
              d="M10 32 L32 44.5 L54 32"
              stroke="currentColor"
              strokeOpacity="0.18"
              strokeWidth="1"
              strokeDasharray="2 2"
            />

            {/* Sharp Upward Market Pulse Vector Inside Cube */}
            <path
              d="M16 41 L25 32 L32 35.5 L42 22 L48 22"
              pathLength={1}
              stroke="var(--eg-accent)"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="eg-line-draw"
            />

            {/* Animated Glowing Nodes */}
            <circle cx="25" cy="32" r="2.4" fill="currentColor" />
            <circle cx="32" cy="35.5" r="2.4" fill="currentColor" />
            <circle
              cx="48"
              cy="22"
              r="3.2"
              fill="none"
              stroke="var(--eg-accent)"
              strokeWidth="1.4"
              className="eg-radar-ring"
            />
            <circle cx="48" cy="22" r="3" fill="var(--eg-accent)" />
            <circle cx="32" cy="6" r="2" fill="var(--eg-accent)" opacity="0.85" />
          </svg>
        </div>

        {showWordmark && (
          <TypewriterWordmark className="mt-3 font-pixel text-xs sm:text-sm" />
        )}
      </div>
    );
  }

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="26"
        height="26"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0 text-[#0F172A] dark:text-[#F1F5F9]"
      >
        <path
          d="M16 3 L27.5 9.5 L27.5 22.5 L16 29 L4.5 22.5 L4.5 9.5 Z"
          fill="var(--eg-card-solid)"
          stroke="currentColor"
          strokeOpacity="0.8"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M4.5 9.5 L16 16 L27.5 9.5 M16 16 L16 29"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth="1.1"
        />
        <path
          d="M8.5 20.5 L13 16 L16.5 17.8 L21.5 11 L24 11"
          stroke="var(--eg-accent)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="11" r="2" fill="var(--eg-accent)" />
      </svg>

      {showWordmark && (
        <TypewriterWordmark className="font-pixel text-base sm:text-lg" />
      )}
    </span>
  );
};

import React from 'react';

/**
 * Animated digital quant graph-wave & neural node illustration for the Home landing stage
 * Automatically adapts to Light Mode and Dark Blue Quant Mode via CSS variables.
 */
export const MonochromeHeroIllustration: React.FC = () => {
  return (
    <svg
      viewBox="0 0 640 160"
      fill="none"
      aria-hidden="true"
      className="w-full max-w-[600px] h-auto mx-auto select-none"
    >
      <defs>
        <linearGradient id="egHeroWaveFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" style={{ stopColor: 'var(--eg-accent)', stopOpacity: 0.18 }} />
          <stop offset="100%" style={{ stopColor: 'var(--eg-accent)', stopOpacity: 0 }} />
        </linearGradient>
      </defs>

      {/* Subtle horizontal coordinate rails */}
      <line x1="20" y1="40" x2="620" y2="40" stroke="var(--eg-border)" strokeOpacity="0.45" strokeDasharray="3 4" />
      <line x1="20" y1="80" x2="620" y2="80" stroke="var(--eg-border)" strokeOpacity="0.45" strokeDasharray="3 4" />
      <line x1="20" y1="120" x2="620" y2="120" stroke="var(--eg-border)" strokeOpacity="0.45" strokeDasharray="3 4" />

      {/* Secondary probability forecast envelope */}
      <path
        d="M420 66 L500 50 L595 32 L595 78 L500 72 L420 66 Z"
        fill="var(--eg-accent)"
        fillOpacity="0.1"
      />
      <path
        d="M420 66 L500 50 L595 32"
        stroke="var(--eg-accent)"
        strokeOpacity="0.55"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      <path
        d="M420 66 L500 72 L595 78"
        stroke="var(--eg-border)"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />

      {/* Area under main quant wave */}
      <path
        d="M28 118 C95 112, 130 84, 195 92 C255 99, 290 58, 350 70 C382 76, 400 68, 420 66 L420 138 L28 138 Z"
        fill="url(#egHeroWaveFill)"
        className="eg-area-fade"
      />

      {/* Animated primary quant trajectory line */}
      <path
        d="M28 118 C95 112, 130 84, 195 92 C255 99, 290 58, 350 70 C382 76, 400 68, 420 66"
        pathLength={1}
        stroke="var(--eg-text)"
        strokeWidth="2.2"
        strokeLinecap="round"
        className="eg-line-draw"
      />

      {/* Projected median dashed path */}
      <path
        d="M420 66 L500 60 L595 52"
        stroke="var(--eg-accent)"
        strokeWidth="1.8"
        strokeDasharray="5 4"
      />

      {/* Verified Agent Nodes */}
      <circle cx="195" cy="92" r="4" fill="var(--eg-card)" stroke="var(--eg-text)" strokeWidth="1.75" />
      <circle cx="350" cy="70" r="4" fill="var(--eg-card)" stroke="var(--eg-text)" strokeWidth="1.75" />

      {/* Live Electric-Cyan Radar Pulse Node */}
      <circle
        cx="420"
        cy="66"
        r="5"
        fill="none"
        stroke="var(--eg-accent)"
        strokeWidth="1.5"
        className="eg-radar-ring"
      />
      <circle cx="420" cy="66" r="4.5" fill="var(--eg-accent)" stroke="var(--eg-card)" strokeWidth="1.5" />
      <circle cx="595" cy="52" r="3.5" fill="var(--eg-accent)" fillOpacity="0.7" />
    </svg>
  );
};

/**
 * Sleek isometric 8-pillar system architecture illustration for About section
 */
export const MonochromeArchIllustration: React.FC = () => {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      aria-hidden="true"
      className="w-full max-w-[220px] h-auto shrink-0 select-none"
    >
      {/* Stacked Filing & Verification Layers */}
      <path
        d="M120 18 L206 54 L120 90 L34 54 Z"
        fill="var(--eg-surface)"
        stroke="var(--eg-accent)"
        strokeWidth="1.5"
      />
      <path
        d="M120 48 L206 84 L120 120 L34 84 Z"
        fill="var(--eg-card)"
        stroke="var(--eg-muted)"
        strokeWidth="1.25"
      />
      <path
        d="M120 78 L206 114 L120 150 L34 114 Z"
        fill="var(--eg-surface)"
        stroke="var(--eg-border)"
        strokeWidth="1.25"
        strokeDasharray="4 3"
      />

      {/* Vertical Verification Pillars */}
      <line x1="76" y1="54" x2="76" y2="114" stroke="var(--eg-text)" strokeWidth="1.25" />
      <line x1="164" y1="54" x2="164" y2="114" stroke="var(--eg-text)" strokeWidth="1.25" />
      <line x1="120" y1="90" x2="120" y2="150" stroke="var(--eg-accent)" strokeWidth="1.5" />

      {/* Center Verified Check Node */}
      <circle cx="120" cy="54" r="14" fill="var(--eg-accent)" />
      <path
        d="M114 54 L118.5 58.5 L126.5 49.5"
        stroke="var(--eg-bg)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/**
 * Clean empty-state vector art for filtered views
 */
export const MonochromeEmptyIllustration: React.FC = () => {
  return (
    <svg
      viewBox="0 0 140 100"
      fill="none"
      aria-hidden="true"
      className="w-32 h-auto mx-auto select-none"
    >
      <rect
        x="22"
        y="16"
        width="96"
        height="68"
        rx="12"
        fill="var(--eg-surface)"
        stroke="var(--eg-border)"
        strokeWidth="1.5"
        strokeDasharray="4 3"
      />
      <circle cx="66" cy="48" r="16" stroke="var(--eg-accent)" strokeWidth="1.5" />
      <line
        x1="77"
        y1="59"
        x2="90"
        y2="72"
        stroke="var(--eg-text)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <line x1="59" y1="48" x2="73" y2="48" stroke="var(--eg-muted)" strokeWidth="1.5" />
    </svg>
  );
};

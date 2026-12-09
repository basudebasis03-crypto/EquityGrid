import React from 'react';

const MICRO_PARTICLES = [
  { left: '8%', top: '18%', size: 3, delay: '0s', duration: '9s' },
  { left: '16%', top: '72%', size: 2, delay: '1.2s', duration: '11s' },
  { left: '24%', top: '34%', size: 2.5, delay: '2.4s', duration: '8.5s' },
  { left: '33%', top: '82%', size: 2, delay: '0.6s', duration: '10.5s' },
  { left: '42%', top: '14%', size: 3, delay: '1.8s', duration: '9.5s' },
  { left: '53%', top: '58%', size: 2, delay: '3.1s', duration: '12s' },
  { left: '61%', top: '24%', size: 2.5, delay: '0.9s', duration: '8.8s' },
  { left: '72%', top: '78%', size: 3, delay: '2.2s', duration: '10s' },
  { left: '81%', top: '38%', size: 2, delay: '1.5s', duration: '9.2s' },
  { left: '89%', top: '16%', size: 2.5, delay: '2.9s', duration: '11.4s' },
  { left: '92%', top: '66%', size: 2, delay: '0.4s', duration: '9.8s' },
  { left: '12%', top: '48%', size: 2, delay: '3.4s', duration: '10.2s' },
  { left: '67%', top: '46%', size: 2, delay: '1.1s', duration: '9.4s' },
  { left: '48%', top: '86%', size: 2.5, delay: '2.7s', duration: '11.8s' },
];

/**
 * Full-viewport ambient aurora mesh backdrop with floating micro-particles
 * and a subtle pulsing market sine-wave curve. Zero square grid lines.
 */
export const AmbientBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Drifting Aurora Mesh Orbs — Dark Mode (#0F294A sapphire & #164E63 cyan) / Light Mode (sky-mist & silver) */}
      <div
        className="eg-aurora-a absolute -top-[18%] -left-[12%] w-[58vw] h-[58vw] max-w-[780px] max-h-[780px] rounded-full blur-[95px]
          bg-[radial-gradient(circle,rgba(186,230,253,0.58)_0%,rgba(224,242,254,0.22)_50%,transparent_75%)]
          dark:bg-[radial-gradient(circle,rgba(15,41,74,0.85)_0%,rgba(22,78,99,0.32)_52%,transparent_76%)]"
      />

      <div
        className="eg-aurora-b absolute -bottom-[22%] -right-[10%] w-[56vw] h-[56vw] max-w-[760px] max-h-[760px] rounded-full blur-[105px]
          bg-[radial-gradient(circle,rgba(203,213,225,0.55)_0%,rgba(226,232,240,0.28)_50%,transparent_76%)]
          dark:bg-[radial-gradient(circle,rgba(22,78,99,0.58)_0%,rgba(15,41,74,0.4)_52%,transparent_78%)]"
      />

      <div
        className="eg-aurora-c absolute top-[26%] left-[32%] w-[44vw] h-[44vw] max-w-[600px] max-h-[600px] rounded-full blur-[110px]
          bg-[radial-gradient(circle,rgba(224,242,254,0.5)_0%,rgba(241,245,249,0.2)_55%,transparent_78%)]
          dark:bg-[radial-gradient(circle,rgba(15,41,74,0.52)_0%,rgba(56,189,248,0.1)_55%,transparent_78%)]"
      />

      {/* Faint Floating Micro-Particles */}
      {MICRO_PARTICLES.map((p, idx) => (
        <span
          key={idx}
          style={{
            left: p.left,
            top: p.top,
            width: `${p.size}px`,
            height: `${p.size}px`,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
          className="eg-particle absolute rounded-full bg-[#0284C7]/25 dark:bg-[#38BDF8]/40"
        />
      ))}

      {/* Subtle Animated Market Sine-Wave Curve Softly Pulsing Across Backdrop */}
      <svg
        viewBox="0 0 1440 360"
        preserveAspectRatio="none"
        className="eg-sine-wave absolute inset-x-0 bottom-[6%] w-full h-[220px] sm:h-[280px]"
      >
        <defs>
          <linearGradient id="egBackdropWaveStroke" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--eg-accent)" stopOpacity="0" />
            <stop offset="28%" stopColor="var(--eg-accent)" stopOpacity="0.28" />
            <stop offset="68%" stopColor="var(--eg-accent)" stopOpacity="0.34" />
            <stop offset="100%" stopColor="var(--eg-accent)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="egBackdropWaveFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--eg-accent)" stopOpacity="0.1" />
            <stop offset="100%" stopColor="var(--eg-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d="M0 245 C 180 215, 290 275, 470 210 C 650 145, 790 225, 975 160 C 1150 98, 1290 155, 1440 112 L 1440 360 L 0 360 Z"
          fill="url(#egBackdropWaveFill)"
        />
        <path
          d="M0 245 C 180 215, 290 275, 470 210 C 650 145, 790 225, 975 160 C 1150 98, 1290 155, 1440 112"
          pathLength={1}
          fill="none"
          stroke="url(#egBackdropWaveStroke)"
          strokeWidth="1.75"
          className="eg-line-draw"
        />
        <path
          d="M0 278 C 210 250, 340 298, 540 238 C 720 184, 860 248, 1050 198 C 1220 152, 1340 184, 1440 158"
          fill="none"
          stroke="url(#egBackdropWaveStroke)"
          strokeOpacity="0.45"
          strokeWidth="1"
          strokeDasharray="6 6"
        />
      </svg>
    </div>
  );
};

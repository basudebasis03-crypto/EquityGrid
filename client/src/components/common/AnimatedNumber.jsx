import React, { useEffect, useRef, useState } from 'react';

export const AnimatedNumber = ({
  value,
  decimals = 2,
  prefix = '',
  suffix = '',
  locale = 'en-IN',
  durationMs = 420,
  className = '',
}) => {
  const safeVal = Number.isFinite(Number(value)) ? Number(value) : 0;
  const [display, setDisplay] = useState(safeVal);
  const prevRef = useRef(safeVal * 0.94);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplay(safeVal);
      prevRef.current = safeVal;
      return;
    }

    const startVal = prevRef.current;
    const delta = safeVal - startVal;
    if (Math.abs(delta) < 0.0001) {
      setDisplay(safeVal);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(startVal + delta * eased);

      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplay(safeVal);
        prevRef.current = safeVal;
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      prevRef.current = safeVal;
    };
  }, [safeVal, durationMs]);

  const formatted = display.toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};

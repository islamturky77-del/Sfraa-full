'use client';

/**
 * Unified motion layer for Sfraa (preview branch: ui-libraries-preview).
 *
 * One easing curve and duration band for the whole app so every surface
 * moves the same calm way: cubic-bezier(0.22, 1, 0.36, 1) over
 * 240–320ms. MotionConfig reducedMotion="user" disables transform
 * animations when the OS asks for reduced motion, and NumberFlow
 * respects the same preference internally.
 */
import { LazyMotion, MotionConfig, domAnimation, m } from 'motion/react';
import NumberFlow from '@number-flow/react';

export const SFRAA_EASE = [0.22, 1, 0.36, 1] as const;
export const SFRAA_TRANSITION = { duration: 0.28, ease: SFRAA_EASE };

export function MotionShell({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={SFRAA_TRANSITION}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}

/** Card/section entrance: soft rise + fade the first time it scrolls in. */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ ...SFRAA_TRANSITION, delay }}
    >
      {children}
    </m.div>
  );
}

/** Press feedback for tappable cards/buttons: gentle 0.97 scale. */
export function TapScale({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <m.div className={className} whileTap={{ scale: 0.97 }} transition={{ duration: 0.16, ease: SFRAA_EASE }}>
      {children}
    </m.div>
  );
}

/**
 * Animated odometer number (NumberFlow). Display only — values come
 * from the same data as before; no points/prize rules change.
 * Rendered LTR so digits and grouping stay stable inside RTL text.
 */
export function AnimatedNumber({
  value,
  prefix,
  suffix,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
}) {
  return (
    <span dir="ltr" style={{ display: 'inline-block', fontVariantNumeric: 'tabular-nums' }}>
      <NumberFlow value={value} locales="en-US" prefix={prefix} suffix={suffix} />
    </span>
  );
}

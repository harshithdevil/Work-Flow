export const MOTION_SCALE = 1.8;

/** Tap/press micro-feedback intentionally remains snappy at 120ms */
export const TAP_FEEDBACK_MS = 120;

export const ENTRANCE_EASE = [0.22, 1, 0.36, 1] as const;

export function scaledMs(baseMs: number): number {
  return Math.round(baseMs * MOTION_SCALE);
}

export function scaledSec(baseSec: number): number {
  return Number((baseSec * MOTION_SCALE).toFixed(3));
}

export const GENTLE_SPRING = {
  type: 'spring' as const,
  stiffness: Math.round(240 / MOTION_SCALE),
  damping: 26,
  mass: 1.05,
};

export const PAGE_TRANSITION = {
  duration: scaledSec(0.3),
  ease: ENTRANCE_EASE,
};

export const SLIDE_TRANSITION = {
  duration: scaledSec(0.32),
  ease: ENTRANCE_EASE,
};

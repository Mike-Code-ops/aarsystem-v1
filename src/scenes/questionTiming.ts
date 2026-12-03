import { POP_SECONDS } from './ui/motion';

/** Each target pops up this long after the previous one. */
export const TARGET_STAGGER_SECONDS = 0.06;

/**
 * Seconds from the moment a question is set until its last target has finished growing.
 * Only then does the response timer start and the targets take shots, so the animation
 * never counts as thinking time.
 */
export function targetsReadyAfter(targetCount: number): number {
  return Math.max(0, targetCount - 1) * TARGET_STAGGER_SECONDS + POP_SECONDS;
}

/** Delay before target number `index` (from 0) starts to appear. */
export function appearDelay(index: number): number {
  return index * TARGET_STAGGER_SECONDS;
}

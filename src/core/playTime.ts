import type { Clock } from './types';

/** The longest a session can be played, as the thesis sets it: 10 minutes. */
export const SESSION_TIME_LIMIT_MS = 10 * 60 * 1000;

/**
 * Time actually played in a session, never shown to the child. It starts with the first
 * question (the tutorial never counts) and stops while the game is paused.
 */
export interface PlayTimer {
  readonly limitMs: number;
  /** When the first question appeared; undefined until then. */
  readonly startedAt?: number;
  readonly pausedMs: number;
  /** When the current pause started; undefined while the game runs. */
  readonly pausedAt?: number;
}

export function createPlayTimer(limitMs: number = SESSION_TIME_LIMIT_MS): PlayTimer {
  return { limitMs, pausedMs: 0 };
}

/** Call when a question appears; only the first call starts the timer. */
export function startPlayTimer(timer: PlayTimer, clock: Clock): PlayTimer {
  return timer.startedAt === undefined ? { ...timer, startedAt: clock() } : timer;
}

/** The same pauses that leave the response time alone: pause menu, settings, confirmations. */
export function pausePlayTimer(timer: PlayTimer, clock: Clock): PlayTimer {
  if (timer.startedAt === undefined || timer.pausedAt !== undefined) {
    return timer;
  }
  return { ...timer, pausedAt: clock() };
}

export function resumePlayTimer(timer: PlayTimer, clock: Clock): PlayTimer {
  if (timer.pausedAt === undefined) {
    return timer;
  }
  return {
    ...timer,
    pausedMs: timer.pausedMs + Math.max(0, clock() - timer.pausedAt),
    pausedAt: undefined,
  };
}

/** Milliseconds played so far, without the pauses (0 before the first question). */
export function playedMs(timer: PlayTimer, clock: Clock): number {
  if (timer.startedAt === undefined) {
    return 0;
  }
  const now = timer.pausedAt ?? clock();
  return Math.max(0, now - timer.startedAt - timer.pausedMs);
}

export function remainingMs(timer: PlayTimer, clock: Clock): number {
  return Math.max(0, timer.limitMs - playedMs(timer, clock));
}

export function isTimeUp(timer: PlayTimer, clock: Clock): boolean {
  return remainingMs(timer, clock) <= 0;
}

/**
 * Whether the session stops for time now. An answer on its way (the arrow flying or its
 * feedback showing) finishes first and counts; the stop comes right after it.
 */
export function shouldStopForTime(
  timer: PlayTimer,
  clock: Clock,
  answerInProgress: boolean,
): boolean {
  return !answerInProgress && isTimeUp(timer, clock);
}

/**
 * The limit from a test setting in seconds (the `limite` page parameter). Anything that is
 * not a positive number keeps the real limit.
 */
export function timeLimitFromSeconds(raw: string | null | undefined): number {
  const seconds = Number(raw);
  return raw && Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : SESSION_TIME_LIMIT_MS;
}

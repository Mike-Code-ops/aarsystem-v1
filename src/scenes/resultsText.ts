import { correctCount } from '../core/session';
import type { SessionState } from '../core/types';

/** Minutes and seconds, like a game clock: 0:05, 4:32, 10:00. */
export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/**
 * The hits on the results. A session stopped by the time limit says only how many, so it
 * never sounds like questions were left undone.
 */
export function scoreLine(session: SessionState): string {
  const hits = correctCount(session);
  return session.endReason === 'timeUp'
    ? `Aciertos: ${hits}`
    : `Aciertos: ${hits} de ${session.exercises.length}`;
}

/** The play time of the session (no tutorial, no pauses), only if the option is on. */
export function timeLine(playedMs: number): string {
  return `Tiempo: ${formatClock(playedMs / 1000)}`;
}

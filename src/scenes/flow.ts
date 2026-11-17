import { generateExercises } from '../core/exercises';
import { QUESTIONS_PER_SESSION, createSession } from '../core/session';
import type { SessionState } from '../core/types';
import { GameScene } from './GameScene';
import { ResultsScene } from './ResultsScene';
import type { SceneManager } from './SceneManager';
import { WelcomeScene } from './WelcomeScene';

// The order of the screens lives here, so each scene only knows its own callbacks.
export function showWelcome(manager: SceneManager): void {
  manager.show((context) => new WelcomeScene(context, { onStart: () => showGame(manager) }));
}

function showGame(manager: SceneManager): void {
  manager.show((context) => {
    const session = createSession(generateExercises(QUESTIONS_PER_SESSION, Math.random));
    return new GameScene(context, session, {
      onFinish: (finished) => showResults(manager, finished),
    });
  });
}

function showResults(manager: SceneManager, session: SessionState): void {
  manager.show(
    (context) => new ResultsScene(context, session, { onPlayAgain: () => showGame(manager) }),
  );
}

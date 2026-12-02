import { listForSession } from '../core/exerciseLists';
import { getFactorSet, type FactorSetId } from '../core/factorSets';
import { createSession } from '../core/session';
import type { SessionState } from '../core/types';
import { GameScene } from './GameScene';
import { ResultsScene } from './ResultsScene';
import type { SceneManager } from './SceneManager';
import { SessionScene } from './SessionScene';
import { WelcomeScene } from './WelcomeScene';

// The order of the screens lives here, so each scene only knows its own callbacks.
export function showWelcome(manager: SceneManager): void {
  manager.show(
    (context) =>
      new WelcomeScene(context, { onChooseSet: (setId) => showSessionChoice(manager, setId) }),
  );
}

function showSessionChoice(manager: SceneManager, setId: FactorSetId): void {
  manager.show(
    (context) =>
      new SessionScene(context, getFactorSet(setId), {
        onChooseSession: (session) => showGame(manager, setId, session),
        onBack: () => showWelcome(manager),
      }),
  );
}

function showGame(manager: SceneManager, setId: FactorSetId, session: number): void {
  manager.show((context) => {
    // The session keeps the list id (exercise_list), so the result says which list was played.
    const state = createSession(listForSession(setId, session));
    return new GameScene(context, state, {
      onFinish: (finished) => showResults(manager, finished),
    });
  });
}

function showResults(manager: SceneManager, session: SessionState): void {
  manager.show(
    (context) => new ResultsScene(context, session, { onPlayAgain: () => showWelcome(manager) }),
  );
}

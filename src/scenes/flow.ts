import { listForFactorSet } from '../core/exerciseLists';
import type { FactorSetId } from '../core/factorSets';
import { createSession } from '../core/session';
import type { SessionState } from '../core/types';
import { GameScene } from './GameScene';
import { ResultsScene } from './ResultsScene';
import type { SceneManager } from './SceneManager';
import { WelcomeScene } from './WelcomeScene';

// The order of the screens lives here, so each scene only knows its own callbacks.
export function showWelcome(manager: SceneManager): void {
  manager.show(
    (context) => new WelcomeScene(context, { onChooseSet: (setId) => showGame(manager, setId) }),
  );
}

function showGame(manager: SceneManager, setId: FactorSetId): void {
  manager.show((context) => {
    const session = createSession(listForFactorSet(setId));
    return new GameScene(context, session, {
      onFinish: (finished) => showResults(manager, finished),
    });
  });
}

function showResults(manager: SceneManager, session: SessionState): void {
  manager.show(
    (context) => new ResultsScene(context, session, { onPlayAgain: () => showWelcome(manager) }),
  );
}

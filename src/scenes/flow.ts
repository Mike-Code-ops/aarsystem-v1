import { listForSession } from '../core/exerciseLists';
import { getFactorSet, type FactorSetId } from '../core/factorSets';
import { createSession } from '../core/session';
import type { SessionState } from '../core/types';
import { GameScene } from './GameScene';
import { ResultsScene } from './ResultsScene';
import type { SceneManager } from './SceneManager';
import { SessionScene } from './SessionScene';
import { TutorialScene } from './TutorialScene';
import { WelcomeScene } from './WelcomeScene';

export interface FlowOptions {
  /** Receives every session when it ends, complete or incomplete (saved from D7 on). */
  readonly onSessionEnd: (session: SessionState) => void;
}

export interface Flow {
  showWelcome(): void;
}

// The order of the screens lives here, so each scene only knows its own callbacks.
export function createFlow(manager: SceneManager, { onSessionEnd }: FlowOptions): Flow {
  const showWelcome = (): void =>
    manager.show((context) => new WelcomeScene(context, { onChooseSet: showSessionChoice }));

  const showSessionChoice = (setId: FactorSetId): void =>
    manager.show(
      (context) =>
        new SessionScene(context, getFactorSet(setId), {
          onChooseSession: (session) => showTutorialOffer(setId, session),
          onBack: showWelcome,
        }),
    );

  // Offered before every game; from D9 on, only the first time for each child.
  const showTutorialOffer = (setId: FactorSetId, session: number): void =>
    manager.show(
      (context) => new TutorialScene(context, { onDone: () => showGame(setId, session) }),
    );

  const showGame = (setId: FactorSetId, session: number): void =>
    manager.show((context) => {
      // The session keeps the list id (exercise_list), so the result says which list was played.
      const state = createSession(listForSession(setId, session), context.shootingMode());
      return new GameScene(context, state, {
        onSessionEnd,
        onFinish: showResults,
        onExit: showWelcome,
      });
    });

  const showResults = (session: SessionState): void =>
    manager.show((context) => new ResultsScene(context, session, { onPlayAgain: showWelcome }));

  return { showWelcome };
}

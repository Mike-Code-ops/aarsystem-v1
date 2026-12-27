import { listForSession } from '../core/exerciseLists';
import { getFactorSet, type FactorSetId } from '../core/factorSets';
import { createSession } from '../core/session';
import type { SessionState } from '../core/types';
import { DifficultyScene } from './DifficultyScene';
import { type GameOptions, GameScene } from './GameScene';
import { ResultsScene } from './ResultsScene';
import type { SceneManager } from './SceneManager';
import { SessionScene } from './SessionScene';
import { TutorialScene } from './TutorialScene';
import type { SceneContext } from './types';
import { WelcomeScene } from './WelcomeScene';

export interface FlowOptions extends GameOptions {
  /** Receives every session when it ends, complete or incomplete (saved from D7 on). */
  readonly onSessionEnd: (session: SessionState) => void;
}

export interface Flow {
  showWelcome(): void;
}

// The order of the screens lives here, so each scene only knows its own callbacks:
// welcome, tutorial offer, difficulty, session, game, results.
export function createFlow(manager: SceneManager, options: FlowOptions): Flow {
  const { onSessionEnd, ...gameOptions } = options;
  const tutorial = (context: SceneContext): TutorialScene =>
    new TutorialScene(context, { onDone: showDifficulty });

  // Inside VR, entering it already was "Iniciar": the tutorial offer is the first screen.
  const showWelcome = (): void =>
    manager.show((context) =>
      context.modality() === 'xr'
        ? tutorial(context)
        : new WelcomeScene(context, { onStart: showTutorialOffer }),
    );

  // Offered before every game; from D9 on, only the first time for each child.
  const showTutorialOffer = (): void => manager.show(tutorial);

  const showDifficulty = (): void =>
    manager.show(
      (context) =>
        new DifficultyScene(context, { onChooseSet: showSessionChoice, onBack: showWelcome }),
    );

  const showSessionChoice = (setId: FactorSetId): void =>
    manager.show(
      (context) =>
        new SessionScene(context, getFactorSet(setId), {
          onChooseSession: (session) => showGame(setId, session),
          onBack: showDifficulty,
        }),
    );

  const showGame = (setId: FactorSetId, session: number): void =>
    manager.show((context) => {
      // The session keeps the list id (exercise_list), so the result says which list was played.
      const state = createSession(listForSession(setId, session), context.shootingMode());
      return new GameScene(
        context,
        state,
        { onSessionEnd, onFinish: showResults, onExit: showWelcome },
        gameOptions,
      );
    });

  const showResults = (session: SessionState, playedMs: number): void =>
    manager.show(
      (context) => new ResultsScene(context, session, playedMs, { onPlayAgain: showDifficulty }),
    );

  return { showWelcome };
}

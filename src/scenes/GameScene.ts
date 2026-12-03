import { Scene } from 'three';
import {
  currentExercise,
  currentQuestionNumber,
  endSessionEarly,
  isFinished,
  markQuestionShown,
  pauseQuestionTimer,
  resumeQuestionTimer,
  submitAnswer,
} from '../core/session';
import type { Clock, Exercise, SessionState } from '../core/types';
import { AimController, type ShootTarget, type Shot } from './AimController';
import { createShadowDiscs } from './environment/shadows';
import { appearDelay, targetsReadyAfter } from './questionTiming';
import { Arrow, bowPosition } from './objects/Arrow';
import { ArcheryTarget } from './objects/ArcheryTarget';
import { Confetti } from './objects/Confetti';
import type { AppScene, SceneContext } from './types';
import { createButton } from './ui/Button';
import { OverlayMenu } from './ui/OverlayMenu';
import { PopIn } from './ui/PopIn';
import { SettingsMenu } from './ui/SettingsMenu';
import { TextPanel, type TextLine } from './ui/TextPanel';

const TARGET_X = [-2.7, -0.9, 0.9, 2.7];
const TARGET_DISTANCE = 5;
const FEEDBACK_SECONDS = 1.5;
/** Each target pops up a moment after the previous one. */
const clock: Clock = () => performance.now();

export interface GameActions {
  /** Called once when the session ends: complete, ended from the pause menu or interrupted. */
  onSessionEnd(session: SessionState): void;
  onFinish(session: SessionState): void;
  onExit(): void;
}

type Phase = 'appearing' | 'question' | 'flying' | 'feedback' | 'paused';
type Overlay = 'pause' | 'settings' | 'confirm';

export class GameScene implements AppScene {
  readonly scene = new Scene();
  private readonly aim: AimController;
  private readonly question = new TextPanel(3.6, 1, [{ text: '', size: 0.6 }]);
  private readonly progress = new TextPanel(2.4, 0.45, [{ text: '', size: 0.5 }]);
  private readonly targets = TARGET_X.map(() => new ArcheryTarget());
  private readonly targetShots: ShootTarget[];
  private readonly pauseButton = createButton('Pausa', 1.1, 0.45, () => this.requestPause(), 0.1);
  private readonly overlays: Record<Overlay, OverlayMenu | SettingsMenu>;
  private readonly arrow = new Arrow();
  private readonly confetti = new Confetti();
  private readonly panelsPop: PopIn[];
  private readonly questionPop: PopIn;
  private phase: Phase = 'appearing';
  private phaseBeforePause: Phase = 'appearing';
  private appearingLeft = 0;
  private glowing?: ArcheryTarget;
  private feedbackLeft = 0;
  private pauseRequested = false;
  private ended = false;

  constructor(
    private readonly context: SceneContext,
    private session: SessionState,
    private readonly actions: GameActions,
  ) {
    this.question.mesh.position.set(0, 3, -TARGET_DISTANCE);
    this.progress.mesh.position.set(0, 3.85, -TARGET_DISTANCE);
    // Up and to the side of the panel, far from the targets so it is not shot by mistake.
    this.pauseButton.panel.mesh.position.set(3, 3.85, -TARGET_DISTANCE);
    this.overlays = {
      pause: new OverlayMenu(
        'Pausa',
        [
          { label: 'Seguir jugando', onPress: () => this.resume() },
          { label: 'Configuración', onPress: () => this.showOverlay('settings') },
          { label: 'Terminar sesión', onPress: () => this.showOverlay('confirm') },
        ],
        { width: 3.4, direction: 'column' },
      ),
      settings: new SettingsMenu(context.settings, () => this.showOverlay('pause')),
      confirm: new OverlayMenu(
        '¿Quieres terminar?',
        [
          { label: 'Sí, salir', onPress: () => this.leave() },
          { label: 'No, seguir', onPress: () => this.resume() },
        ],
        { width: 3.4, direction: 'row' },
      ),
    };
    this.overlays.pause.root.position.set(0, 2.6, -TARGET_DISTANCE + 0.5);
    this.overlays.settings.root.position.set(0, 2.6, -TARGET_DISTANCE + 0.6);
    this.overlays.confirm.root.position.set(0, 2.75, -TARGET_DISTANCE + 0.5);
    this.scene.add(
      this.question.mesh,
      this.progress.mesh,
      this.pauseButton.panel.mesh,
      ...Object.values(this.overlays).map((overlay) => overlay.root),
      this.arrow.object,
      this.confetti.mesh,
    );
    this.questionPop = new PopIn(this.question.mesh);
    this.panelsPop = [new PopIn(this.progress.mesh), this.questionPop];

    this.targets.forEach((target, index) => {
      target.group.position.set(TARGET_X[index], 0, -TARGET_DISTANCE);
      this.scene.add(target.group);
    });
    this.scene.add(
      createShadowDiscs(
        TARGET_X.map((x) => ({ x, z: -TARGET_DISTANCE, radius: 0.45 })),
        'target-shadows',
      ),
    );
    this.targetShots = this.targets.map((target, index) => this.toShootTarget(target, index));

    this.aim = new AimController(this.scene, context);
    this.showCurrentExercise();
    this.useTargets();
  }

  update(deltaSeconds: number): void {
    this.aim.update();
    this.panelsPop.forEach((pop) => pop.update(deltaSeconds));
    this.targets.forEach((target) => target.update(deltaSeconds));
    this.pauseButton.update(deltaSeconds);
    Object.values(this.overlays).forEach((overlay) => overlay.update(deltaSeconds));
    this.arrow.update(deltaSeconds);
    this.confetti.update(deltaSeconds);
    if (this.phase === 'appearing') {
      this.appearingLeft -= deltaSeconds;
      if (this.appearingLeft <= 0) {
        this.startTimer();
      }
      return;
    }
    if (this.phase !== 'feedback') {
      return;
    }
    this.feedbackLeft -= deltaSeconds;
    if (this.feedbackLeft <= 0) {
      this.glowing?.setGlowing(false);
      this.glowing = undefined;
      this.advance();
    }
  }

  dispose(): void {
    this.aim.dispose();
    // Leaving the scene any other way (for example taking off the headset) ends it early.
    this.endWith(endSessionEarly(this.session));
  }

  private toShootTarget(target: ArcheryTarget, index: number): ShootTarget {
    return {
      hitObject: target.face,
      onHoverChange: (hovered) => target.setHovered(hovered),
      onHit: (shot) => this.answer(index, shot),
    };
  }

  /** The response time stops at the shot; the feedback starts when the arrow lands. */
  private answer(index: number, shot: Shot): void {
    const exercise = currentExercise(this.session);
    if (!exercise || this.phase !== 'question') {
      return;
    }
    const chosen = exercise.options[index];
    this.session = submitAnswer(this.session, chosen, clock);
    this.phase = 'flying';
    this.useTargets();
    const isCorrect = chosen === exercise.answer;
    const { sound } = this.context;
    sound.play('shoot');
    this.arrow.launch(bowPosition(shot, this.context.camera), shot.point, () => {
      sound.play('hit');
      sound.play(isCorrect ? 'correct' : 'almost');
      if (isCorrect) {
        this.targets[index].celebrate();
        this.confetti.burst(shot.point);
      }
      this.showFeedback(exercise, isCorrect);
    });
  }

  /** The correct target always glows green; the one the child chose is never marked. */
  private showFeedback(exercise: Exercise, isCorrect: boolean): void {
    this.phase = 'feedback';
    this.glowing = this.targets[exercise.options.indexOf(exercise.answer)];
    this.glowing.setGlowing(true);
    this.feedbackLeft = FEEDBACK_SECONDS;
    this.question.setLines([feedbackLine(exercise, isCorrect)]);
  }

  private advance(): void {
    this.arrow.hide();
    if (isFinished(this.session)) {
      this.endWith(this.session);
      this.actions.onFinish(this.session);
      return;
    }
    this.showCurrentExercise();
    if (this.pauseRequested) {
      this.pause();
    } else {
      this.useTargets();
    }
  }

  /** While the arrow flies or the feedback shows, the pause waits for the next question. */
  private requestPause(): void {
    if (this.phase === 'question' || this.phase === 'appearing') {
      this.pause();
    } else if (this.phase === 'flying' || this.phase === 'feedback') {
      this.pauseRequested = true;
    }
  }

  /** The timer stops and the targets take no shots until the child goes back to the game. */
  private pause(): void {
    this.pauseRequested = false;
    this.phaseBeforePause = this.phase;
    this.phase = 'paused';
    this.session = pauseQuestionTimer(this.session, clock);
    this.showOverlay('pause');
  }

  private showOverlay(shown: Overlay): void {
    (Object.keys(this.overlays) as Overlay[]).forEach((name) =>
      name === shown ? this.overlays[name].open() : this.overlays[name].close(),
    );
    this.aim.setTargets(this.overlays[shown].targets);
  }

  private resume(): void {
    Object.values(this.overlays).forEach((overlay) => overlay.close());
    this.phase = this.phaseBeforePause;
    this.session = resumeQuestionTimer(this.session, clock);
    this.useTargets();
  }

  private leave(): void {
    this.endWith(endSessionEarly(this.session));
    this.actions.onExit();
  }

  private endWith(session: SessionState): void {
    this.session = session;
    if (!this.ended && isFinished(session)) {
      this.ended = true;
      this.actions.onSessionEnd(session);
    }
  }

  /** Targets only take shots while a question waits for an answer; "Pausa" always works. */
  private useTargets(): void {
    const targets = this.phase === 'question' ? this.targetShots : [];
    this.aim.setTargets([...targets, this.pauseButton.target]);
  }

  private showCurrentExercise(): void {
    const exercise = currentExercise(this.session);
    if (!exercise) {
      return;
    }
    this.question.setLines([{ text: `${exercise.factorA} × ${exercise.factorB} = ?`, size: 0.6 }]);
    this.progress.setLines([
      {
        text: `Pregunta ${currentQuestionNumber(this.session)} de ${this.session.exercises.length}`,
        size: 0.5,
      },
    ]);
    this.questionPop.replay();
    exercise.options.forEach((option, index) => {
      this.targets[index].setNumber(option);
      this.targets[index].appear(appearDelay(index));
    });
    // The timer and the shots wait until the last target has finished appearing.
    this.phase = 'appearing';
    this.appearingLeft = targetsReadyAfter(exercise.options.length);
  }

  private startTimer(): void {
    this.phase = 'question';
    this.session = markQuestionShown(this.session, clock);
    this.useTargets();
  }
}

function feedbackLine({ factorA, factorB, answer }: Exercise, isCorrect: boolean): TextLine {
  return isCorrect
    ? { text: '¡Muy bien!', size: 0.6 }
    : { text: `¡Casi! ${factorA} × ${factorB} = ${answer}`, size: 0.45 };
}

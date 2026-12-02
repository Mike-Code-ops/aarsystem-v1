import { Group, Quaternion, Scene, Vector3 } from 'three';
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
import { Arrow } from './objects/Arrow';
import { ArcheryTarget } from './objects/ArcheryTarget';
import { Confetti } from './objects/Confetti';
import type { AppScene, SceneContext } from './types';
import { Button, createButton } from './ui/Button';
import { PopIn } from './ui/PopIn';
import { TextPanel, type TextLine } from './ui/TextPanel';

const TARGET_X = [-2.7, -0.9, 0.9, 2.7];
const TARGET_DISTANCE = 5;
const FEEDBACK_SECONDS = 1.5;
/** Each target pops up a moment after the previous one. */
const TARGET_STAGGER_SECONDS = 0.06;
// With a mouse or a finger the shot starts at the eye; the arrow leaves from a bow below it.
const BOW_OFFSET = { right: 0.25, down: 0.3, forward: 0.4 };
const clock: Clock = () => performance.now();

export interface GameActions {
  /** Called once when the session ends: complete, left with "Sí, salir" or interrupted. */
  onSessionEnd(session: SessionState): void;
  onFinish(session: SessionState): void;
  onExit(): void;
}

type Phase = 'question' | 'flying' | 'feedback' | 'confirm';

export class GameScene implements AppScene {
  readonly scene = new Scene();
  private readonly aim: AimController;
  private readonly question = new TextPanel(3.6, 1, [{ text: '', size: 0.6 }]);
  private readonly progress = new TextPanel(2.4, 0.45, [{ text: '', size: 0.5 }]);
  private readonly targets = TARGET_X.map(() => new ArcheryTarget());
  private readonly targetShots: ShootTarget[];
  private readonly exitButton = createButton('Salir', 1.1, 0.45, () => this.requestExit(), 0.1);
  private readonly confirm: Confirmation;
  private readonly arrow = new Arrow();
  private readonly confetti = new Confetti();
  private readonly panelsPop: PopIn[];
  private readonly questionPop: PopIn;
  private phase: Phase = 'question';
  private glowing?: ArcheryTarget;
  private feedbackLeft = 0;
  private exitRequested = false;
  private ended = false;

  constructor(
    private readonly context: SceneContext,
    private session: SessionState,
    private readonly actions: GameActions,
  ) {
    this.question.mesh.position.set(0, 3, -TARGET_DISTANCE);
    this.progress.mesh.position.set(0, 3.85, -TARGET_DISTANCE);
    // Up and to the side of the panel, far from the targets so it is not shot by mistake.
    this.exitButton.panel.mesh.position.set(3, 3.85, -TARGET_DISTANCE);
    this.confirm = new Confirmation(
      () => this.leave(),
      () => this.closeConfirmation(),
    );
    this.scene.add(
      this.question.mesh,
      this.progress.mesh,
      this.exitButton.panel.mesh,
      this.confirm.root,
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
    this.exitButton.update(deltaSeconds);
    this.confirm.update(deltaSeconds);
    this.arrow.update(deltaSeconds);
    this.confetti.update(deltaSeconds);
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
    this.arrow.launch(this.bowPosition(shot), shot.point, () => {
      sound.play('hit');
      sound.play(isCorrect ? 'correct' : 'almost');
      if (isCorrect) {
        this.targets[index].celebrate();
        this.confetti.burst(shot.point);
      }
      this.showFeedback(exercise, isCorrect);
    });
  }

  private bowPosition({ origin }: Shot): Vector3 {
    const eye = this.context.camera.getWorldPosition(new Vector3());
    if (origin.distanceTo(eye) > 0.05) {
      return origin.clone(); // a VR controller: the arrow leaves from the hand
    }
    const { right, down, forward } = BOW_OFFSET;
    return new Vector3(right, -down, -forward)
      .applyQuaternion(this.context.camera.getWorldQuaternion(new Quaternion()))
      .add(eye);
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
    this.phase = 'question';
    this.showCurrentExercise();
    if (this.exitRequested) {
      this.openConfirmation();
    } else {
      this.useTargets();
    }
  }

  /** While the arrow flies or the feedback shows, the exit waits for the next question. */
  private requestExit(): void {
    if (this.phase === 'question') {
      this.openConfirmation();
    } else if (this.phase === 'flying' || this.phase === 'feedback') {
      this.exitRequested = true;
    }
  }

  private openConfirmation(): void {
    this.exitRequested = false;
    this.phase = 'confirm';
    this.session = pauseQuestionTimer(this.session, clock);
    this.confirm.show();
    this.aim.setTargets(this.confirm.targets);
  }

  private closeConfirmation(): void {
    this.phase = 'question';
    this.session = resumeQuestionTimer(this.session, clock);
    this.confirm.hide();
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

  /** Targets only take shots while a question waits for an answer; "Salir" always works. */
  private useTargets(): void {
    const targets = this.phase === 'question' ? this.targetShots : [];
    this.aim.setTargets([...targets, this.exitButton.target]);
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
      this.targets[index].appear(index * TARGET_STAGGER_SECONDS);
    });
    this.session = markQuestionShown(this.session, clock);
  }
}

/** "¿Quieres terminar?" with its two buttons, in front of the question panel. Hidden at first. */
class Confirmation {
  readonly root = new Group();
  readonly targets: ShootTarget[];
  private readonly buttons: Button[];
  private readonly pop: PopIn;

  constructor(onYes: () => void, onNo: () => void) {
    this.root.position.set(0, 2.75, -TARGET_DISTANCE + 0.4);
    this.root.visible = false;
    const panel = new TextPanel(3.4, 1.5, [
      { text: '¿Quieres terminar?', size: 0.2 },
      { text: '', size: 0.2 },
    ]);
    const yes = createButton('Sí, salir', 1.4, 0.5, onYes, 0.05);
    const no = createButton('No, seguir', 1.4, 0.5, onNo, 0.1);
    yes.panel.mesh.position.set(-0.8, -0.3, 0.02);
    no.panel.mesh.position.set(0.8, -0.3, 0.02);
    this.root.add(panel.mesh, yes.panel.mesh, no.panel.mesh);
    this.buttons = [yes, no];
    this.targets = this.buttons.map((button) => button.target);
    this.pop = new PopIn(panel.mesh);
  }

  show(): void {
    this.root.visible = true;
    this.pop.replay();
    this.buttons.forEach((button) => button.replayAppear());
  }

  hide(): void {
    this.root.visible = false;
  }

  update(deltaSeconds: number): void {
    if (this.root.visible) {
      this.pop.update(deltaSeconds);
      this.buttons.forEach((button) => button.update(deltaSeconds));
    }
  }
}

function feedbackLine({ factorA, factorB, answer }: Exercise, isCorrect: boolean): TextLine {
  return isCorrect
    ? { text: '¡Muy bien!', size: 0.6 }
    : { text: `¡Casi! ${factorA} × ${factorB} = ${answer}`, size: 0.45 };
}

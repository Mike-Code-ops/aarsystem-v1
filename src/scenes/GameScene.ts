import type { Scene } from 'three';
import {
  currentExercise,
  currentQuestionNumber,
  isFinished,
  markQuestionShown,
  submitAnswer,
} from '../core/session';
import type { Clock, SessionState } from '../core/types';
import { AimController, type ShootTarget } from './AimController';
import { createOutdoorScene } from './environment';
import { ArcheryTarget } from './objects/ArcheryTarget';
import type { AppScene, SceneContext } from './types';
import { TextPanel } from './ui/TextPanel';

const TARGET_X = [-2.7, -0.9, 0.9, 2.7];
const TARGET_DISTANCE = 5;
const HIGHLIGHT_SECONDS = 0.6;
const clock: Clock = () => performance.now();

export interface GameActions {
  onFinish(session: SessionState): void;
}

export class GameScene implements AppScene {
  readonly scene: Scene = createOutdoorScene();
  private readonly aim: AimController;
  private readonly question = new TextPanel(3.6, 1, [{ text: '', size: 0.6 }]);
  private readonly progress = new TextPanel(2.4, 0.45, [{ text: '', size: 0.5 }]);
  private readonly targets = TARGET_X.map(() => new ArcheryTarget());
  private chosen?: ArcheryTarget;
  private highlightLeft = 0;
  private finished = false;

  constructor(
    context: SceneContext,
    private session: SessionState,
    private readonly actions: GameActions,
  ) {
    this.question.mesh.position.set(0, 3, -TARGET_DISTANCE);
    this.progress.mesh.position.set(0, 3.85, -TARGET_DISTANCE);
    this.scene.add(this.question.mesh, this.progress.mesh);

    this.targets.forEach((target, index) => {
      target.group.position.set(TARGET_X[index], 0, -TARGET_DISTANCE);
      this.scene.add(target.group);
    });

    this.aim = new AimController(this.scene, context);
    this.aim.setTargets(this.targets.map((target, index) => this.toShootTarget(target, index)));
    this.showCurrentExercise();
  }

  update(deltaSeconds: number): void {
    this.aim.update();
    if (!this.chosen) {
      return;
    }
    this.highlightLeft -= deltaSeconds;
    if (this.highlightLeft <= 0) {
      this.chosen.setHighlighted(false);
      this.chosen = undefined;
      this.advance();
    }
  }

  dispose(): void {
    this.aim.dispose();
  }

  private toShootTarget(target: ArcheryTarget, index: number): ShootTarget {
    return {
      hitObject: target.face,
      onHoverChange: (hovered) => target.setHovered(hovered),
      onHit: () => this.answer(target, index),
    };
  }

  private answer(target: ArcheryTarget, index: number): void {
    const exercise = currentExercise(this.session);
    if (!exercise || this.chosen) {
      return;
    }
    this.session = submitAnswer(this.session, exercise.options[index], clock);
    this.chosen = target;
    this.highlightLeft = HIGHLIGHT_SECONDS;
    target.setHighlighted(true);
    this.aim.setEnabled(false);
  }

  private advance(): void {
    if (isFinished(this.session)) {
      if (!this.finished) {
        this.finished = true;
        this.actions.onFinish(this.session);
      }
      return;
    }
    this.showCurrentExercise();
    this.aim.setEnabled(true);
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
    exercise.options.forEach((option, index) => this.targets[index].setNumber(option));
    this.session = markQuestionShown(this.session, clock);
  }
}

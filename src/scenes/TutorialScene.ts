import { Scene } from 'three';
import type { Exercise } from '../core/types';
import { AimController, type ShootTarget, type Shot } from './AimController';
import { createShadowDiscs } from './environment/shadows';
import { appearDelay } from './questionTiming';
import { ArcheryTarget } from './objects/ArcheryTarget';
import { Arrow, bowPosition } from './objects/Arrow';
import { Confetti } from './objects/Confetti';
import {
  PRACTICE_EXERCISES,
  TUTORIAL_START,
  type TutorialEvent,
  type TutorialState,
  aimInstructions,
  isPracticeAnswerRight,
  nextTutorialState,
  shootInstructions,
} from './tutorial/tutorialSteps';
import type { AppScene, SceneContext } from './types';
import { createButton } from './ui/Button';
import { OverlayMenu } from './ui/OverlayMenu';
import { PopIn } from './ui/PopIn';
import { TextPanel, type TextLine } from './ui/TextPanel';

const TARGET_X = [-2.7, -0.9, 0.9, 2.7];
const DISTANCE = 5;
const AIM_HOLD_SECONDS = 0.5;
const PAUSE_AFTER_SHOT = 1.2;
const FEEDBACK_SECONDS = 1.5;

export interface TutorialActions {
  /** After "¡A jugar!" or "Omitir": the real session starts. */
  onDone(): void;
}

/**
 * "¿Quieres ver cómo se juega?" and, if so, a short practice: move the reticle, shoot one
 * target and answer two easy multiplications. Nothing here touches the game session and no
 * time is measured. "Omitir" is always there.
 */
export class TutorialScene implements AppScene {
  readonly scene = new Scene();
  private readonly aim: AimController;
  private readonly info = new TextPanel(4.6, 1.1, [{ text: '', size: 0.2 }]);
  private readonly infoPop = new PopIn(this.info.mesh);
  private readonly offer: OverlayMenu;
  private readonly skip = createButton('Omitir', 1.1, 0.45, () => this.send('skip'));
  private readonly play = createButton('¡A jugar!', 2.2, 0.6, () => this.send('start'), 0.2);
  private readonly practiceTarget = new ArcheryTarget();
  private readonly targets = TARGET_X.map(() => new ArcheryTarget());
  private readonly arrow = new Arrow();
  private readonly confetti = new Confetti();
  private readonly practiceShadow = createShadowDiscs(
    [{ x: 0, z: -DISTANCE, radius: 0.45 }],
    'tutorial-shadow',
  );
  private readonly targetShadows = createShadowDiscs(
    TARGET_X.map((x) => ({ x, z: -DISTANCE, radius: 0.45 })),
    'tutorial-shadows',
  );
  private state: TutorialState = TUTORIAL_START;
  private aimedFor = 0;
  private waitLeft = 0;
  private pendingEvent?: TutorialEvent;
  private busy = false;

  constructor(
    private readonly context: SceneContext,
    private readonly actions: TutorialActions,
  ) {
    this.info.mesh.position.set(0, 3.55, -DISTANCE);
    this.skip.panel.mesh.position.set(3, 3.85, -DISTANCE);
    this.play.panel.mesh.position.set(0, 2.2, -DISTANCE);
    this.offer = new OverlayMenu(
      '¿Quieres ver cómo se juega?',
      [
        { label: 'Ver tutorial', onPress: () => this.send('watch') },
        { label: 'Omitir', onPress: () => this.send('skip') },
      ],
      { width: 4.2, direction: 'row' },
    );
    this.offer.root.position.set(0, 2.6, -DISTANCE + 0.3);
    this.practiceTarget.group.position.set(0, 0, -DISTANCE);
    this.targets.forEach((target, index) => {
      target.group.position.set(TARGET_X[index], 0, -DISTANCE);
    });
    this.scene.add(
      this.info.mesh,
      this.skip.panel.mesh,
      this.play.panel.mesh,
      this.offer.root,
      this.practiceTarget.group,
      ...this.targets.map((target) => target.group),
      this.arrow.object,
      this.confetti.mesh,
      this.practiceShadow,
      this.targetShadows,
    );
    this.aim = new AimController(this.scene, context);
    this.show();
  }

  update(deltaSeconds: number): void {
    this.aim.update();
    this.infoPop.update(deltaSeconds);
    this.offer.update(deltaSeconds);
    this.skip.update(deltaSeconds);
    this.play.update(deltaSeconds);
    this.practiceTarget.update(deltaSeconds);
    this.targets.forEach((target) => target.update(deltaSeconds));
    this.arrow.update(deltaSeconds);
    this.confetti.update(deltaSeconds);
    if (this.state.step === 'aim' && this.practiceTarget.isHovered) {
      this.aimedFor += deltaSeconds;
      if (this.aimedFor >= AIM_HOLD_SECONDS) {
        this.send('aimed');
      }
    }
    if (this.pendingEvent) {
      this.waitLeft -= deltaSeconds;
      if (this.waitLeft <= 0) {
        const event = this.pendingEvent;
        this.pendingEvent = undefined;
        this.send(event);
      }
    }
  }

  dispose(): void {
    this.aim.dispose();
  }

  private send(event: TutorialEvent): void {
    const next = nextTutorialState(this.state, event);
    if (next === this.state) {
      return;
    }
    this.state = next;
    if (next.step === 'play') {
      this.actions.onDone();
      return;
    }
    this.show();
  }

  /** Lays out the current step. */
  private show(): void {
    const { step } = this.state;
    this.busy = false;
    this.arrow.hide();
    this.offer[step === 'offer' ? 'open' : 'close']();
    this.info.mesh.visible = step !== 'offer';
    this.skip.panel.mesh.visible = step !== 'offer';
    this.play.panel.mesh.visible = step === 'ready';
    this.practiceTarget.group.visible = step === 'aim' || step === 'shoot';
    this.practiceShadow.visible = this.practiceTarget.group.visible;
    this.targets.forEach((target) => (target.group.visible = step === 'practice'));
    this.targetShadows.visible = step === 'practice';
    this.targets.forEach((target) => target.setGlowing(false));

    const modality = this.context.modality();
    if (step === 'offer') {
      this.aim.setTargets(this.offer.targets);
      return;
    }
    if (step === 'aim' || step === 'shoot') {
      const lines = step === 'aim' ? aimInstructions(modality) : shootInstructions(modality);
      this.setInfo(lines.map((text) => ({ text, size: 0.2 })));
      if (step === 'aim') {
        this.aimedFor = 0;
        this.practiceTarget.setNumber('¡Aquí!');
        this.practiceTarget.appear(0);
      }
      this.aim.setTargets([this.practiceShot(), this.skip.target]);
      return;
    }
    if (step === 'practice') {
      const exercise = PRACTICE_EXERCISES[this.state.practice];
      this.setInfo(practiceLines(this.state.practice, questionLine(exercise)));
      exercise.options.forEach((option, index) => {
        this.targets[index].setNumber(option);
        this.targets[index].appear(appearDelay(index));
      });
      this.aim.setTargets([...this.targets.map((t, i) => this.answerShot(t, i)), this.skip.target]);
      return;
    }
    this.setInfo([
      { text: '¡Listo!', size: 0.3 },
      { text: 'Ahora empieza el juego.', size: 0.2 },
    ]);
    this.play.replayAppear();
    this.aim.setTargets([this.play.target, this.skip.target]);
  }

  private setInfo(lines: readonly TextLine[]): void {
    this.info.setLines(lines);
    this.infoPop.replay();
  }

  /** The single target of the first steps: resting on it moves on; shooting it too. */
  private practiceShot(): ShootTarget {
    return {
      hitObject: this.practiceTarget.face,
      onHoverChange: (hovered) => this.practiceTarget.setHovered(hovered),
      onHit: (shot) => {
        if (this.state.step !== 'shoot' || this.busy) {
          return;
        }
        this.busy = true;
        this.launch(shot, () => {
          this.practiceTarget.celebrate();
          this.confetti.burst(shot.point);
          this.context.sound.play('correct');
          this.after(PAUSE_AFTER_SHOT, 'shot');
        });
      },
    };
  }

  private answerShot(target: ArcheryTarget, index: number): ShootTarget {
    return {
      hitObject: target.face,
      onHoverChange: (hovered) => target.setHovered(hovered),
      onHit: (shot) => {
        if (this.busy) {
          return;
        }
        this.busy = true;
        const exercise = PRACTICE_EXERCISES[this.state.practice];
        const isRight = isPracticeAnswerRight(exercise, exercise.options[index]);
        this.launch(shot, () => {
          this.context.sound.play(isRight ? 'correct' : 'almost');
          if (isRight) {
            target.celebrate();
            this.confetti.burst(shot.point);
          }
          this.targets[exercise.options.indexOf(exercise.answer)].setGlowing(true);
          this.setInfo(practiceLines(this.state.practice, feedbackLine(exercise, isRight)));
          this.after(FEEDBACK_SECONDS, 'answered');
        });
      },
    };
  }

  private launch(shot: Shot, onArrive: () => void): void {
    this.context.sound.play('shoot');
    this.arrow.launch(bowPosition(shot, this.context.camera), shot.point, () => {
      this.context.sound.play('hit');
      onArrive();
    });
  }

  private after(seconds: number, event: TutorialEvent): void {
    this.waitLeft = seconds;
    this.pendingEvent = event;
  }
}

function practiceLines(index: number, second: TextLine): TextLine[] {
  return [
    {
      text: `Práctica ${index + 1} de ${PRACTICE_EXERCISES.length}: dispara al resultado`,
      size: 0.17,
    },
    second,
  ];
}

function questionLine({ factorA, factorB }: Exercise): TextLine {
  return { text: `${factorA} × ${factorB} = ?`, size: 0.36 };
}

// The same positive feedback as in the game.
function feedbackLine({ factorA, factorB, answer }: Exercise, isRight: boolean): TextLine {
  return isRight
    ? { text: '¡Muy bien!', size: 0.36 }
    : { text: `¡Casi! ${factorA} × ${factorB} = ${answer}`, size: 0.3 };
}

import { Scene, Vector3 } from 'three';
import {
  currentExercise,
  currentQuestionNumber,
  endSessionEarly,
  isFinished,
  markQuestionShown,
  pauseQuestionTimer,
  recordMiss,
  resumeQuestionTimer,
  submitAnswer,
} from '../core/session';
import {
  type PlayTimer,
  createPlayTimer,
  pausePlayTimer,
  playedMs,
  remainingMs,
  resumePlayTimer,
  shouldStopForTime,
  startPlayTimer,
} from '../core/playTime';
import type { Clock, Exercise, SessionState } from '../core/types';
import type { Settings } from '../settings/settings';
import { AimController, type ShootTarget } from './AimController';
import { type Disc, flightPath, landingPoint, simulateFlight } from './bow/ballistics';
import { type BowShot, BowRig } from './bow/BowRig';
import { createShadowDiscs } from './environment/shadows';
import { appearDelay, targetsReadyAfter } from './questionTiming';
import { formatClock } from './resultsText';
import { Arrow, bowPosition } from './objects/Arrow';
import { ArcheryTarget } from './objects/ArcheryTarget';
import { Confetti } from './objects/Confetti';
import type { AppScene, SceneContext } from './types';
import { type Button, createButton } from './ui/Button';
import { OverlayMenu } from './ui/OverlayMenu';
import { PopIn } from './ui/PopIn';
import { SettingsMenu } from './ui/SettingsMenu';
import { TextPanel, type TextLine } from './ui/TextPanel';
import { TimeUpBanner } from './ui/TimeUpBanner';
import { groundHeight } from './environment/terrain';

const TARGET_X = [-2.7, -0.9, 0.9, 2.7];
const TARGET_DISTANCE = 5;
const FEEDBACK_SECONDS = 1.5;
const TARGET_HEIGHT = 1.6;
const PAUSE_POSITION = { x: 3, y: 3.85, z: -TARGET_DISTANCE };
const PAUSE_WITH_BUTTONS: TextLine[] = [
  { text: 'Pausa', size: 0.42, y: 0.38 },
  { text: 'o botón A', size: 0.22, y: 0.78 },
];
/** A missed arrow stays in the grass for a moment, then disappears. */
const MISS_SECONDS = 0.8;
/** "¡Tiempo!" stays this long before the results. */
const TIME_UP_SECONDS = 2;
const clock: Clock = () => performance.now();

export interface GameActions {
  /** Called once when the session ends: complete, ended from the pause menu or interrupted. */
  onSessionEnd(session: SessionState): void;
  /** To the results, with the play time (from the first question, without pauses). */
  onFinish(session: SessionState, playedMs: number): void;
  onExit(): void;
}

export interface GameOptions {
  /** Play time before the session stops by itself (10 minutes, or `?limite=` to test). */
  readonly timeLimitMs: number;
  /** Only with `?debug=session`: the time left, for tests. The child never sees it. */
  readonly showTimeLeft: boolean;
}

type Phase = 'appearing' | 'question' | 'flying' | 'feedback' | 'paused' | 'timeUp';
type Overlay = 'pause' | 'settings' | 'confirm' | 'modeChange';

export class GameScene implements AppScene {
  readonly scene = new Scene();
  private readonly aim: AimController;
  private readonly question = new TextPanel(3.6, 1, [{ text: '', size: 0.6 }]);
  private readonly progress = new TextPanel(2.4, 0.45, [{ text: '', size: 0.5 }]);
  private readonly targets = TARGET_X.map(() => new ArcheryTarget());
  private readonly targetShots: ShootTarget[];
  private readonly pauseButton: Button;
  private readonly stopPauseButton?: () => void;
  private readonly overlays: Record<Overlay, OverlayMenu | SettingsMenu>;
  private readonly arrow = new Arrow();
  private readonly confetti = new Confetti();
  /** Only in immersive VR: the bow replaces the pointing ray during the questions. */
  private readonly bow?: BowRig;
  private readonly discs: Disc[];
  private readonly panelsPop: PopIn[];
  private readonly questionPop: PopIn;
  private readonly timeUpBanner = new TimeUpBanner();
  private readonly timeLeft?: TextPanel;
  private timer: PlayTimer;
  private timeUpLeft = 0;
  private timeLeftText = '';
  /** Play time when the session ended; the clock is not read after that. */
  private finalPlayedMs = 0;
  private phase: Phase = 'appearing';
  private phaseBeforePause: Phase = 'appearing';
  private appearingLeft = 0;
  private glowing?: ArcheryTarget;
  private feedbackLeft = 0;
  private pauseRequested = false;
  private ended = false;
  private missLeft = 0;
  /** Settings with a new "Tiro en RV", waiting for "Terminar y cambiar". */
  private heldSettings?: Settings;

  constructor(
    private readonly context: SceneContext,
    private session: SessionState,
    private readonly actions: GameActions,
    options: GameOptions,
  ) {
    this.timer = createPlayTimer(options.timeLimitMs);
    if (options.showTimeLeft) {
      this.timeLeft = new TextPanel(1.6, 0.4, [{ text: '', size: 0.5 }]);
      this.timeLeft.mesh.position.set(-3, 3.85, -TARGET_DISTANCE);
      this.scene.add(this.timeLeft.mesh);
    }
    this.question.mesh.position.set(0, 3, -TARGET_DISTANCE);
    this.progress.mesh.position.set(0, 3.85, -TARGET_DISTANCE);
    // Up and to the side of the panel, far from the targets so it is not shot by mistake.
    const immersive = session.shootingMode === 'immersive' && context.vrHands !== undefined;
    // With the bow, A also pauses; the button says so in small letters.
    this.pauseButton = immersive
      ? createButton(PAUSE_WITH_BUTTONS, 1.6, 0.6, () => this.requestPause(), 0.1)
      : createButton('Pausa', 1.1, 0.45, () => this.requestPause(), 0.1);
    const { x, y, z } = PAUSE_POSITION;
    this.pauseButton.panel.mesh.position.set(x, y, z);
    // What an arrow can hit: the four targets (with a margin, the assisted aim) and "Pausa".
    this.discs = [
      ...TARGET_X.map((tx) => ({
        center: { x: tx, y: TARGET_HEIGHT, z: -TARGET_DISTANCE },
        radius: 0.6,
        assist: 0.25,
      })),
      { center: PAUSE_POSITION, radius: immersive ? 0.4 : 0.32, assist: 0 },
    ];
    if (session.shootingMode === 'immersive' && context.vrHands) {
      this.bow = new BowRig(context.vrHands, () => context.settings.get().mainHand);
      this.stopPauseButton = context.vrHands.onPauseButton(() => this.togglePause());
      this.scene.add(this.bow.guide);
    }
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
      settings: new SettingsMenu(
        context.settings,
        () => this.showOverlay('pause'),
        (next) => this.holdModeChange(next),
      ),
      confirm: new OverlayMenu(
        '¿Quieres terminar?',
        [
          { label: 'Sí, salir', onPress: () => this.leave() },
          { label: 'No, seguir', onPress: () => this.resume() },
        ],
        { width: 3.4, direction: 'row' },
      ),
      modeChange: new OverlayMenu(
        'Para cambiar de modo, la sesión va a terminar.',
        [
          { label: 'Terminar y cambiar', onPress: () => this.changeMode() },
          { label: 'Cancelar', onPress: () => this.showOverlay('settings') },
        ],
        { width: 5, direction: 'row' },
      ),
    };
    this.overlays.pause.root.position.set(0, 2.6, -TARGET_DISTANCE + 0.5);
    this.overlays.settings.root.position.set(0, 2.5, -TARGET_DISTANCE + 0.6);
    this.overlays.confirm.root.position.set(0, 2.75, -TARGET_DISTANCE + 0.5);
    this.overlays.modeChange.root.position.set(0, 2.75, -TARGET_DISTANCE + 0.5);
    this.scene.add(
      this.question.mesh,
      this.progress.mesh,
      this.pauseButton.panel.mesh,
      ...Object.values(this.overlays).map((overlay) => overlay.root),
      this.arrow.object,
      this.confetti.mesh,
      this.timeUpBanner.mesh,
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
    this.updateBow(deltaSeconds);
    this.timeUpBanner.update(deltaSeconds);
    this.showTimeLeft();
    if (this.phase === 'timeUp') {
      this.timeUpLeft -= deltaSeconds;
      if (this.timeUpLeft <= 0) {
        this.timeUpLeft = Infinity; // The results are on their way: ask only once.
        this.actions.onFinish(this.session, this.finalPlayedMs);
      }
      return;
    }
    // A shot on its way (arrow or feedback) finishes first; advance() checks again after it.
    const waiting = this.phase === 'question' || this.phase === 'appearing';
    if (waiting && shouldStopForTime(this.timer, clock, false)) {
      this.stopForTime();
      return;
    }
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
    this.stopPauseButton?.();
    this.aim.dispose();
    this.bow?.dispose();
    this.context.vrHands?.setRaysVisible(true);
    // Every other way out has already ended the session; only leaving VR gets here.
    this.endWith(endSessionEarly(this.session, 'leftVr'));
  }

  private toShootTarget(target: ArcheryTarget, index: number): ShootTarget {
    return {
      hitObject: target.face,
      onHoverChange: (hovered) => target.setHovered(hovered),
      onHit: (shot) =>
        this.answer(index, shot.point, (onArrive) =>
          this.arrow.launch(bowPosition(shot, this.context.camera), shot.point, onArrive),
        ),
    };
  }

  /** The response time stops at the shot that hits; the feedback starts when it lands. */
  private answer(index: number, point: Vector3, fly: (onArrive: () => void) => void): void {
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
    fly(() => {
      sound.play('hit');
      sound.play(isCorrect ? 'correct' : 'almost');
      if (isCorrect) {
        this.targets[index].celebrate();
        this.confetti.burst(point);
      }
      this.showFeedback(exercise, isCorrect);
    });
  }

  private updateBow(deltaSeconds: number): void {
    if (!this.bow) {
      return;
    }
    const { shot } = this.bow.update(deltaSeconds, this.discs);
    if (shot) {
      this.release(shot);
    }
    if (this.missLeft > 0) {
      this.missLeft -= deltaSeconds;
      if (this.missLeft <= 0 && !this.arrow.isFlying) {
        this.arrow.hide();
      }
    }
  }

  /**
   * An arrow from the bow: where it ends is known when it leaves. A target answers (at the
   * moment of the shot); "Pausa" opens the pause; the grass is a miss that does not answer.
   */
  private release({ start, velocity }: BowShot): void {
    const end = simulateFlight(start, velocity, this.discs, groundHeight);
    const landing = landingPoint(end, this.discs);
    const path = flightPath(start, velocity, end, landing);
    const fly = (onArrive: () => void) => this.arrow.fly(path, end.time, onArrive);
    const point = new Vector3(landing.x, landing.y, landing.z);
    if (end.kind === 'disc' && end.index < TARGET_X.length) {
      this.answer(end.index, point, fly);
      return;
    }
    const { sound } = this.context;
    sound.play('shoot');
    if (end.kind === 'disc') {
      fly(() => {
        this.arrow.hide();
        this.requestPause();
      });
      return;
    }
    this.session = recordMiss(this.session);
    fly(() => {
      sound.play('hit');
      this.missLeft = MISS_SECONDS;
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
      this.actions.onFinish(this.session, this.finalPlayedMs);
      return;
    }
    if (shouldStopForTime(this.timer, clock, false)) {
      this.stopForTime();
      return;
    }
    this.showCurrentExercise();
    if (this.pauseRequested) {
      this.pause();
    } else {
      this.useTargets();
    }
  }

  /** A (immersive mode): opens the pause, or closes whatever menu is open. */
  private togglePause(): void {
    if (this.phase === 'timeUp') {
      return;
    }
    if (this.phase === 'paused') {
      this.resume();
    } else {
      this.requestPause();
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
    this.timer = pausePlayTimer(this.timer, clock);
    this.showOverlay('pause');
  }

  private showOverlay(shown: Overlay): void {
    (Object.keys(this.overlays) as Overlay[]).forEach((name) =>
      name === shown ? this.overlays[name].open() : this.overlays[name].close(),
    );
    // Menus are always chosen with the pointing ray, also in immersive mode: the bow and its
    // drawn arrow hide while a menu is open.
    this.bow?.setShown(false);
    this.setPointerVisible(true);
    this.aim.setTargets(this.overlays[shown].targets);
  }

  private resume(): void {
    Object.values(this.overlays).forEach((overlay) => overlay.close());
    this.phase = this.phaseBeforePause;
    this.session = resumeQuestionTimer(this.session, clock);
    this.timer = resumePlayTimer(this.timer, clock);
    this.useTargets();
  }

  /**
   * A session is played in one shooting mode only: changing "Tiro en RV" during it asks
   * first, and then ends the session. Any other setting changes right away.
   */
  private holdModeChange(next: Settings): boolean {
    if (next.vrShooting === this.context.settings.get().vrShooting) {
      return false;
    }
    this.heldSettings = next;
    this.showOverlay('modeChange');
    return true;
  }

  private changeMode(): void {
    if (this.heldSettings) {
      this.context.settings.set(this.heldSettings);
    }
    this.endWith(endSessionEarly(this.session, 'modeChange'));
    this.actions.onExit();
  }

  /**
   * The play time ran out: the question on screen stays unanswered, "¡Tiempo!" bounces in
   * with a whistle and, after a moment, the usual results. Nothing can be shot meanwhile.
   */
  private stopForTime(): void {
    this.phase = 'timeUp';
    this.timeUpLeft = TIME_UP_SECONDS;
    this.endWith(endSessionEarly(this.session, 'timeUp'));
    this.arrow.hide();
    this.pauseButton.panel.mesh.visible = false;
    this.bow?.setShown(false);
    this.setPointerVisible(false);
    this.aim.setTargets([]);
    this.timeUpBanner.show();
    this.context.sound.play('whistle');
  }

  /** Only with `?debug=session`: minutes and seconds of play left. */
  private showTimeLeft(): void {
    if (!this.timeLeft) {
      return;
    }
    const text = formatClock(Math.ceil(remainingMs(this.timer, clock) / 1000));
    if (text !== this.timeLeftText) {
      this.timeLeftText = text;
      this.timeLeft.setLines([{ text, size: 0.5 }]);
    }
  }

  private leave(): void {
    this.endWith(endSessionEarly(this.session, 'quit'));
    this.actions.onExit();
  }

  private endWith(session: SessionState): void {
    this.session = session;
    if (!this.ended && isFinished(session)) {
      this.ended = true;
      this.finalPlayedMs = playedMs(this.timer, clock);
      this.actions.onSessionEnd(session);
    }
  }

  /**
   * Targets only take shots while a question waits for an answer; "Pausa" always works. In
   * immersive mode the bow answers instead of the ray; A (or an arrow on "Pausa",
   * when playing with the hands) pauses.
   */
  private useTargets(): void {
    if (this.bow) {
      this.bow.setShown(true);
      this.bow.setActive(this.phase === 'question');
      this.setPointerVisible(false);
      this.aim.setTargets([]);
      return;
    }
    const targets = this.phase === 'question' ? this.targetShots : [];
    this.aim.setTargets([...targets, this.pauseButton.target]);
  }

  private setPointerVisible(visible: boolean): void {
    this.context.vrHands?.setRaysVisible(visible);
    this.aim.setReticleVisible(visible);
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
    this.timer = startPlayTimer(this.timer, clock);
    this.useTargets();
  }
}

function feedbackLine({ factorA, factorB, answer }: Exercise, isCorrect: boolean): TextLine {
  return isCorrect
    ? { text: '¡Muy bien!', size: 0.6 }
    : { text: `¡Casi! ${factorA} × ${factorB} = ${answer}`, size: 0.45 };
}

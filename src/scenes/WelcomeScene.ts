import { Scene } from 'three';
import { AimController } from './AimController';
import type { AppScene, SceneContext } from './types';
import { type Button, createButton } from './ui/Button';
import { ArcText } from './ui/ArcText';
import { GearSettings } from './ui/GearSettings';
import { PopIn } from './ui/PopIn';

const START_LINES = ['¡Prepara tu arco!'];
const ENTER_VR_LINES = ['Ponte los lentes y pulsa', 'Entrar a realidad virtual'];

export interface WelcomeActions {
  /** "Iniciar", or entering VR on a headset: next comes the tutorial offer. */
  onStart(): void;
}

export class WelcomeScene implements AppScene {
  readonly scene = new Scene();
  private readonly aim: AimController;
  private readonly title = new ArcText('Arquería de multiplicaciones', 5.2, 1.3, 3.9);
  // Like the title, with a flatter arch so the shorter line still reads well.
  private readonly subtitle = new ArcText(START_LINES, 4.6, 0.72, 2.95, {
    fontSize: 0.44,
    arch: 3.2,
  });
  private readonly start: Button;
  private readonly pops: PopIn[];
  private readonly gear: GearSettings;
  private elapsed = 0;
  private locked?: boolean;
  private started = false;

  constructor(
    private readonly context: SceneContext,
    private readonly actions: WelcomeActions,
  ) {
    this.title.mesh.position.z = -5.05;
    this.subtitle.mesh.position.z = -5;
    this.pops = [new PopIn(this.title.mesh), new PopIn(this.subtitle.mesh, 0.05)];
    this.start = createButton('Iniciar', 3, 0.8, () => this.begin(), 0.15);
    this.start.panel.mesh.position.set(0, 1.9, -5);
    this.gear = new GearSettings(context.settings, () => this.useTargets());
    this.scene.add(
      this.title.mesh,
      this.subtitle.mesh,
      this.start.panel.mesh,
      ...this.gear.objects,
    );

    this.aim = new AimController(this.scene, context);
    this.applyLock();
  }

  update(deltaSeconds: number): void {
    // On a headset, the "Entrar a realidad virtual" button already was "Iniciar".
    if (this.context.modality() === 'xr') {
      this.begin();
      return;
    }
    this.applyLock();
    this.aim.update();
    this.elapsed += deltaSeconds;
    this.title.update(this.elapsed);
    this.subtitle.update(this.elapsed);
    this.pops.forEach((pop) => pop.update(deltaSeconds));
    this.start.update(deltaSeconds);
    this.gear.update(deltaSeconds);
  }

  dispose(): void {
    this.aim.dispose();
  }

  private begin(): void {
    if (!this.started) {
      this.started = true;
      this.actions.onStart();
    }
  }

  // Outside VR on a Quest, "Iniciar" hides behind a notice until the child enters VR.
  private applyLock(): void {
    const locked = this.context.mustEnterVr();
    if (locked === this.locked) {
      return;
    }
    this.locked = locked;
    this.subtitle.setLines(locked ? ENTER_VR_LINES : START_LINES);
    this.start.panel.mesh.visible = !locked;
    this.gear.setVisible(!locked);
    this.useTargets();
  }

  private useTargets(): void {
    this.aim.setTargets(this.locked ? [] : this.gear.targets([this.start.target]));
  }
}

import { Scene } from 'three';
import { FACTOR_SETS, type FactorSetId } from '../core/factorSets';
import { AimController } from './AimController';
import type { AppScene, SceneContext } from './types';
import { type Button, createButton } from './ui/Button';
import { ArcText } from './ui/ArcText';
import { GearSettings } from './ui/GearSettings';
import { approach } from './ui/motion';
import { PopIn } from './ui/PopIn';
import type { TextLine } from './ui/TextPanel';

const BUTTON_TOP = 2.2;
const BUTTON_GAP = 0.78;
const DETAIL_RATE = 12;
const CHOOSE_LINES = ['Elige la dificultad'];
const ENTER_VR_LINES = ['Ponte los lentes y pulsa', 'Entrar a realidad virtual'];

export interface WelcomeActions {
  onChooseSet(id: FactorSetId): void;
}

export class WelcomeScene implements AppScene {
  readonly scene = new Scene();
  private readonly aim: AimController;
  private readonly context: SceneContext;
  private readonly title = new ArcText('Arquería de multiplicaciones', 5.2, 1.3, 3.9);
  // Like the title, with a flatter arch so the shorter line still reads well.
  private readonly subtitle = new ArcText(CHOOSE_LINES, 4.6, 0.72, 2.95, {
    fontSize: 0.44,
    arch: 3.2,
  });
  private readonly buttons: Button[];
  private readonly details: { show: number; shown: number; draw(): void }[];
  private readonly pops: PopIn[];
  private elapsed = 0;
  private readonly gear: GearSettings;
  private locked?: boolean;

  constructor(context: SceneContext, actions: WelcomeActions) {
    this.context = context;
    this.title.mesh.position.z = -5.05;
    this.subtitle.mesh.position.z = -5;
    this.scene.add(this.title.mesh, this.subtitle.mesh);
    this.pops = [new PopIn(this.title.mesh), new PopIn(this.subtitle.mesh, 0.05)];

    // Until the researcher screen exists (D9), the difficulty and session are chosen here.
    this.details = [];
    this.buttons = FACTOR_SETS.map((set, index) => {
      const button = createButton(
        buttonLines(set.label, set.tablesText, 0),
        3.6,
        0.7,
        () => actions.onChooseSet(set.id),
        0.08 * (index + 1),
      );
      button.panel.mesh.position.set(0, BUTTON_TOP - index * BUTTON_GAP, -5);
      this.scene.add(button.panel.mesh);
      // The tables show up under the name only while the reticle is on the button.
      const detail = {
        show: 0,
        shown: 0,
        draw: () => button.setLabel(buttonLines(set.label, set.tablesText, detail.shown)),
      };
      button.onHoverChange((hovered) => (detail.show = hovered ? 1 : 0));
      this.details.push(detail);
      return button;
    });

    this.gear = new GearSettings(context.settings, () => this.useTargets());
    this.scene.add(...this.gear.objects);

    this.aim = new AimController(this.scene, context);
    this.applyLock();
  }

  update(deltaSeconds: number): void {
    this.applyLock();
    this.aim.update();
    this.elapsed += deltaSeconds;
    this.title.update(this.elapsed);
    this.subtitle.update(this.elapsed);
    this.pops.forEach((pop) => pop.update(deltaSeconds));
    this.buttons.forEach((button) => button.update(deltaSeconds));
    this.details.forEach((detail) => {
      if (Math.abs(detail.shown - detail.show) > 0.005) {
        detail.shown = approach(detail.shown, detail.show, DETAIL_RATE, deltaSeconds);
        detail.draw();
      }
    });
    this.gear.update(deltaSeconds);
  }

  dispose(): void {
    this.aim.dispose();
  }

  // Outside VR on a Quest, the difficulties hide behind a notice until the child enters VR.
  private applyLock(): void {
    const locked = this.context.mustEnterVr();
    if (locked === this.locked) {
      return;
    }
    this.locked = locked;
    this.subtitle.setLines(locked ? ENTER_VR_LINES : CHOOSE_LINES);
    this.buttons.forEach((button) => (button.panel.mesh.visible = !locked));
    this.gear.setVisible(!locked);
    this.useTargets();
  }

  private useTargets(): void {
    this.aim.setTargets(
      this.locked ? [] : this.gear.targets(this.buttons.map((button) => button.target)),
    );
  }
}

/** The difficulty name, which moves up as the tables fade in under it (shown from 0 to 1). */
function buttonLines(label: string, tables: string, shown: number): TextLine[] {
  const lines: TextLine[] = [{ text: label, size: 0.42, y: 0.5 - 0.16 * shown }];
  if (shown > 0.01) {
    lines.push({ text: tables, size: 0.22, y: 0.76, alpha: shown });
  }
  return lines;
}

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

export interface DifficultyActions {
  onChooseSet(id: FactorSetId): void;
  onBack(): void;
}

/** "Elige la dificultad": Fácil, Intermedio or Avanzado. Moves to the researcher screen in D9. */
export class DifficultyScene implements AppScene {
  readonly scene = new Scene();
  private readonly aim: AimController;
  private readonly title = new ArcText('Elige la dificultad', 4.8, 1.1, 3.35, { arch: 2.8 });
  private readonly buttons: Button[];
  private readonly back: Button;
  private readonly details: { show: number; shown: number; draw(): void }[] = [];
  private readonly titlePop = new PopIn(this.title.mesh);
  private readonly gear: GearSettings;
  private elapsed = 0;

  constructor(context: SceneContext, actions: DifficultyActions) {
    this.title.mesh.position.z = -5.05;
    this.scene.add(this.title.mesh);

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
    // Top left, across from the gear and away from the difficulties.
    this.back = createButton('Volver', 1.3, 0.5, actions.onBack, 0.32);
    this.back.panel.mesh.position.set(-2.95, 3.95, -5);
    this.scene.add(this.back.panel.mesh);

    this.gear = new GearSettings(context.settings, () => this.useTargets());
    this.scene.add(...this.gear.objects);
    this.aim = new AimController(this.scene, context);
    this.useTargets();
  }

  update(deltaSeconds: number): void {
    this.aim.update();
    this.elapsed += deltaSeconds;
    this.title.update(this.elapsed);
    this.titlePop.update(deltaSeconds);
    [...this.buttons, this.back].forEach((button) => button.update(deltaSeconds));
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

  private useTargets(): void {
    this.aim.setTargets(this.gear.targets([...this.buttons, this.back].map((b) => b.target)));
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

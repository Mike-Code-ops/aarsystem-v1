import type { Scene } from 'three';
import { FACTOR_SETS, type FactorSetId } from '../core/factorSets';
import { AimController } from './AimController';
import { createOutdoorScene } from './environment';
import type { AppScene, SceneContext } from './types';
import { createButton } from './ui/Button';
import { TextPanel } from './ui/TextPanel';

const BUTTON_TOP = 2.45;
const BUTTON_GAP = 0.7;

export interface WelcomeActions {
  onChooseSet(id: FactorSetId): void;
}

export class WelcomeScene implements AppScene {
  readonly scene: Scene = createOutdoorScene();
  private readonly aim: AimController;

  constructor(context: SceneContext, actions: WelcomeActions) {
    const title = new TextPanel(4.6, 1.2, [
      { text: 'Arquería de multiplicaciones', size: 0.3 },
      { text: 'Elige las tablas para jugar', size: 0.16 },
    ]);
    title.mesh.position.set(0, 3.55, -5);
    this.scene.add(title.mesh);

    // Until the researcher screen exists (D9), the factor set is chosen here.
    const buttons = FACTOR_SETS.map((set, index) => {
      const button = createButton(set.label, 3.6, 0.55, () => actions.onChooseSet(set.id));
      button.panel.mesh.position.set(0, BUTTON_TOP - index * BUTTON_GAP, -5);
      this.scene.add(button.panel.mesh);
      return button.target;
    });

    this.aim = new AimController(this.scene, context);
    this.aim.setTargets(buttons);
  }

  update(): void {
    this.aim.update();
  }

  dispose(): void {
    this.aim.dispose();
  }
}

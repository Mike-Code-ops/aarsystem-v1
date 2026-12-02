import { Scene } from 'three';
import type { FactorSet } from '../core/factorSets';
import { SESSIONS_PER_FACTOR_SET } from '../core/sessionRules';
import { AimController } from './AimController';
import type { AppScene, SceneContext } from './types';
import { type Button, createButton } from './ui/Button';
import { PopIn } from './ui/PopIn';
import { TextPanel } from './ui/TextPanel';

const SESSION_BUTTON_GAP = 1.9;

export interface SessionActions {
  onChooseSession(session: number): void;
  onBack(): void;
}

/** After the difficulty, the session (1, 2 or 3). Moves to the researcher screen in D9. */
export class SessionScene implements AppScene {
  readonly scene = new Scene();
  private readonly aim: AimController;
  private readonly buttons: Button[];
  private readonly titlePop: PopIn;

  constructor(context: SceneContext, set: FactorSet, actions: SessionActions) {
    const title = new TextPanel(4.6, 1.2, [
      { text: set.label, size: 0.3 },
      { text: set.tablesText, size: 0.16 },
      { text: 'Elige la sesión', size: 0.16 },
    ]);
    title.mesh.position.set(0, 3.55, -5);
    this.scene.add(title.mesh);
    this.titlePop = new PopIn(title.mesh);

    const sessions = Array.from({ length: SESSIONS_PER_FACTOR_SET }, (_, index) => {
      const session = index + 1;
      const button = createButton(
        `Sesión ${session}`,
        1.6,
        0.6,
        () => actions.onChooseSession(session),
        0.08 * session,
      );
      const x = (index - (SESSIONS_PER_FACTOR_SET - 1) / 2) * SESSION_BUTTON_GAP;
      button.panel.mesh.position.set(x, 2.3, -5);
      return button;
    });
    const back = createButton('Volver', 1.8, 0.5, actions.onBack, 0.32);
    back.panel.mesh.position.set(0, 1.3, -5);

    this.buttons = [...sessions, back];
    this.scene.add(...this.buttons.map((button) => button.panel.mesh));
    this.aim = new AimController(this.scene, context);
    this.aim.setTargets(this.buttons.map((button) => button.target));
  }

  update(deltaSeconds: number): void {
    this.aim.update();
    this.titlePop.update(deltaSeconds);
    this.buttons.forEach((button) => button.update(deltaSeconds));
  }

  dispose(): void {
    this.aim.dispose();
  }
}

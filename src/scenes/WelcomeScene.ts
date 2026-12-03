import { Scene } from 'three';
import { FACTOR_SETS, type FactorSetId } from '../core/factorSets';
import { AimController } from './AimController';
import type { AppScene, SceneContext } from './types';
import { type Button, createButton } from './ui/Button';
import { drawGear } from './ui/icons';
import { PopIn } from './ui/PopIn';
import { SettingsMenu } from './ui/SettingsMenu';
import { TextPanel, type TextLine } from './ui/TextPanel';

const BUTTON_TOP = 2.5;
const BUTTON_GAP = 0.8;
const TITLE: TextLine = { text: 'Arquería de multiplicaciones', size: 0.3 };
const CHOOSE_LINES: readonly TextLine[] = [TITLE, { text: 'Elige la dificultad', size: 0.16 }];
const ENTER_VR_LINES: readonly TextLine[] = [
  TITLE,
  { text: 'Ponte los lentes y pulsa', size: 0.16 },
  { text: 'Entrar a realidad virtual', size: 0.16 },
];

export interface WelcomeActions {
  onChooseSet(id: FactorSetId): void;
}

export class WelcomeScene implements AppScene {
  readonly scene = new Scene();
  private readonly aim: AimController;
  private readonly context: SceneContext;
  private readonly title = new TextPanel(4.6, 1.2, CHOOSE_LINES);
  private readonly buttons: Button[];
  private readonly titlePop: PopIn;
  private readonly gear: Button;
  private readonly settingsMenu: SettingsMenu;
  private settingsOpen = false;
  private locked?: boolean;

  constructor(context: SceneContext, actions: WelcomeActions) {
    this.context = context;
    this.title.mesh.position.set(0, 3.55, -5);
    this.scene.add(this.title.mesh);
    this.titlePop = new PopIn(this.title.mesh);

    // Until the researcher screen exists (D9), the difficulty and session are chosen here.
    this.buttons = FACTOR_SETS.map((set, index) => {
      const lines = [
        { text: set.label, size: 0.36 },
        { text: set.tablesText, size: 0.2 },
      ];
      const button = createButton(
        lines,
        3.6,
        0.7,
        () => actions.onChooseSet(set.id),
        0.08 * (index + 1),
      );
      button.panel.mesh.position.set(0, BUTTON_TOP - index * BUTTON_GAP, -5);
      this.scene.add(button.panel.mesh);
      return button;
    });

    this.gear = createButton('', 0.62, 0.62, () => this.openSettings(), 0.3, drawGear);
    this.gear.panel.mesh.position.set(3.05, 3.95, -5);
    this.settingsMenu = new SettingsMenu(context.settings, () => this.closeSettings());
    this.settingsMenu.root.position.set(0, 2.6, -4.4);
    this.scene.add(this.gear.panel.mesh, this.settingsMenu.root);

    this.aim = new AimController(this.scene, context);
    this.applyLock();
  }

  update(deltaSeconds: number): void {
    this.applyLock();
    this.aim.update();
    this.titlePop.update(deltaSeconds);
    this.buttons.forEach((button) => button.update(deltaSeconds));
    this.gear.update(deltaSeconds);
    this.settingsMenu.update(deltaSeconds);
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
    this.title.setLines(locked ? ENTER_VR_LINES : CHOOSE_LINES);
    for (const button of [...this.buttons, this.gear]) {
      button.panel.mesh.visible = !locked;
    }
    if (locked) {
      this.settingsOpen = false;
      this.settingsMenu.close();
    }
    this.useTargets();
  }

  private openSettings(): void {
    this.settingsOpen = true;
    this.settingsMenu.open();
    this.useTargets();
  }

  private closeSettings(): void {
    this.settingsOpen = false;
    this.settingsMenu.close();
    this.useTargets();
  }

  private useTargets(): void {
    if (this.locked) {
      this.aim.setTargets([]);
    } else if (this.settingsOpen) {
      this.aim.setTargets(this.settingsMenu.targets);
    } else {
      this.aim.setTargets([...this.buttons, this.gear].map((button) => button.target));
    }
  }
}

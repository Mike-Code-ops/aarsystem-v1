import { Group } from 'three';
import type { ShootTarget } from '../AimController';
import { type Button, createButton } from './Button';
import { drawAsMenu } from './layering';
import { PopIn } from './PopIn';
import { TextPanel } from './TextPanel';

export interface MenuOption {
  readonly label: string;
  readonly onPress: () => void;
}

export interface OverlayLayout {
  readonly width: number;
  /** Options side by side (a yes/no question) or one under the other (a menu). */
  readonly direction: 'row' | 'column';
}

const OPTION_HEIGHT = 0.5;
const OPTION_GAP = 0.62;
const TITLE_SPACE = 0.55;

/**
 * A small menu in front of the game: a title and a few options, drawn above the scene.
 * Used for the pause menu and for "¿Quieres terminar?". Hidden until open().
 */
export class OverlayMenu {
  readonly root = new Group();
  readonly targets: ShootTarget[];
  private readonly buttons: Button[];
  private readonly pop: PopIn;

  constructor(title: string, options: readonly MenuOption[], { width, direction }: OverlayLayout) {
    this.root.visible = false;
    const rows = direction === 'column' ? options.length : 1;
    const height = TITLE_SPACE + rows * OPTION_GAP + 0.25;
    const titleY = 0.5 * (TITLE_SPACE / height);
    const panel = new TextPanel(width, height, [{ text: title, size: 0.25 / height, y: titleY }]);
    this.root.add(panel.mesh);
    this.pop = new PopIn(panel.mesh);

    const optionWidth = direction === 'column' ? width - 0.8 : (width - 0.6) / options.length - 0.2;
    const firstY = height / 2 - TITLE_SPACE - OPTION_GAP / 2;
    this.buttons = options.map(({ label, onPress }, index) => {
      const button = createButton(label, optionWidth, OPTION_HEIGHT, onPress, 0.05 * (index + 1));
      const x =
        direction === 'column' ? 0 : (index - (options.length - 1) / 2) * (optionWidth + 0.2);
      const y = direction === 'column' ? firstY - index * OPTION_GAP : firstY;
      button.panel.mesh.position.set(x, y, 0.02);
      this.root.add(button.panel.mesh);
      return button;
    });
    this.targets = this.buttons.map((button) => button.target);
    drawAsMenu(panel.mesh, this.root);
  }

  open(): void {
    this.root.visible = true;
    this.pop.replay();
    this.buttons.forEach((button) => button.replayAppear());
  }

  close(): void {
    this.root.visible = false;
  }

  update(deltaSeconds: number): void {
    if (this.root.visible) {
      this.pop.update(deltaSeconds);
      this.buttons.forEach((button) => button.update(deltaSeconds));
    }
  }
}

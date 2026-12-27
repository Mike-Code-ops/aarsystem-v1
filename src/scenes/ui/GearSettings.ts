import type { Object3D } from 'three';
import type { SettingsAccess } from '../../settings/SettingsStore';
import type { ShootTarget } from '../AimController';
import { type Button, createButton } from './Button';
import { drawGear } from './icons';
import { SettingsMenu } from './SettingsMenu';

/**
 * The gear at the top right of a menu screen and the "Configuración" it opens. The scene
 * asks it which targets to use: the open menu, or the gear plus the scene's own buttons.
 */
export class GearSettings {
  readonly objects: Object3D[];
  private readonly gear: Button;
  private readonly menu: SettingsMenu;
  private open = false;

  /** `onChange` is called when the menu opens or closes, so the scene updates its targets. */
  constructor(
    settings: SettingsAccess,
    private readonly onChange: () => void,
  ) {
    this.gear = createButton('', 0.62, 0.62, () => this.setOpen(true), 0.3, drawGear);
    this.gear.panel.mesh.position.set(3.05, 3.95, -5);
    this.menu = new SettingsMenu(settings, () => this.setOpen(false));
    this.menu.root.position.set(0, 2.5, -4.4);
    this.objects = [this.gear.panel.mesh, this.menu.root];
  }

  targets(sceneTargets: readonly ShootTarget[]): ShootTarget[] {
    return this.open ? this.menu.targets : [...sceneTargets, this.gear.target];
  }

  /** Hides the gear (and closes the menu), for example behind the "put on the headset" notice. */
  setVisible(visible: boolean): void {
    this.gear.panel.mesh.visible = visible;
    if (!visible && this.open) {
      this.open = false;
      this.menu.close();
    }
  }

  update(deltaSeconds: number): void {
    this.gear.update(deltaSeconds);
    this.menu.update(deltaSeconds);
  }

  private setOpen(open: boolean): void {
    this.open = open;
    if (open) {
      this.menu.open();
    } else {
      this.menu.close();
    }
    this.onChange();
  }
}

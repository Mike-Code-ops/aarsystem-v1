import { Group } from 'three';
import {
  type AimSpeed,
  DEFAULT_SETTINGS,
  type Hand,
  MAX_VOLUME,
  type Settings,
  type VolumeChannel,
  type VrShooting,
  stepVolume,
  toggleMute,
} from '../../settings/settings';
import type { SettingsAccess } from '../../settings/SettingsStore';
import type { ShootTarget } from '../AimController';
import { type Button, createButton } from './Button';
import { drawAsMenu } from './layering';
import { PopIn } from './PopIn';
import { PALETTE } from './palette';
import { type PanelStyle, TextPanel } from './TextPanel';

const WIDTH = 5.6;
// Eight rows, close enough together that the whole menu fits a desktop screen.
const HEIGHT = 4.48;
const ROW_TOP = 1.39;
const ROW_GAP = 0.39;
const ROW_HEIGHT = 0.34;
const LABEL_X = -1.55;
const LABEL_STYLE: PanelStyle = {
  background: 'rgba(0, 0, 0, 0)',
  border: 'rgba(0, 0, 0, 0)',
  textColor: PALETTE.text,
};

const CHANNEL_NAMES: Record<VolumeChannel, string> = {
  master: 'General',
  music: 'Música',
  effects: 'Efectos',
};
const HAND_NAMES: Record<Hand, string> = { right: 'Derecha', left: 'Izquierda' };
const SPEED_NAMES: Record<AimSpeed, string> = { slow: 'Lenta', normal: 'Normal', fast: 'Rápida' };
const SHOOTING_NAMES: Record<VrShooting, string> = { immersive: 'Inmersivo', simple: 'Simple' };

/** Returns true to hold a change back (for example, to ask first); the caller applies it. */
export type HoldBack = (next: Settings) => boolean;

/**
 * "Configuración" inside the scene, like the options menu of a game: volumes, main VR hand,
 * VR shooting, phone aim speed, the FPS counter and the session time on the results. Works
 * the same with mouse, joystick or VR controller.
 */
export class SettingsMenu {
  readonly root = new Group();
  readonly targets: ShootTarget[];
  private readonly buttons: Button[] = [];
  private readonly pop: PopIn;
  private readonly refreshers: ((settings: Settings) => void)[] = [];

  constructor(
    private readonly settings: SettingsAccess,
    onBack: () => void,
    private readonly holdBack?: HoldBack,
  ) {
    this.root.visible = false;
    const background = new TextPanel(WIDTH, HEIGHT, [
      { text: 'Configuración', size: 0.065, y: 0.065 },
    ]);
    this.root.add(background.mesh);
    this.pop = new PopIn(background.mesh);

    (['master', 'music', 'effects'] as const).forEach((channel, row) =>
      this.volumeRow(channel, row),
    );
    this.choiceRow(
      3,
      'Mano en RV',
      ['right', 'left'] as const,
      HAND_NAMES,
      1.1,
      (s) => s.mainHand,
      (s, hand) => ({ ...s, mainHand: hand }),
    );
    this.choiceRow(
      4,
      'Tiro en RV',
      ['immersive', 'simple'] as const,
      SHOOTING_NAMES,
      1.1,
      (s) => s.vrShooting,
      (s, mode) => ({ ...s, vrShooting: mode }),
    );
    this.choiceRow(
      5,
      'Mira en celular',
      ['slow', 'normal', 'fast'] as const,
      SPEED_NAMES,
      0.8,
      (s) => s.aimSpeed,
      (s, speed) => ({ ...s, aimSpeed: speed }),
    );
    this.choiceRow(
      6,
      'Mostrar FPS',
      [true, false] as const,
      { true: 'Sí', false: 'No' },
      1.1,
      (s) => s.showFps,
      (s, show) => ({ ...s, showFps: show }),
    );
    // Only on the results screen; changing it never touches the session or its clock.
    this.choiceRow(
      7,
      'Mostrar tiempo de la sesión',
      [true, false] as const,
      { true: 'Sí', false: 'No' },
      1.1,
      (s) => s.showSessionTime,
      (s, show) => ({ ...s, showSessionTime: show }),
    );

    const bottom = ROW_TOP - ROW_GAP * 8 - 0.12;
    this.add(
      createButton(
        'Restablecer valores',
        2.6,
        0.42,
        () => this.change(DEFAULT_SETTINGS, () => this.settings.reset()),
        0.2,
      ),
      -1.2,
      bottom,
    );
    this.add(createButton('Volver', 1.6, 0.42, onBack, 0.25), 1.55, bottom);
    this.targets = this.buttons.map((button) => button.target);
    drawAsMenu(background.mesh, this.root);
  }

  open(): void {
    this.root.visible = true;
    this.refresh();
    this.pop.replay();
    this.buttons.forEach((button) => button.replayAppear());
  }

  close(): void {
    this.root.visible = false;
  }

  update(deltaSeconds: number): void {
    if (!this.root.visible) {
      return;
    }
    this.pop.update(deltaSeconds);
    this.buttons.forEach((button) => button.update(deltaSeconds));
  }

  private change(next: Settings, write = () => this.settings.set(next)): void {
    if (this.holdBack?.(next)) {
      return;
    }
    write();
    this.refresh();
  }

  private refresh(): void {
    const current = this.settings.get();
    this.refreshers.forEach((refresh) => refresh(current));
  }

  private volumeRow(channel: VolumeChannel, row: number): void {
    const y = rowY(row);
    const label = this.label(y);
    const mute = createButton(
      '',
      1.3,
      ROW_HEIGHT,
      () => this.change(toggleMute(this.settings.get(), channel)),
      0.05 * row,
    );
    this.add(
      createButton(
        '−',
        0.5,
        ROW_HEIGHT,
        () => this.change(stepVolume(this.settings.get(), channel, -1)),
        0.05 * row,
      ),
      0.2,
      y,
    );
    this.add(
      createButton(
        '+',
        0.5,
        ROW_HEIGHT,
        () => this.change(stepVolume(this.settings.get(), channel, 1)),
        0.05 * row,
      ),
      0.8,
      y,
    );
    this.add(mute, 1.85, y);
    this.refreshers.push((settings) => {
      const muted = settings.muted[channel];
      const level = muted ? 'silencio' : `${settings.volume[channel]} de ${MAX_VOLUME}`;
      label.setLines([{ text: `${CHANNEL_NAMES[channel]}: ${level}`, size: 0.55 }]);
      mute.setLabel(muted ? 'Activar' : 'Silenciar');
    });
  }

  private choiceRow<T extends string | boolean>(
    row: number,
    title: string,
    options: readonly T[],
    names: Record<string, string>,
    width: number,
    read: (settings: Settings) => T,
    write: (settings: Settings, value: T) => Settings,
  ): void {
    const y = rowY(row);
    this.label(y).setLines([{ text: title, size: 0.55 }]);
    const choices = options.map((option, index) => {
      const button = createButton(
        names[String(option)],
        width - 0.08,
        ROW_HEIGHT,
        () => this.change(write(this.settings.get(), option)),
        0.05 * row,
      );
      this.add(button, -0.05 + width / 2 + index * width, y);
      return { option, button };
    });
    this.refreshers.push((settings) =>
      choices.forEach(({ option, button }) => button.setSelected(read(settings) === option)),
    );
  }

  private label(y: number): TextPanel {
    const label = new TextPanel(2.3, ROW_HEIGHT, [{ text: '', size: 0.55 }], LABEL_STYLE);
    label.mesh.position.set(LABEL_X, y, 0.01);
    this.root.add(label.mesh);
    return label;
  }

  private add(button: Button, x: number, y: number): void {
    button.panel.mesh.position.set(x, y, 0.02);
    this.root.add(button.panel.mesh);
    this.buttons.push(button);
  }
}

function rowY(row: number): number {
  return ROW_TOP - row * ROW_GAP;
}

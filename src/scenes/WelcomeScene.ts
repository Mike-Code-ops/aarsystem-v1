import type { Scene } from 'three';
import { AimController } from './AimController';
import { createOutdoorScene } from './environment';
import type { AppScene, SceneContext } from './types';
import { createButton } from './ui/Button';
import { TextPanel } from './ui/TextPanel';

export interface WelcomeActions {
  onStart(): void;
}

export class WelcomeScene implements AppScene {
  readonly scene: Scene = createOutdoorScene();
  private readonly aim: AimController;

  constructor(context: SceneContext, actions: WelcomeActions) {
    const title = new TextPanel(4.4, 1.5, [
      { text: 'Arquería de multiplicaciones', size: 0.25 },
      { text: 'Dispara a la diana con el resultado correcto', size: 0.13 },
    ]);
    title.mesh.position.set(0, 3.1, -5);

    const start = createButton('Iniciar', 1.8, 0.6, actions.onStart);
    start.panel.mesh.position.set(0, 1.8, -5);

    this.scene.add(title.mesh, start.panel.mesh);
    this.aim = new AimController(this.scene, context);
    this.aim.setTargets([start.target]);
  }

  update(): void {
    this.aim.update();
  }

  dispose(): void {
    this.aim.dispose();
  }
}

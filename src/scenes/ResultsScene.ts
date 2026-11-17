import type { Scene } from 'three';
import { correctCount } from '../core/session';
import type { SessionState } from '../core/types';
import { AimController } from './AimController';
import { createOutdoorScene } from './environment';
import type { AppScene, SceneContext } from './types';
import { createButton } from './ui/Button';
import { TextPanel } from './ui/TextPanel';

export interface ResultsActions {
  onPlayAgain(): void;
}

export class ResultsScene implements AppScene {
  readonly scene: Scene = createOutdoorScene();
  private readonly aim: AimController;

  constructor(context: SceneContext, session: SessionState, actions: ResultsActions) {
    const summary = new TextPanel(4, 1.5, [
      { text: '¡Buen trabajo!', size: 0.25 },
      { text: `Aciertos: ${correctCount(session)} de ${session.exercises.length}`, size: 0.2 },
    ]);
    summary.mesh.position.set(0, 3.1, -5);

    const playAgain = createButton('Jugar de nuevo', 2.4, 0.6, actions.onPlayAgain);
    playAgain.panel.mesh.position.set(0, 1.8, -5);

    this.scene.add(summary.mesh, playAgain.panel.mesh);
    this.aim = new AimController(this.scene, context);
    this.aim.setTargets([playAgain.target]);
  }

  update(): void {
    this.aim.update();
  }

  dispose(): void {
    this.aim.dispose();
  }
}

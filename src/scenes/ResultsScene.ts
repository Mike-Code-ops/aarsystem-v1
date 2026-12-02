import { Scene } from 'three';
import { correctCount } from '../core/session';
import type { SessionState } from '../core/types';
import { AimController } from './AimController';
import type { AppScene, SceneContext } from './types';
import { type Button, createButton } from './ui/Button';
import { PopIn } from './ui/PopIn';
import { TextPanel } from './ui/TextPanel';

export interface ResultsActions {
  onPlayAgain(): void;
}

export class ResultsScene implements AppScene {
  readonly scene = new Scene();
  private readonly aim: AimController;
  private readonly playAgain: Button;
  private readonly summaryPop: PopIn;

  constructor(context: SceneContext, session: SessionState, actions: ResultsActions) {
    const summary = new TextPanel(4, 1.5, [
      { text: '¡Buen trabajo!', size: 0.25 },
      { text: `Aciertos: ${correctCount(session)} de ${session.exercises.length}`, size: 0.2 },
    ]);
    summary.mesh.position.set(0, 3.1, -5);
    this.summaryPop = new PopIn(summary.mesh);

    this.playAgain = createButton('Jugar de nuevo', 2.4, 0.6, actions.onPlayAgain, 0.15);
    this.playAgain.panel.mesh.position.set(0, 1.8, -5);

    this.scene.add(summary.mesh, this.playAgain.panel.mesh);
    this.aim = new AimController(this.scene, context);
    this.aim.setTargets([this.playAgain.target]);
  }

  update(deltaSeconds: number): void {
    this.aim.update();
    this.summaryPop.update(deltaSeconds);
    this.playAgain.update(deltaSeconds);
  }

  dispose(): void {
    this.aim.dispose();
  }
}

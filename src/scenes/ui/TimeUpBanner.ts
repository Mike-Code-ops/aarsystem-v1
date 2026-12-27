import { ArcText } from './ArcText';
import { bounceScale, bounceTilt } from './bounce';
import { MENU_LAYER } from './layering';

/** "¡Tiempo!" in big gold letters in front of the player, drawn over the whole game. */
export class TimeUpBanner {
  private readonly text = new ArcText('¡Tiempo!', 4.6, 1.7, 2.55, { fontSize: 0.8, arch: 6 });
  readonly mesh = this.text.mesh;
  private shownFor = 0;

  constructor() {
    this.text.mesh.position.z = -3.4;
    this.text.mesh.visible = false;
    this.text.mesh.renderOrder = MENU_LAYER + 2;
    this.text.mesh.material.depthTest = false;
  }

  show(): void {
    this.shownFor = 0;
    this.text.mesh.visible = true;
    this.update(0);
  }

  update(deltaSeconds: number): void {
    if (!this.text.mesh.visible) {
      return;
    }
    this.shownFor += deltaSeconds;
    this.text.update(this.shownFor);
    this.text.mesh.scale.setScalar(Math.max(bounceScale(this.shownFor), 0.001));
    this.text.mesh.rotation.z = bounceTilt(this.shownFor);
  }
}

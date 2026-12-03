import type { PerspectiveCamera } from 'three';
import { FrameRateCounter } from './frameRate';
import { TextPanel } from './ui/TextPanel';

const ALWAYS_ON_TOP = 2000;

/**
 * Small "72 FPS" panel that follows the view (it hangs from the camera), so it also works in
 * VR. Hidden until ?debug=fps or the setting turns it on.
 */
export class FpsMeter {
  private readonly counter = new FrameRateCounter();
  // Twice the size at twice the distance: same look, sharper text.
  private readonly panel = new TextPanel(0.72, 0.24, [{ text: '-- FPS', size: 0.6 }]);

  constructor(camera: PerspectiveCamera) {
    const { mesh } = this.panel;
    // Lower left of the view, away from the question panel and the targets.
    mesh.position.set(-0.7, -0.55, -2);
    mesh.material.depthTest = false;
    mesh.renderOrder = ALWAYS_ON_TOP;
    mesh.visible = false;
    camera.add(mesh);
  }

  /** Shown with ?debug=fps or the "Mostrar FPS" setting. */
  setVisible(visible: boolean): void {
    this.panel.mesh.visible = visible;
  }

  tick(timeMs: number): void {
    if (!this.panel.mesh.visible) {
      return;
    }
    const fps = this.counter.add(timeMs);
    if (fps !== undefined) {
      this.panel.setLines([{ text: `${Math.round(fps)} FPS`, size: 0.6 }]);
    }
  }
}

import { Color, type PerspectiveCamera, Scene } from 'three';
import { PALETTE } from './ui/palette';
import { TextPanel } from './ui/TextPanel';

/** "Gira tu celular" panel, shown instead of the game while a phone is in portrait. */
export function createRotateNotice(camera: PerspectiveCamera): Scene {
  const scene = new Scene();
  scene.background = new Color(PALETTE.sky);
  const panel = new TextPanel(3, 1.4, [
    { text: 'Gira tu celular', size: 0.3 },
    { text: 'Para jugar, ponlo en horizontal', size: 0.15 },
  ]);
  panel.mesh.position.set(0, 2.2, -5);
  panel.mesh.lookAt(camera.position);
  scene.add(panel.mesh);
  return scene;
}

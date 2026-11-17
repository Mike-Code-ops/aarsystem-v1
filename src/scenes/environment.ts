import {
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Scene,
} from 'three';
import { PALETTE } from './ui/palette';

/** A new scene with sky, grass and lights, shared look for every screen. */
export function createOutdoorScene(): Scene {
  const scene = new Scene();
  scene.background = new Color(PALETTE.sky);
  scene.add(new HemisphereLight(PALETTE.sky, PALETTE.ground, 1.6));

  const sun = new DirectionalLight(0xffffff, 1.2);
  sun.position.set(3, 8, 4);
  scene.add(sun);

  const ground = new Mesh(
    new PlaneGeometry(200, 200),
    new MeshStandardMaterial({ color: PALETTE.ground }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  return scene;
}

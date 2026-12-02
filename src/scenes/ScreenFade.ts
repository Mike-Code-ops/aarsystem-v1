import { BackSide, Mesh, MeshBasicMaterial, type PerspectiveCamera, SphereGeometry } from 'three';

const RADIUS = 0.4;
const ALWAYS_ON_TOP = 3000;
// Soft sky white: a gentle wash instead of a black blink.
const COLOR = 0xe3f2fb;

/**
 * Fade between screens: a small sphere of color around the head that hangs from the camera.
 * In VR it covers both eyes evenly and nothing moves, so it does not cause dizziness.
 */
export class ScreenFade {
  private readonly material = new MeshBasicMaterial({
    color: COLOR,
    side: BackSide,
    transparent: true,
    opacity: 0,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  private readonly sphere = new Mesh(new SphereGeometry(RADIUS, 16, 12), this.material);

  constructor(camera: PerspectiveCamera) {
    this.sphere.renderOrder = ALWAYS_ON_TOP;
    this.sphere.visible = false;
    camera.add(this.sphere);
  }

  /** 0 shows the scene, 1 covers it completely. */
  setLevel(level: number): void {
    this.material.opacity = level;
    this.sphere.visible = level > 0;
  }
}

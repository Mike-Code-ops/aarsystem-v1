import { MathUtils, Vector3 } from 'three';
import { Sky } from 'three/addons/objects/Sky.js';

// Sun behind the player and to the right, fairly high: warm light on everything ahead.
const SUN_ELEVATION_DEG = 35;
const SUN_AZIMUTH_DEG = 35;

/** Clear, warm analytic sky (three.js Sky addon) and the direction of its sun. */
export function createSky(): { sky: Sky; sunDirection: Vector3 } {
  const sky = new Sky();
  sky.name = 'sky';
  // The shader draws the sky at the far plane, so the box size only needs to contain the view.
  sky.scale.setScalar(1000);
  const sunDirection = new Vector3().setFromSphericalCoords(
    1,
    MathUtils.degToRad(90 - SUN_ELEVATION_DEG),
    MathUtils.degToRad(SUN_AZIMUTH_DEG),
  );
  const { uniforms } = sky.material;
  uniforms.turbidity.value = 2.5;
  uniforms.rayleigh.value = 1.2;
  uniforms.mieCoefficient.value = 0.004;
  uniforms.mieDirectionalG.value = 0.85;
  uniforms.sunPosition.value.copy(sunDirection);
  // The addon can draw its own clouds; the scenery uses low-poly clouds instead.
  if (uniforms.cloudCoverage) {
    uniforms.cloudCoverage.value = 0;
  }
  return { sky, sunDirection };
}

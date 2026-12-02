import { DirectionalLight, HemisphereLight, type Light, type Vector3 } from 'three';
import { ENVIRONMENT_COLORS } from './colors';

/** Soft sky light plus a warm sun from the same direction as the Sky's sun. No shadows. */
export function createLights(sunDirection: Vector3): Light[] {
  const hemisphere = new HemisphereLight(
    ENVIRONMENT_COLORS.hemisphereSky,
    ENVIRONMENT_COLORS.hemisphereGround,
    2.1,
  );
  const sun = new DirectionalLight(ENVIRONMENT_COLORS.sun, 2.2);
  sun.position.copy(sunDirection).multiplyScalar(100);
  return [hemisphere, sun];
}

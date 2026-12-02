import { Fog, Group } from 'three';
import { createSeededRandom } from '../../core/random';
import type { Backdrop } from '../SceneManager';
import { createCastle, isNearCastle } from './castle';
import { createClouds } from './clouds';
import { ENVIRONMENT_COLORS } from './colors';
import { createIslands } from './islands';
import { createLights } from './lighting';
import { createMountains } from './mountains';
import { createProps } from './props';
import { createSky } from './sky';
import { createTerrain } from './terrain';
import { createTrees } from './trees';

/** Fixed seed: the scenery is the same on every device and every run. */
export const ENVIRONMENT_SEED = 3110;
const FOG_NEAR = 45;
const FOG_FAR = 190;

/**
 * Builds the whole fantasy scenery once. Every piece comes from its own module and can be
 * swapped for a glTF model with the same name and position.
 */
export function createEnvironment(): Backdrop {
  const random = createSeededRandom(ENVIRONMENT_SEED);
  const { sky, sunDirection } = createSky();
  const root = new Group();
  root.name = 'environment';
  root.add(
    sky,
    createTerrain(),
    createMountains(random),
    ...createTrees(random, isNearCastle),
    ...createProps(random, isNearCastle),
    createCastle(),
    createIslands(random),
    createClouds(random),
    ...createLights(sunDirection),
  );
  // Nothing in the scenery moves: compute every matrix once and skip it on later frames.
  root.updateMatrixWorld(true);
  root.traverse((object) => {
    object.matrixAutoUpdate = false;
    object.matrixWorldAutoUpdate = false;
  });
  return { root, fog: new Fog(ENVIRONMENT_COLORS.skyHorizon, FOG_NEAR, FOG_FAR) };
}

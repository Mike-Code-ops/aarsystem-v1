import { Fog, Group } from 'three';
import { createSeededRandom } from '../../core/random';
import type { Backdrop } from '../SceneManager';
import { createCastle, isNearCastle } from './castle';
import { createClouds } from './clouds';
import { ENVIRONMENT_COLORS } from './colors';
import { createIslands } from './islands';
import { createLights } from './lighting';
import { createMountains } from './mountains';
import { clearPath, createPath } from './pathMesh';
import { createProps } from './props';
import { createShadowDiscs, spotsUnder } from './shadows';
import { createSky } from './sky';
import { createTerrain } from './terrain';
import { createTrees } from './trees';

/** Fixed seed: the scenery is the same on every device and every run. */
export const ENVIRONMENT_SEED = 3110;
const FOG_NEAR = 45;
const FOG_FAR = 190;
// Shadow radius per unit of scale, roughly the size of each crown or rock.
const SHADOW_RADIUS = { trees: [1.5, 1.6, 1.2], rocks: 0.7 };

/**
 * Builds the whole fantasy scenery once. Every piece comes from its own module and can be
 * swapped for a glTF model with the same name and position.
 */
export function createEnvironment(): Backdrop {
  const random = createSeededRandom(ENVIRONMENT_SEED);
  const { sky, sunDirection } = createSky();
  // Same order of random draws as before the living parts, so the old pieces stay put.
  const mountains = createMountains(random);
  const trees = createTrees(random, isNearCastle).map(clearPath);
  const props = createProps(random, isNearCastle).map(clearPath);
  const [rocks] = props;
  const islands = createIslands(random);
  const clouds = createClouds(random);
  const path = createPath(random);
  const shadows = createShadowDiscs([
    ...trees.flatMap((mesh, index) => spotsUnder(mesh, SHADOW_RADIUS.trees[index])),
    ...spotsUnder(rocks, SHADOW_RADIUS.rocks),
  ]);

  const root = new Group();
  root.name = 'environment';
  root.add(
    sky,
    createTerrain(),
    mountains,
    path,
    shadows,
    ...trees,
    ...props,
    createCastle(),
    islands,
    clouds,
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

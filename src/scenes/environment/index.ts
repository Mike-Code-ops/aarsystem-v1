import { Fog, Group, type InstancedMesh, type Object3D } from 'three';
import { createSeededRandom } from '../../core/random';
import type { Backdrop } from '../SceneManager';
import { createCastle, isNearCastle } from './castle';
import { createClouds } from './clouds';
import { ENVIRONMENT_COLORS } from './colors';
import { createDragon } from './dragon';
import { ISLANDS, createIslands } from './islands';
import { createLights } from './lighting';
import { createMountains } from './mountains';
import { cloudDrift, steadyClock } from './motion';
import { type SceneryPart, hiddenParts } from './parts';
import { clearPath, createPath } from './pathMesh';
import { createProps } from './props';
import { createShadowDiscs, spotsUnder } from './shadows';
import { createSky } from './sky';
import { createTerrain, isOnCliff, useTerraces } from './terrain';
import { removeCopies } from './instances';
import { createTrees } from './trees';
import { createWaterfall } from './waterfall';

/** Fixed seed: the scenery is the same on every device and every run. */
export const ENVIRONMENT_SEED = 3110;
const FOG_NEAR = 45;
const FOG_FAR = 190;
// Shadow radius per unit of scale, roughly the size of each crown or rock.
const SHADOW_RADIUS = { trees: [1.5, 1.6, 1.2], rocks: 0.7 };

/**
 * Builds the whole fantasy scenery once. Every piece comes from its own module and can be
 * swapped for a glTF model with the same name and position. update(seconds) moves the
 * living parts: wind in the grass, the waterfall, the clouds and the dragon. `hidden` leaves
 * parts out (`?ocultar=` in the address), to measure what each one costs.
 */
export function createEnvironment(
  hidden: ReadonlySet<SceneryPart> = hiddenParts(window.location.search),
): Backdrop {
  const shown = (part: SceneryPart, objects: Object3D[]): Object3D[] =>
    hidden.has(part) ? [] : objects;
  useTerraces(!hidden.has('terreno'));
  const random = createSeededRandom(ENVIRONMENT_SEED);
  // Nothing grows on the rock walls between terraces.
  const offCliffs = (mesh: InstancedMesh) => removeCopies(clearPath(mesh), isOnCliff);
  const { sky, sunDirection } = createSky();
  // Same order of random draws as before the living parts, so the old pieces stay put.
  const mountains = createMountains(random);
  const trees = createTrees(random, isNearCastle).map(offCliffs);
  const props = createProps(random, isNearCastle);
  props.meshes.forEach(offCliffs);
  const [rocks] = props.meshes;
  const islands = createIslands(random);
  const clouds = createClouds(random);
  const path = createPath(random);
  const waterfall = createWaterfall(ISLANDS[0].position, ISLANDS[0].radius);
  const dragon = createDragon();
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
    ...props.meshes,
    ...shown('castillo', [createCastle()]),
    islands,
    waterfall.mesh,
    clouds,
    dragon.object,
    ...createLights(sunDirection),
  );
  // Most of the scenery never moves: compute every matrix once and skip it on later frames.
  // The clouds and the dragon move, so they keep their matrices live and update() refreshes them.
  root.updateMatrixWorld(true);
  const moving = [clouds, dragon.object];
  root.traverse((object) => {
    const isMoving = moving.some((part) => part === object || isInside(object, part));
    object.matrixAutoUpdate = isMoving;
    object.matrixWorldAutoUpdate = isMoving;
  });

  // The living parts follow a steady clock, never the raw frame time (it can jump in VR).
  const clock = steadyClock();
  return {
    root,
    fog: new Fog(ENVIRONMENT_COLORS.skyHorizon, FOG_NEAR, FOG_FAR),
    update: (frameSeconds) => {
      const seconds = clock(frameSeconds);
      props.setTime(seconds);
      waterfall.update(seconds);
      clouds.rotation.y = cloudDrift(seconds);
      dragon.update(seconds);
      // The frozen root skips its children, so the moving parts refresh themselves.
      moving.forEach((part) => part.updateMatrixWorld());
    },
  };
}

function isInside(object: Object3D, ancestor: Object3D): boolean {
  for (let parent = object.parent; parent; parent = parent.parent) {
    if (parent === ancestor) {
      return true;
    }
  }
  return false;
}

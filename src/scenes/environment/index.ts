import { Fog, Group, type InstancedMesh, type Object3D } from 'three';
import { createSeededRandom } from '../../core/random';
import type { Backdrop } from '../SceneManager';
import {
  BIG_WATERFALL_SPOT,
  CLIFF_HEIGHT,
  createBigWaterfall,
  isNearBigWaterfall,
} from './bigWaterfall';
import { createBridge, isNearBridge } from './bridge';
import { createHuts, hutSpots } from './huts';
import { createCastle, isNearCastle } from './castle';
import { createClouds } from './clouds';
import { ENVIRONMENT_COLORS } from './colors';
import { createDragon } from './dragon';
import { createForest } from './forest';
import { FRONT_ISLANDS, ISLANDS, createFrontIslands, createIslands } from './islands';
import { createLights } from './lighting';
import { createLake, isNearLake } from './lake';
import { createLookout, isNearLookout } from './lookout';
import { createMountains } from './mountains';
import { cloudDrift, steadyClock } from './motion';
import { type SceneryPart, hiddenParts } from './parts';
import { clearPath, createPath } from './pathMesh';
import { isNearPath } from './path';
import { createProps } from './props';
import { createShadowDiscs, spotsUnder } from './shadows';
import { createSky } from './sky';
import { createStairsAndPortal, isNearStairs } from './stairs';
import { createStatues, isNearStatue } from './statues';
import { type GroundPoint, valleyWeight } from './layout';
import { createTower, isNearTower } from './tower';
import { createTerrain, isOnCliff, terrainHeight, useTerraces, useValley } from './terrain';
import { removeCopies } from './instances';
import { createWaterfall } from './waterfall';

/** Fixed seed: the scenery is the same on every device and every run. */
export const ENVIRONMENT_SEED = 3110;
const FOG_NEAR = 45;
const FOG_FAR = 190;
// Shadow radius per unit of scale: each kind of tree (pine, round, tall pine, autumn, valley) and rocks.
const SHADOW_RADIUS = { trees: [1.5, 1.6, 1.2, 2.2, 2.2], rocks: 0.7 };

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
  useValley(!hidden.has('lago'));
  const random = createSeededRandom(ENVIRONMENT_SEED);
  // The newer landmarks: none of them takes random draws, so the older pieces stay put.
  const landmarks: Landmark[] = [];
  if (!hidden.has('escaleras')) {
    const stairs = createStairsAndPortal();
    landmarks.push({ ...stairs, isNear: isNearStairs });
  }
  if (!hidden.has('mirador')) {
    landmarks.push({ object: createLookout(), isNear: isNearLookout });
  }
  if (!hidden.has('lago')) {
    landmarks.push({ ...createLake(), isNear: isNearLake });
  }
  if (!hidden.has('islas')) {
    landmarks.push(createFrontIslandsWithFalls());
  }
  if (!hidden.has('estatuas')) {
    landmarks.push({ object: createStatues(), isNear: isNearStatue });
  }
  if (!hidden.has('puente')) {
    landmarks.push({ object: createBridge(), isNear: isNearBridge });
  }
  if (!hidden.has('cascada')) {
    landmarks.push({ ...createBigWaterfall(), isNear: isNearBigWaterfall });
  }
  // Nothing grows on the rock walls between terraces, on the path or on a landmark.
  const taken = (point: GroundPoint) =>
    isOnCliff(point) || landmarks.some((landmark) => landmark.isNear?.(point));
  if (!hidden.has('chozas')) {
    const spots = hutSpots((point) => taken(point) || isNearPath(point) || isNearCastle(point));
    const isNear = ({ x, z }: GroundPoint) =>
      spots.some((spot) => Math.hypot(x - spot.x, z - spot.z) < 6);
    landmarks.push({ ...createHuts(spots), isNear });
  }
  const offCliffs = (mesh: InstancedMesh) => removeCopies(clearPath(mesh), taken);
  const { sky, sunDirection } = createSky();
  // Same order of random draws as before the living parts, so the old pieces stay put.
  const mountains = createMountains(random);
  if (!hidden.has('torre')) {
    landmarks.push({ object: createTower(mountains), isNear: isNearTower });
  }
  const forest = createForest(random, {
    avoid: isNearCastle,
    clear: offCliffs,
    autumnAvoid: hidden.has('arboles')
      ? undefined
      : (point) => isNearCastle(point) || isNearPath(point) || taken(point),
    valley: hidden.has('lago')
      ? undefined
      : {
          isIn: (point) => valleyWeight(point) > 0.3,
          avoid: (point) => isNearCastle(point) || isNearPath(point) || taken(point),
        },
  });
  const props = createProps(random, isNearCastle);
  props.meshes.forEach(offCliffs);
  const [rocks] = props.meshes;
  const islands = createIslands(random);
  const clouds = createClouds(random);
  const path = createPath(random);
  const waterfall = createWaterfall(ISLANDS[0].position, ISLANDS[0].radius);
  const dragon = createDragon();
  const shadows = createShadowDiscs([
    ...forest.meshes.flatMap((mesh, index) => spotsUnder(mesh, SHADOW_RADIUS.trees[index])),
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
    ...forest.meshes,
    ...props.meshes,
    ...shown('castillo', [createCastle()]),
    islands,
    waterfall.mesh,
    clouds,
    ...landmarks.map((landmark) => landmark.object),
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
      landmarks.forEach((landmark) => landmark.update?.(seconds));
      clouds.rotation.y = cloudDrift(seconds);
      dragon.update(seconds);
      // The frozen root skips its children, so the moving parts refresh themselves.
      moving.forEach((part) => part.updateMatrixWorld());
    },
  };
}

/**
 * Where the scenery's waterfalls sound from (the middle of each fall) and how loud: the big
 * one, and softer the small ones of the islands. Parts left out by `?ocultar=` are silent.
 */
export function waterSounds(
  hidden: ReadonlySet<SceneryPart> = hiddenParts(window.location.search),
): { x: number; y: number; z: number; loudness: number }[] {
  const { x, z } = BIG_WATERFALL_SPOT;
  const islands = [ISLANDS[0], ...(hidden.has('islas') ? [] : FRONT_ISLANDS)];
  return [
    ...(hidden.has('cascada')
      ? []
      : [{ x, y: terrainHeight(x, z) + CLIFF_HEIGHT / 2, z, loudness: 1 }]),
    ...islands.map(({ position }) => ({ ...position, y: position.y - 10, loudness: 0.3 })),
  ];
}

/** The islands at the front corners, each with its small waterfall. */
function createFrontIslandsWithFalls(): Landmark {
  const group = new Group();
  group.name = 'front-islands';
  const falls = FRONT_ISLANDS.map(({ position, radius }) => createWaterfall(position, radius));
  group.add(createFrontIslands(), ...falls.map((fall) => fall.mesh));
  return { object: group, update: (seconds) => falls.forEach((fall) => fall.update(seconds)) };
}

/** A landmark of the scenery: what it draws, what moves in it and the ground it keeps clear. */
interface Landmark {
  readonly object: Object3D;
  update?(seconds: number): void;
  isNear?(point: GroundPoint): boolean;
}

function isInside(object: Object3D, ancestor: Object3D): boolean {
  for (let parent = object.parent; parent; parent = parent.parent) {
    if (parent === ancestor) {
      return true;
    }
  }
  return false;
}

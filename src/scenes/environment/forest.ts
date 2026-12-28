import type { InstancedMesh } from 'three';
import type { RandomFn } from '../../core/types';
import {
  AUTUMN_CROWN_MAX,
  AUTUMN_CROWN_RADIUS,
  createAutumnTrees,
  createValleyTrees,
} from './autumnTrees';
import { removeCopies } from './instances';
import type { GroundPoint } from './layout';
import { TREE_CROWN_RADII, createTrees } from './trees';

export interface ForestOptions {
  /** Where the trees of before are never placed (the castle). */
  readonly avoid: (point: GroundPoint) => boolean;
  /** Takes the trees of before off the ground kept clear after placing them (path, walls). */
  readonly clear: (mesh: InstancedMesh) => InstancedMesh;
  /** Where autumn trees are never placed; without it there are none (`?ocultar=arboles`). */
  readonly autumnAvoid?: (point: GroundPoint) => boolean;
  /**
   * The valley ahead (`?ocultar=lago` leaves it out): the trees of before give way there to
   * a calm autumn forest, never placed where `avoid` says.
   */
  readonly valley?: {
    readonly isIn: (point: GroundPoint) => boolean;
    readonly avoid: (point: GroundPoint) => boolean;
  };
}

/** One instanced mesh per kind of tree, with the crown radius of each copy at size 1. */
export interface Forest {
  readonly meshes: InstancedMesh[];
  readonly crownRadii: number[];
}

interface Crown {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}

/**
 * Every tree on the ground: the three kinds of before and the autumn ones. No two crowns
 * overlap: where two trees of before would, the later one is taken out, and the autumn
 * trees are only placed where they have room.
 */
export function createForest(random: RandomFn, options: ForestOptions): Forest {
  const { autumnAvoid, valley } = options;
  const meshes = createTrees(random, options.avoid)
    .map(options.clear)
    .map((mesh) => (valley ? removeCopies(mesh, valley.isIn) : mesh));
  const crownRadii: number[] = [...TREE_CROWN_RADII];
  const crowns = spaceOut(meshes, crownRadii);
  const crowded = ({ x, z }: GroundPoint) =>
    crowns.some((crown) => Math.hypot(crown.x - x, crown.z - z) < crown.radius + AUTUMN_CROWN_MAX);
  if (autumnAvoid) {
    const autumn = createAutumnTrees((point) => autumnAvoid(point) || crowded(point));
    meshes.push(autumn);
    crownRadii.push(AUTUMN_CROWN_RADIUS);
    crowns.push(...spaceOut([autumn], [AUTUMN_CROWN_RADIUS]));
  }
  if (valley) {
    meshes.push(createValleyTrees((point) => valley.avoid(point) || crowded(point)));
    crownRadii.push(AUTUMN_CROWN_RADIUS);
  }
  return { meshes, crownRadii };
}

/** Takes out every copy whose crown would touch the crown of a copy kept before it. */
function spaceOut(meshes: readonly InstancedMesh[], crownRadii: readonly number[]): Crown[] {
  const kept: Crown[] = [];
  meshes.forEach((mesh, index) =>
    removeCopies(mesh, ({ x, z }, scale) => {
      const radius = crownRadii[index] * scale;
      if (kept.some((other) => Math.hypot(other.x - x, other.z - z) < other.radius + radius)) {
        return true;
      }
      kept.push({ x, z, radius });
      return false;
    }),
  );
  return kept;
}

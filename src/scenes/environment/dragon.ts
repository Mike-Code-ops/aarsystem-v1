import {
  BufferGeometry,
  ConeGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
} from 'three';
import { ENVIRONMENT_COLORS as C } from './colors';
import { dragonPose } from './dragonFlight';
import { glowingLowPolyMaterial, merge, piece } from './lowPoly';

// Big enough to make out far beyond the mountains, small enough to stay in the background.
const SIZE = 2.4;

/** A simple low-poly dragon (body, head, tail and two flapping wings) and its flight. */
export function createDragon() {
  const dragon = new Group();
  dragon.name = 'dragon';
  dragon.scale.setScalar(SIZE);
  const bodyMaterial = glowingLowPolyMaterial(0x202838);
  const wingMaterial = new MeshLambertMaterial({
    color: C.dragonWing,
    flatShading: true,
    side: DoubleSide,
    emissive: 0x241a3a,
  });
  // Past the mountains the fog would hide it completely; it fades in and out instead.
  const materials = [bodyMaterial, wingMaterial];
  materials.forEach((material) => {
    material.fog = false;
    material.transparent = true;
  });
  const body = new Mesh(merge(bodyParts()), bodyMaterial);
  const left = new Mesh(wingGeometry(1), wingMaterial);
  const right = new Mesh(wingGeometry(-1), wingMaterial);
  left.position.set(0.3, 0.3, 0.2);
  right.position.set(-0.3, 0.3, 0.2);
  dragon.add(body, left, right);
  dragon.visible = false;

  return {
    object: dragon,
    /** `seconds` is the steady scenery time. */
    update: (seconds: number) => {
      const pose = dragonPose(seconds);
      dragon.visible = pose.visible;
      if (!pose.visible) {
        return;
      }
      materials.forEach((material) => (material.opacity = pose.opacity));
      dragon.position.set(pose.x, pose.y, pose.z);
      dragon.rotation.y = pose.heading;
      left.rotation.z = pose.flap;
      right.rotation.z = -pose.flap;
    },
  };
}

/** Body along +Z (the way it flies): belly, neck and head ahead, tail behind. */
function bodyParts(): BufferGeometry[] {
  const along = (x: number, y: number, z: number, turnX: number) =>
    new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationX(turnX));
  const body = new IcosahedronGeometry(0.8, 0);
  body.scale(0.8, 0.7, 1.6);
  const belly = new IcosahedronGeometry(0.55, 0);
  belly.scale(0.8, 0.5, 1.3);
  return [
    piece(body, C.dragon),
    piece(belly, C.dragonBelly, new Matrix4().makeTranslation(0, -0.3, 0.1)),
    piece(new ConeGeometry(0.35, 1.4, 5), C.dragon, along(0, 0.5, 1.6, Math.PI / 3)),
    piece(new ConeGeometry(0.3, 0.8, 5), C.dragon, along(0, 0.95, 2.3, Math.PI / 2)),
    piece(new ConeGeometry(0.45, 3.2, 5), C.dragon, along(0, -0.1, -2.6, -Math.PI / 2)),
    piece(new ConeGeometry(0.12, 0.5, 4), C.dragonBelly, along(0.15, 1.25, 2.1, -0.4)),
    piece(new ConeGeometry(0.12, 0.5, 4), C.dragonBelly, along(-0.15, 1.25, 2.1, -0.4)),
  ];
}

/** A wide flat wing to one side (side = 1 left, -1 right), hinged at the body. */
function wingGeometry(side: number): BufferGeometry {
  const s = side;
  const geometry = new BufferGeometry();
  // prettier-ignore
  geometry.setAttribute('position', new Float32BufferAttribute([
    0, 0, 0.8,    s * 3.2, 0.3, 0.2,   s * 1.2, 0, -0.6,
    s * 1.2, 0, -0.6,   s * 3.2, 0.3, 0.2,   s * 2.6, 0, -1.2,
  ], 3));
  geometry.computeVertexNormals();
  return geometry;
}

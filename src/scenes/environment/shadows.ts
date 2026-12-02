import {
  CanvasTexture,
  CircleGeometry,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Object3D,
  Vector3,
} from 'three';
import { ENVIRONMENT_COLORS } from './colors';
import { groundHeight } from './terrain';

const LIFT = 0.05;

export interface ShadowSpot {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}

/**
 * Soft dark disc, darker in the middle: a cheap shadow without real-time lighting. Each
 * set of shadows gets its own, because a scene frees its materials when it closes.
 */
function shadowMaterial(): MeshBasicMaterial {
  return new MeshBasicMaterial({
    color: ENVIRONMENT_COLORS.shadow,
    alphaMap: radialFade(),
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}

/** Fake shadows: one flat disc on the ground under each spot, all in one draw call. */
export function createShadowDiscs(spots: readonly ShadowSpot[], name = 'shadows'): InstancedMesh {
  const disc = new CircleGeometry(1, 14);
  disc.rotateX(-Math.PI / 2);
  const mesh = new InstancedMesh(disc, shadowMaterial(), spots.length);
  mesh.name = name;
  const placer = new Object3D();
  spots.forEach(({ x, z, radius }, index) => {
    placer.position.set(x, groundHeight(x, z) + LIFT, z);
    placer.scale.set(radius, 1, radius);
    placer.updateMatrix();
    mesh.setMatrixAt(index, placer.matrix);
  });
  mesh.computeBoundingSphere();
  return mesh;
}

/** Shadow spots under every copy of an instanced mesh, sized by each copy's scale. */
export function spotsUnder(mesh: InstancedMesh, radius: number): ShadowSpot[] {
  const matrix = new Matrix4();
  const position = new Vector3();
  const scale = new Vector3();
  return Array.from({ length: mesh.count }, (_, index) => {
    mesh.getMatrixAt(index, matrix);
    position.setFromMatrixPosition(matrix);
    scale.setFromMatrixScale(matrix);
    return { x: position.x, z: position.z, radius: radius * scale.x };
  });
}

function radialFade(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.55, '#b0b0b0');
    gradient.addColorStop(1, '#000000');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
  }
  return new CanvasTexture(canvas);
}

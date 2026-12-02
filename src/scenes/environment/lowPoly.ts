import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Matrix4,
  MeshLambertMaterial,
  type ColorRepresentation,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';

/** One material for almost all the scenery: flat faces, color stored per vertex. */
export const lowPolyMaterial = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
/** Same look for thin parts seen from both sides (flags). */
export const lowPolyDoubleSided = new MeshLambertMaterial({
  vertexColors: true,
  flatShading: true,
  side: DoubleSide,
});

/** For things floating in the sky (clouds, islands): a soft glow keeps their undersides from going dark. */
export function glowingLowPolyMaterial(glow: ColorRepresentation): MeshLambertMaterial {
  return new MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: glow });
}

/**
 * Low-poly material whose vertices sway with the wind: the higher a vertex sits in its
 * shape, the more it moves. Each copy of an instanced mesh sways a little out of step.
 */
export function windyLowPolyMaterial(): {
  material: MeshLambertMaterial;
  setTime(s: number): void;
} {
  const time = { value: 0 };
  const material = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 root = instanceMatrix[3].xyz;
        float gust = sin(uTime * 1.7 + root.x * 0.35 + root.z * 0.27)
          + 0.5 * sin(uTime * 2.9 + root.x * 0.8);
        float bend = gust * 0.09 * max(position.y, 0.0) / 0.5;
        transformed.x += bend;
        transformed.z += bend * 0.5;`,
      );
  };
  return { material, setTime: (seconds) => (time.value = seconds) };
}

const noise = new ImprovedNoise();

/** Deterministic 3D noise around -1..1 (ImprovedNoise uses a fixed table, no seed needed). */
export function noise3(x: number, y: number, z: number): number {
  return noise.noise(x, y, z);
}

/**
 * Prepares a shape for merging: unshares its vertices (flat faces), moves it with the
 * matrix and paints it one color.
 */
export function piece(
  geometry: BufferGeometry,
  color: ColorRepresentation,
  matrix?: Matrix4,
): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  if (matrix) {
    flat.applyMatrix4(matrix);
  }
  paint(flat, () => new Color(color));
  return flat;
}

/** Sets a color for every vertex, chosen by its position. */
export function paint(
  geometry: BufferGeometry,
  colorAt: (x: number, y: number, z: number) => Color,
): void {
  const position = geometry.getAttribute('position');
  const colors: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const color = colorAt(position.getX(i), position.getY(i), position.getZ(i));
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
}

/** Sets one color per triangle (chosen at its centre), for a faceted low-poly look. */
export function paintFaces(
  geometry: BufferGeometry,
  colorAt: (x: number, y: number, z: number) => Color,
): void {
  const position = geometry.getAttribute('position');
  const colors: number[] = [];
  for (let i = 0; i < position.count; i += 3) {
    const cx = (position.getX(i) + position.getX(i + 1) + position.getX(i + 2)) / 3;
    const cy = (position.getY(i) + position.getY(i + 1) + position.getY(i + 2)) / 3;
    const cz = (position.getZ(i) + position.getZ(i + 1) + position.getZ(i + 2)) / 3;
    const color = colorAt(cx, cy, cz);
    for (let k = 0; k < 3; k++) {
      colors.push(color.r, color.g, color.b);
    }
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
}

/**
 * Pushes every vertex in or out with noise. Equal positions move the same way, so shared
 * corners stay joined and the shape keeps no holes.
 */
export function roughen(geometry: BufferGeometry, amount: number, scale = 1, offset = 0): void {
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const push = 1 + amount * noise3(x * scale + offset, y * scale + offset, z * scale + offset);
    position.setXYZ(i, x * push, y * push, z * push);
  }
  position.needsUpdate = true;
}

/** Merges prepared pieces into one geometry (one draw call) and frees the pieces. */
export function merge(pieces: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(pieces);
  pieces.forEach((part) => part.dispose());
  merged.computeVertexNormals();
  return merged;
}

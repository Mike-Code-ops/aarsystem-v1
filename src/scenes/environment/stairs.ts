import {
  AdditiveBlending,
  BoxGeometry,
  type BufferGeometry,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  ShaderMaterial,
  TorusGeometry,
} from 'three';
import { ENVIRONMENT_COLORS as C } from './colors';
import type { GroundPoint } from './layout';
import { lowPolyMaterial, merge, piece } from './lowPoly';
import { distanceToLine } from './path';
import { terrainHeight } from './terrain';

/** From the edge of the player's terrace to the portal, on the right side. */
const STAIRS_FROM: GroundPoint = { x: 13, z: 0 };
export const PORTAL_POSITION: GroundPoint = { x: 82, z: -3 };
const STEP_RUN = 0.55;
/** Highest a single step climbs; the stairs never go below the ground. */
export const STEP_RISE = 0.3;
const WIDTH = 3;
const PORTAL_WIDTH = 7;
export const PORTAL_HEIGHT = 12;
const at = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);

const LINE = [STAIRS_FROM, PORTAL_POSITION];

/** Trees and props keep away from the stairs and the portal. */
export function isNearStairs(point: GroundPoint): boolean {
  return distanceToLine(point, LINE) < WIDTH + 1.5;
}

/**
 * Top of every step along the ground: as close to the ground as possible, never under it,
 * and never more than STEP_RISE above or below the previous step.
 */
export function stairProfile(ground: readonly number[], maxRise = STEP_RISE): number[] {
  const tops = [...ground];
  for (let i = 1; i < tops.length; i++) {
    tops[i] = Math.max(tops[i], tops[i - 1] - maxRise);
  }
  for (let i = tops.length - 2; i >= 0; i--) {
    tops[i] = Math.max(tops[i], tops[i + 1] - maxRise);
  }
  return tops;
}

/**
 * Stone stairs that go up and down the terraces on the right and end at a portal: a stone
 * arch with a soft blue and gold glow that turns slowly. update(seconds) moves the glow.
 */
export function createStairsAndPortal() {
  const group = new Group();
  group.name = 'stairs';
  const glow = portalGlow();
  const portal = portalArch();
  group.add(new Mesh(merge([...steps(), ...portal]), lowPolyMaterial), glow.mesh);
  return { object: group, update: glow.update };
}

function steps(): BufferGeometry[] {
  const dx = PORTAL_POSITION.x - STAIRS_FROM.x;
  const dz = PORTAL_POSITION.z - STAIRS_FROM.z;
  const length = Math.hypot(dx, dz);
  const count = Math.floor((length - PORTAL_WIDTH) / STEP_RUN);
  const turn = new Matrix4().makeRotationY(Math.atan2(dx, dz));
  const points = Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count;
    return {
      x: STAIRS_FROM.x + dx * t * (1 - PORTAL_WIDTH / length),
      z: STAIRS_FROM.z + dz * t * (1 - PORTAL_WIDTH / length),
    };
  });
  // The lowest ground under each step, so no corner floats.
  const ground = points.map(({ x, z }) =>
    Math.min(
      terrainHeight(x, z),
      terrainHeight(x + 1, z),
      terrainHeight(x - 1, z),
      terrainHeight(x, z + 1),
      terrainHeight(x, z - 1),
    ),
  );
  const tops = stairProfile(ground.map((h) => h + 0.15));
  return points.map(({ x, z }, i) => {
    const bottom = ground[i] - 0.4;
    const height = tops[i] - bottom;
    const color = i % 2 === 0 ? C.stone : C.stoneDark;
    return piece(
      new BoxGeometry(WIDTH, height, STEP_RUN + 0.02),
      color,
      at(x, bottom + height / 2, z).multiply(turn),
    );
  });
}

/** Two pillars and a round arch, facing the player. */
function portalArch(): BufferGeometry[] {
  const { x, z } = PORTAL_POSITION;
  const base = terrainHeight(x, z);
  const face = new Matrix4().makeRotationY(Math.atan2(-x, -z));
  const place = (local: Matrix4) => at(x, base, z).multiply(face).multiply(local);
  const half = PORTAL_WIDTH / 2;
  const pillar = PORTAL_HEIGHT - half;
  return [
    piece(new BoxGeometry(PORTAL_WIDTH + 2.4, 0.6, 2.4), C.stoneDark, place(at(0, 0.3, 0))),
    piece(new CylinderGeometry(0.7, 0.9, pillar, 6), C.stone, place(at(-half, pillar / 2, 0))),
    piece(new CylinderGeometry(0.7, 0.9, pillar, 6), C.stone, place(at(half, pillar / 2, 0))),
    piece(new TorusGeometry(half, 0.7, 5, 12, Math.PI), C.stone, place(at(0, pillar, 0))),
  ];
}

/** A disc of light inside the arch: soft blue and gold bands that turn slowly. */
function portalGlow() {
  const time = { value: 0 };
  const material = new ShaderMaterial({
    uniforms: { uTime: time },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    vertexShader: `varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uTime; varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float swirl = sin(atan(p.y, p.x) * 3.0 + r * 7.0 - uTime * 0.6) * 0.5 + 0.5;
        vec3 color = mix(vec3(0.35, 0.6, 1.0), vec3(1.0, 0.82, 0.4), swirl);
        float alpha = (1.0 - smoothstep(0.55, 1.0, r)) * (0.45 + 0.25 * swirl);
        gl_FragColor = vec4(color * alpha, alpha);
      }`,
  });
  const { x, z } = PORTAL_POSITION;
  const half = PORTAL_WIDTH / 2;
  const geometry = new CircleGeometry(1, 24);
  geometry.scale(half - 0.3, (PORTAL_HEIGHT - 0.6) / 2, 1);
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, terrainHeight(x, z) + 0.6 + (PORTAL_HEIGHT - 0.6) / 2, z);
  mesh.rotation.y = Math.atan2(-x, -z);
  return { mesh, update: (seconds: number) => (time.value = seconds) };
}

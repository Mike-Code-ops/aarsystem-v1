import {
  type BufferGeometry,
  CircleGeometry,
  Color,
  DodecahedronGeometry,
  Group,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
} from 'three';
import { createSeededRandom } from '../../core/random';
import { ENVIRONMENT_COLORS as C } from './colors';
import {
  type GroundPoint,
  LAKE,
  LOOKOUT,
  TARGETS_BOTTOM_DEG,
  lakeReach,
  sightElevation,
} from './layout';
import { lowPolyMaterial, merge, piece, roughen } from './lowPoly';
import { WATER_LEVEL, terrainHeight } from './terrain';

const SLOPE_SEED = 5821;
const BOULDERS = 70;
const BUSHES = 60;
/** The rocky slope behind the railing, where boulders and bushes soften the drop. */
const SLOPE = { from: LOOKOUT.edge - 0.4, to: LOOKOUT.edge + 9, halfAngleDeg: 56 };
const at = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);

/** Trees and props keep off the water (and a little of its shore). */
export function isNearLake(point: GroundPoint): boolean {
  return lakeReach(point) < 1.1;
}

/**
 * The lake down in the valley: water that reflects the sky, lighter the flatter it is seen,
 * with a very soft glint that drifts slowly. Boulders and bushes soften the slope below the
 * lookout. update(seconds) moves the glint.
 */
export function createLake() {
  const group = new Group();
  group.name = 'lake';
  const water = createWater();
  group.add(water.mesh, new Mesh(merge(slopeParts()), lowPolyMaterial));
  return { object: group, update: water.update };
}

function createWater() {
  const uniforms = UniformsUtils.merge([
    UniformsLib.fog,
    {
      uTime: { value: 0 },
      uDeep: { value: new Color(C.lakeDeep) },
      uSky: { value: new Color(C.lakeSky) },
    },
  ]);
  const material = new ShaderMaterial({
    uniforms,
    fog: true,
    vertexShader: `varying vec3 vWorld;
      #include <fog_pars_vertex>
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vec4 mvPosition = viewMatrix * world;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uTime; uniform vec3 uDeep; uniform vec3 uSky; varying vec3 vWorld;
      #include <fog_pars_fragment>
      void main() {
        vec3 view = normalize(cameraPosition - vWorld);
        // Seen flat, water mirrors the sky; seen from above, it shows its deep color.
        float mirror = pow(1.0 - clamp(view.y, 0.0, 1.0), 3.0);
        vec3 color = mix(uDeep, uSky, 0.12 + 0.6 * mirror);
        float ripple = sin(vWorld.x * 0.31 + uTime * 0.22) * sin(vWorld.z * 0.47 - uTime * 0.17);
        color += vec3(smoothstep(0.82, 1.0, ripple) * 0.1);
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const geometry = new CircleGeometry(1, 48);
  geometry.rotateX(-Math.PI / 2);
  geometry.scale(LAKE.radiusX, 1, LAKE.radiusZ);
  const mesh = new Mesh(geometry, material);
  mesh.name = 'lake-water';
  mesh.position.set(LAKE.x, WATER_LEVEL, LAKE.z);
  return { mesh, update: (seconds: number) => (uniforms.uTime.value = seconds) };
}

/** Grey boulders and muted bushes scattered down the slope behind the railing. */
function slopeParts() {
  const random = createSeededRandom(SLOPE_SEED);
  const spot = () => {
    const angle = ((random() * 2 - 1) * SLOPE.halfAngleDeg * Math.PI) / 180;
    const distance = SLOPE.from + random() * (SLOPE.to - SLOPE.from);
    return { x: Math.sin(angle) * distance, z: -Math.cos(angle) * distance };
  };
  const boulders = Array.from({ length: BOULDERS }, (_, k) => {
    const { x, z } = spot();
    const size = 0.5 + random() * 1.1;
    const rock = new DodecahedronGeometry(size, 0);
    roughen(rock, 0.3, 1.5, k * 1.7);
    rock.scale(1.2, 0.7, 1);
    rock.rotateY(random() * Math.PI);
    return piece(rock, C.cliff[k % C.cliff.length], at(x, terrainHeight(x, z) + size * 0.2, z));
  });
  const bushes = Array.from({ length: BUSHES }, (_, k) => {
    const { x, z } = spot();
    const size = 0.4 + random() * 0.6;
    const bush = new IcosahedronGeometry(size, 0);
    roughen(bush, 0.25, 1.4, 30 + k);
    bush.scale(1.3, 0.8, 1.3);
    const color = k % 3 === 0 ? C.autumnMuted[k % C.autumnMuted.length] : C.lookoutLeaves;
    return piece(bush, color, at(x, terrainHeight(x, z) + size * 0.4, z));
  });
  // Nothing on the slope may show up behind the targets, seen from the eyes.
  return [...boulders, ...bushes].filter(isBelowTargets);
}

function isBelowTargets(part: BufferGeometry): boolean {
  const position = part.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const distance = Math.hypot(position.getX(i), position.getZ(i));
    if (sightElevation(distance, position.getY(i)) >= TARGETS_BOTTOM_DEG) {
      return false;
    }
  }
  return true;
}

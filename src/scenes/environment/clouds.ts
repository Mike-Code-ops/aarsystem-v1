import { Color, IcosahedronGeometry, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import type { RandomFn } from '../../core/types';
import { ENVIRONMENT_COLORS } from './colors';
import { glowingLowPolyMaterial, merge, paintFaces, roughen } from './lowPoly';

const CLUSTERS = 11;
const CLOUD_GLOW = 0x9aa6b4;
// Clouds stay out of this angle ahead, so the sky behind the panel stays calm.
const FRONT_GAP_DEG = 30;

/** Puffy low-poly clouds: clusters of flattened icosahedra, all in one mesh. */
export function createClouds(random: RandomFn): Mesh {
  const white = new Color(ENVIRONMENT_COLORS.cloud);
  const shade = new Color(0xdfe7ef);
  const pieces = [];
  for (let cluster = 0; cluster < CLUSTERS; cluster++) {
    const gap = (FRONT_GAP_DEG * Math.PI) / 180;
    const angle = Math.PI + gap + random() * (Math.PI * 2 - 2 * gap);
    const distance = 60 + random() * 60;
    const center = new Vector3(
      Math.sin(angle) * distance,
      26 + random() * 16,
      Math.cos(angle) * distance,
    );
    const puffs = 4 + Math.floor(random() * 3);
    for (let k = 0; k < puffs; k++) {
      const size = 3 + random() * 3;
      const puff = new IcosahedronGeometry(size, 1);
      roughen(puff, 0.15, 0.4, cluster * 7 + k);
      const matrix = new Matrix4().compose(
        center
          .clone()
          .add(new Vector3((k - puffs / 2) * size * 0.9, random() * 1.5, (random() - 0.5) * size)),
        new Quaternion(),
        new Vector3(1, 0.55, 0.8),
      );
      puff.applyMatrix4(matrix);
      paintFaces(puff, (_x, y) => (y < center.y - 0.5 ? shade : white));
      pieces.push(puff);
    }
  }
  const clouds = new Mesh(merge(pieces), glowingLowPolyMaterial(CLOUD_GLOW));
  clouds.name = 'clouds';
  return clouds;
}

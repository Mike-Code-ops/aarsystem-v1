import { Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createCastle } from './castle';

// The leftmost target stands at x = -2.7, 5 m ahead; its green glow reaches 0.84 m around it.
const TARGET_GLOW_EDGE_DEG = (Math.atan2(2.7 + 0.84, 5) * 180) / Math.PI;

describe('castle', () => {
  it('never stands behind a target or its glow, as the player sees it', () => {
    const castle = createCastle();
    castle.updateMatrixWorld(true);
    const point = new Vector3();
    let closest = 180;
    castle.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      const position = object.geometry.getAttribute('position');
      for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld);
        closest = Math.min(closest, (Math.atan2(Math.abs(point.x), -point.z) * 180) / Math.PI);
      }
    });
    expect(closest).toBeGreaterThan(TARGET_GLOW_EDGE_DEG);
  });
});

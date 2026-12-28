import { Color, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { GLOVE_COLORS, Glove, type GlovePose, drawHandPose } from './Glove';

const POSES: GlovePose[] = ['open', 'pinch', 'grip'];

describe('drawHandPose', () => {
  it('pinches only while the hand holds the string', () => {
    expect(drawHandPose('drawing')).toBe('pinch');
    expect(drawHandPose('idle')).toBe('open');
    expect(drawHandPose('blocked')).toBe('open');
  });
});

describe('Glove', () => {
  it('is brown and gold, never red nor green', () => {
    for (const hex of Object.values(GLOVE_COLORS)) {
      const { r, g, b } = new Color(hex);
      expect(g).toBeLessThan(r);
      expect(r - Math.max(g, b)).toBeLessThan(0.45);
    }
  });

  it('swaps between its poses and mirrors into a left hand', () => {
    const glove = new Glove('open');
    const shapes = POSES.map((pose) => {
      glove.setPose(pose);
      return glove.object.geometry;
    });
    expect(new Set(shapes).size).toBe(3);
    glove.setMirrored(true);
    expect(glove.object.scale.x).toBe(-1);
    glove.setMirrored(false);
    expect(glove.object.scale.x).toBe(1);
    glove.dispose();
  });

  it('pinches at its origin, where the string is held', () => {
    const glove = new Glove('pinch');
    const position = glove.object.geometry.getAttribute('position');
    const point = new Vector3();
    let closest = Infinity;
    for (let i = 0; i < position.count; i++) {
      closest = Math.min(closest, point.fromBufferAttribute(position, i).length());
    }
    expect(closest).toBeLessThan(0.02);
    glove.dispose();
  });

  it('holds the grip low, so the arrow rests on top of the hand', () => {
    const glove = new Glove('grip');
    glove.object.geometry.computeBoundingBox();
    expect(glove.object.geometry.boundingBox!.max.y).toBeLessThan(0.01);
    glove.dispose();
  });
});

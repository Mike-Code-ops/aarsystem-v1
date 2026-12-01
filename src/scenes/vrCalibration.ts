export interface Position3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * Where to put the player so the headset lands at the designed eye height, centred on the
 * play area. head is the headset position in the 'local-floor' space when entering VR, so
 * a standing child, a seated child or an adult all see the targets and panels the same way.
 */
export function playerOffsetFor(head: Position3, eyeHeight: number): Position3 {
  return { x: -head.x, y: eyeHeight - head.y, z: -head.z };
}

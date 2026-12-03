import {
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  Line,
  LineBasicMaterial,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  QuadraticBezierCurve3,
  TubeGeometry,
  Vector3,
} from 'three';
import { merge, piece } from '../environment/lowPoly';
import { ARROW_LENGTH, createArrowMesh } from '../objects/Arrow';
import { PALETTE } from '../ui/palette';
import { STRING_REST_Z } from './bowMechanics';

const LIMB_TIP = new Vector3(0, 0.34, STRING_REST_Z);
const GRIP_HALF = 0.07;
const WOOD_DARK = 0x6b4426;

/**
 * A low-poly bow in its own space: the grip at the origin, limbs above and below, the
 * arrow pointing to -Z and the string behind, towards the archer. The string bends to the
 * nock point and an arrow can sit on it.
 */
export class BowModel {
  readonly object = new Group();
  private readonly stringPositions = new Float32BufferAttribute(new Float32Array(9), 3);
  private readonly nockedArrow = createArrowMesh();
  private readonly materials: { dispose(): void }[] = [];
  private readonly geometries: BufferGeometry[] = [];

  constructor() {
    const wood = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const body = new Mesh(merge([...limbs(), ...gripAndTips()]), wood);
    const stringGeometry = new BufferGeometry();
    stringGeometry.setAttribute('position', this.stringPositions);
    const stringMaterial = new LineBasicMaterial({ color: 0xf6efdc, toneMapped: false });
    const bowString = new Line(stringGeometry, stringMaterial);
    bowString.frustumCulled = false;
    // The arrow mesh points to +Z with its tip at the origin; turn it to point to -Z.
    this.nockedArrow.rotation.y = Math.PI;
    this.nockedArrow.visible = false;
    this.object.add(body, bowString, this.nockedArrow);
    this.materials.push(wood, stringMaterial);
    this.geometries.push(body.geometry, stringGeometry);
    this.setNock(STRING_REST_Z, false);
  }

  /** Where the arrow's tip is when the string sits at nockZ, in the bow's space. */
  static tipZ(nockZ: number): number {
    return nockZ - ARROW_LENGTH;
  }

  /** Moves the middle of the string back to nockZ and shows or hides the nocked arrow. */
  setNock(nockZ: number, withArrow: boolean): void {
    const p = this.stringPositions;
    p.setXYZ(0, LIMB_TIP.x, LIMB_TIP.y, LIMB_TIP.z);
    p.setXYZ(1, 0, 0, nockZ);
    p.setXYZ(2, LIMB_TIP.x, -LIMB_TIP.y, LIMB_TIP.z);
    p.needsUpdate = true;
    this.nockedArrow.visible = withArrow;
    this.nockedArrow.position.set(0, 0, BowModel.tipZ(nockZ));
  }

  dispose(): void {
    this.object.removeFromParent();
    this.geometries.forEach((geometry) => geometry.dispose());
    this.materials.forEach((material) => material.dispose());
    this.nockedArrow.traverse((object) => {
      if (object instanceof Mesh) {
        object.geometry.dispose();
        (object.material as MeshLambertMaterial).dispose();
      }
    });
  }
}

/** Two curved limbs that bow forward and come back to the string at the tips. */
function limbs(): BufferGeometry[] {
  return [1, -1].map((side) => {
    const curve = new QuadraticBezierCurve3(
      new Vector3(0, side * GRIP_HALF, 0),
      new Vector3(0, side * 0.24, -0.06),
      new Vector3(LIMB_TIP.x, side * LIMB_TIP.y, LIMB_TIP.z),
    );
    return piece(new TubeGeometry(curve, 8, 0.013, 5), PALETTE.wood);
  });
}

function gripAndTips(): BufferGeometry[] {
  const at = (y: number) => new Matrix4().makeTranslation(LIMB_TIP.x, y, LIMB_TIP.z);
  return [
    piece(new CylinderGeometry(0.02, 0.02, GRIP_HALF * 2, 6), WOOD_DARK),
    piece(new IcosahedronGeometry(0.022, 0), PALETTE.gold, at(LIMB_TIP.y)),
    piece(new IcosahedronGeometry(0.022, 0), PALETTE.gold, at(-LIMB_TIP.y)),
  ];
}

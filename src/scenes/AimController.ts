import {
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  RingGeometry,
  type Object3D,
  type Vector3,
  type Scene,
} from 'three';
import type { SoundName } from '../audio/types';
import { PALETTE } from './ui/palette';
import type { SceneContext } from './types';

const DEFAULT_AIM_DISTANCE = 5;
// Reticle size per unit of distance, so it looks the same size wherever it lands.
const RETICLE_SCALE = 0.03;
const RETICLE_RENDER_ORDER = 1000;

/** Where a shot started and where it hit, in world space. */
export interface Shot {
  readonly origin: Vector3;
  readonly point: Vector3;
}

/** Something the player can aim at and shoot. */
export interface ShootTarget {
  readonly hitObject: Object3D;
  onHoverChange?(hovered: boolean): void;
  onHit(shot: Shot): void;
  /** Played when shot; buttons click, targets make their own sounds. */
  readonly hitSound?: SoundName;
}

/** Moves the reticle along the aim ray, tracks the target under it and handles shots. */
export class AimController {
  private readonly raycaster = new Raycaster();
  private readonly reticle = createReticle();
  private readonly unsubscribe: () => void;
  private targets: readonly ShootTarget[] = [];
  private hovered?: ShootTarget;
  private enabled = true;
  private reticleShown = true;

  constructor(
    scene: Scene,
    private readonly context: SceneContext,
  ) {
    scene.add(this.reticle);
    this.unsubscribe = context.input.onShoot(this.shoot);
  }

  setTargets(targets: readonly ShootTarget[]): void {
    this.targets = targets;
  }

  /** Hides the reticle while the bow is used instead of the pointing ray. */
  setReticleVisible(visible: boolean): void {
    this.reticleShown = visible;
  }

  /** While disabled the reticle still moves, but nothing is highlighted or shot. */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.setHovered(undefined);
    }
  }

  update(): void {
    const hit = this.pick();
    this.reticle.visible = this.reticleShown && hit !== null;
    if (hit === null) {
      this.setHovered(undefined);
      return;
    }
    const { ray } = this.raycaster;
    const distance = hit.distance ?? DEFAULT_AIM_DISTANCE;
    ray.at(distance - 0.02, this.reticle.position);
    this.reticle.quaternion.copy(this.context.camera.quaternion);
    this.reticle.scale.setScalar(distance * RETICLE_SCALE);
    this.setHovered(this.enabled ? hit.target : undefined);
  }

  dispose(): void {
    this.unsubscribe();
    this.setHovered(undefined);
  }

  private readonly shoot = (): void => {
    const hit = this.pick();
    if (this.enabled && hit?.target && hit.point) {
      if (hit.target.hitSound) {
        this.context.sound.play(hit.target.hitSound);
      }
      hit.target.onHit({ origin: this.raycaster.ray.origin.clone(), point: hit.point.clone() });
    }
  };

  /** Null when there is no aim; otherwise the target under the ray, if any. */
  private pick(): { target?: ShootTarget; distance?: number; point?: Vector3 } | null {
    if (!this.context.input.aim(this.raycaster, this.context.camera)) {
      return null;
    }
    const objects = this.targets.map((target) => target.hitObject);
    const [first] = this.raycaster.intersectObjects(objects, false);
    if (!first) {
      return {};
    }
    const target = this.targets.find((candidate) => candidate.hitObject === first.object);
    return { target, distance: first.distance, point: first.point };
  }

  private setHovered(target: ShootTarget | undefined): void {
    if (this.hovered === target) {
      return;
    }
    this.hovered?.onHoverChange?.(false);
    this.hovered = target;
    if (target) {
      target.onHoverChange?.(true);
      this.context.sound.play('hover');
    }
  }
}

function createReticle(): Group {
  const reticle = new Group();
  const parts: [RingGeometry | CircleGeometry, number][] = [
    [new RingGeometry(0.75, 1.15, 32), PALETTE.reticleOutline],
    [new RingGeometry(0.85, 1.05, 32), PALETTE.reticle],
    [new CircleGeometry(0.18, 16), PALETTE.reticle],
  ];
  parts.forEach(([geometry, color], index) => {
    const mesh = new Mesh(
      geometry,
      new MeshBasicMaterial({ color, depthTest: false, transparent: true, toneMapped: false }),
    );
    mesh.renderOrder = RETICLE_RENDER_ORDER + index;
    reticle.add(mesh);
  });
  return reticle;
}

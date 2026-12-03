import {
  BoxGeometry,
  Fog,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  type WebGLRenderer,
} from 'three';
import { describe, expect, it } from 'vitest';
import type { AimInput } from '../input/types';
import { SceneManager } from './SceneManager';
import type { AppScene } from './types';

const input: AimInput = {
  aim: () => false,
  onShoot: () => () => undefined,
  waitForRelease: () => undefined,
  dispose: () => undefined,
};

/** A mesh that remembers whether its geometry was freed. */
function trackedMesh(): { mesh: Mesh; isFreed: () => boolean } {
  const geometry = new BoxGeometry();
  let freed = false;
  geometry.addEventListener('dispose', () => (freed = true));
  return { mesh: new Mesh(geometry, new MeshBasicMaterial()), isFreed: () => freed };
}

function simpleScene(): AppScene & { own: ReturnType<typeof trackedMesh> } {
  const scene = new Scene();
  const own = trackedMesh();
  scene.add(own.mesh);
  return { scene, own, update: () => undefined, dispose: () => undefined };
}

function setup() {
  const rendered: Scene[] = [];
  const renderer = { render: (scene: Scene) => rendered.push(scene) };
  const camera = new PerspectiveCamera();
  const player = new Group();
  player.add(camera);
  const scenery = trackedMesh();
  const backdrop = { root: new Group().add(scenery.mesh), fog: new Fog(0xffffff, 10, 100) };
  const manager = new SceneManager({
    renderer: renderer as unknown as WebGLRenderer,
    camera,
    player,
    input,
    backdrop,
  });
  return { manager, player, backdrop, scenery, rendered };
}

describe('SceneManager with a shared backdrop', () => {
  it('puts the backdrop, its fog and the player into the scene it shows', () => {
    const { manager, player, backdrop, rendered } = setup();
    const first = simpleScene();
    manager.show(() => first);
    manager.frame(0);
    expect(backdrop.root.parent).toBe(first.scene);
    expect(player.parent).toBe(first.scene);
    expect(first.scene.fog).toBe(backdrop.fog);
    expect(rendered).toEqual([first.scene]);
  });

  it('moves the backdrop to the next scene and frees only the old scene', () => {
    const { manager, player, backdrop, scenery } = setup();
    const first = simpleScene();
    const second = simpleScene();
    manager.show(() => first);
    manager.frame(0);
    manager.show(() => second);
    manager.frame(16);

    expect(first.own.isFreed()).toBe(true);
    expect(scenery.isFreed()).toBe(false);
    expect(backdrop.root.parent).toBe(second.scene);
    expect(player.parent).toBe(second.scene);
    expect(first.scene.children).not.toContain(backdrop.root);
  });

  it('keeps the same backdrop object through many changes, so it is built only once', () => {
    const { manager, backdrop, scenery } = setup();
    for (let i = 0; i < 5; i++) {
      const next = simpleScene();
      manager.show(() => next);
      manager.frame(i * 16);
      expect(backdrop.root.parent).toBe(next.scene);
    }
    expect(scenery.isFreed()).toBe(false);
  });

  it('moves the living scenery every frame with the time in seconds', () => {
    const { manager, backdrop } = setup();
    const times: number[] = [];
    Object.assign(backdrop, { update: (seconds: number) => times.push(seconds) });
    manager.show(() => simpleScene());
    manager.frame(1000);
    manager.frame(2500);
    expect(times).toEqual([1, 2.5]);
  });

  it('tells the scenery the dragon route of the scene on screen (far by default)', () => {
    const { manager, backdrop } = setup();
    const routes: string[] = [];
    Object.assign(backdrop, { update: (_: number, route: string) => routes.push(route) });
    manager.show(() => simpleScene());
    manager.frame(0);
    manager.show(() => Object.assign(simpleScene(), { dragonRoute: 'front' as const }));
    manager.frame(16);
    expect(routes).toEqual(['far', 'front']);
  });

  it('fades out, swaps while covered and fades back in when it has a fader', () => {
    const levels: number[] = [];
    const renderer = { render: () => undefined } as unknown as WebGLRenderer;
    const camera = new PerspectiveCamera();
    const manager = new SceneManager({
      renderer,
      camera,
      player: new Group().add(camera),
      input,
      fader: { setLevel: (level) => levels.push(level) },
    });
    const first = simpleScene();
    const second = simpleScene();
    manager.show(() => first);
    manager.frame(0);
    manager.frame(1000);
    manager.show(() => second);
    manager.frame(1016);
    expect(first.own.isFreed()).toBe(false);
    for (let t = 1032; t < 1600; t += 16) {
      manager.frame(t);
    }
    expect(first.own.isFreed()).toBe(true);
    expect(Math.max(...levels)).toBe(1);
    expect(levels.at(-1)).toBe(0);
  });
});

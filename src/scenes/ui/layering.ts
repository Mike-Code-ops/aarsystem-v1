import type { Object3D } from 'three';

/** Base draw order for menus that open over the rest of the scene. */
export const MENU_LAYER = 10;

/**
 * Draws a menu over the scene behind it: its background first, then everything on it.
 * Transparent panels are otherwise sorted by distance, and a label's clear corners could
 * hide the background and show what is behind.
 */
export function drawAsMenu(background: Object3D, content: Object3D): void {
  background.renderOrder = MENU_LAYER;
  content.traverse((object) => {
    if (object !== background) {
      object.renderOrder = MENU_LAYER + 1;
    }
  });
}

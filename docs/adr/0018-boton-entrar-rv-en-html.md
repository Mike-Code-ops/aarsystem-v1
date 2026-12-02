# ADR-0018: Botón "Entrar a realidad virtual" en HTML

- **Estado:** Aceptado
- **Fecha:** 2026-12-01

## Contexto

Toda la interfaz del juego se dibuja dentro de la escena 3D, porque en modo VR el navegador
no muestra el HTML que esté encima del canvas. El [ADR-0017](0017-controles-tactiles-en-html.md)
ya hizo una excepción para los controles táctiles del celular.

Para entrar a la realidad virtual, el navegador exige que la sesión inmersiva se pida
desde un gesto del usuario (un clic o un toque) en la página. Ese botón se usa antes de
ponerse los lentes, en el navegador normal del Quest.

## Decisión

El botón "Entrar a realidad virtual" es HTML, abajo y al centro de la pantalla
(`src/scenes/VrSession.ts` y `enterVrButton.css`):

- Solo existe si el dispositivo soporta `immersive-vr` (modalidad `xr`).
- Se oculta mientras la sesión de RV está activa y reaparece al salir.
- Es un botón propio, no el `VRButton` de three.js, porque aquel tiene los textos en
  inglés ("ENTER VR") y estilos que no siguen la paleta del juego.
- Sigue la paleta del juego, sin rojo.

Dentro de los lentes no hay ningún HTML: toda la interfaz sigue en la escena 3D.

## Alternativas consideradas

- `VRButton` de three.js. Se descarta por los textos en inglés y su estilo.
- Un botón dentro de la escena 3D que se dispare con el mouse. Se descarta: añade un paso
  más y el navegador pide el gesto sobre la página de todos modos.

## Consecuencias

- Es la segunda excepción a la regla de "solo el canvas es HTML", y como la primera, nunca
  se ve dentro de los lentes.
- En un celular que reporte soporte de `immersive-vr` (ver
  [ADR-0019](0019-cardboard.md)) el botón también aparecería. Un dispositivo con RV usa el
  puntero fuera de ella, así que ahí no se muestran el joystick ni el botón "Disparar".

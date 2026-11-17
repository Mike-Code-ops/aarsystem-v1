# ADR-0015: La entrada se abstrae como un rayo de apuntado

- **Estado:** Aceptado
- **Fecha:** 2026-11-16

## Contexto

El juego se controla con tres dispositivos distintos: mouse en escritorio (D3), joystick
táctil en celular (D5) y controles del Meta Quest (D6). Las escenas no deben cambiar cuando
se agrega un dispositivo, así que necesitan una interfaz de entrada común.

Una opción natural es que la entrada entregue una posición en pantalla (coordenadas del
puntero). Eso sirve para el mouse y el joystick, pero no para los controles del Quest: en VR
no hay "pantalla", y cada control apunta con un rayo propio en el espacio 3D, desde la mano
y no desde la cámara.

## Decisión

La interfaz común (`AimInput`, en `src/input/types.ts`) entrega un **rayo**: el método
`aim(raycaster, camera)` lo orienta hacia donde apunta el jugador. Además tiene `onShoot`
para los disparos y `waitForRelease` para ignorar el botón que siga presionado al cambiar de
escena.

- Mouse: rayo desde la cámara a través de la posición del cursor.
- Joystick (D5): rayo desde la cámara a través de una mira que mueve el joystick.
- Control del Quest (D6): rayo desde la posición y orientación del control.

Las escenas solo usan el rayo (raycasting contra botones y dianas, y la mira donde pega).

## Alternativas consideradas

- Entregar coordenadas de pantalla. Se descarta porque no representa el apuntado con los
  controles en VR, y la D6 obligaría a cambiar las escenas.
- Que cada escena maneje cada dispositivo por separado. Se descarta porque repite lógica en
  todas las escenas y las ata a los dispositivos.

## Consecuencias

- Agregar un dispositivo es escribir una clase nueva en `src/input/`; las escenas no cambian.
- La mira se dibuja dentro de la escena 3D, en el punto donde pega el rayo, lo que también
  funciona en VR.
- Si en VR se usan dos controles a la vez, la interfaz tendrá que elegir uno o ampliarse.
  Se decide en la D6.

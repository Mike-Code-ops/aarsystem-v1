# ADR-0017: Controles táctiles en HTML como excepción a la interfaz en 3D

- **Estado:** Aceptado
- **Fecha:** 2026-11-23

## Contexto

Toda la interfaz del juego se dibuja dentro de la escena 3D, porque en modo VR el
navegador no muestra el HTML que esté encima del canvas (ver
[arquitectura](../arquitectura.md), "Interfaz dentro de la escena 3D").

En celular, sin lentes, se juega con un joystick virtual de nipplejs que mueve la mira y con
un botón en pantalla que dispara. nipplejs construye el joystick con elementos HTML, y el
botón de disparo tiene que responder bien al dedo, con un tamaño fijo en pixeles, aunque la
escena cambie de campo de visión.

## Decisión

El joystick y el botón "Disparar" son HTML, encima del canvas. Es la única excepción a la
regla de "solo el canvas es HTML":

- Solo existen cuando la entrada es táctil (`input/TouchInput.ts`), es decir, en celular.
  En escritorio y en el Quest no se crean.
- Viven en la capa de entrada, no en las escenas. Las escenas siguen sin saber qué entrada
  se usa.
- Todo lo demás (paneles, botones del juego, contador, mira, aviso "Gira tu celular") sigue
  dentro de la escena 3D.
- Siguen la paleta del juego, sin rojo.

## Alternativas consideradas

- Dibujar el joystick y el botón dentro de la escena 3D. Se descarta: habría que
  reimplementar lo que ya hace nipplejs (seguimiento del dedo, varios toques), y su tamaño
  en pantalla dependería del campo de visión.
- Disparar tocando la diana directamente. Se descarta porque el estudio pide apuntar con el
  joystick y disparar con un botón, igual que con los controles del Quest.

## Consecuencias

- El celular nunca se usa con lentes, así que estos controles nunca tendrían que verse en VR.
- Si en el futuro se juega en el celular con un visor tipo Cardboard (por investigar en
  D6), estos controles no servirán dentro del visor y habrá que decidir otra entrada.
- Los controles respetan las zonas seguras de la pantalla (`env(safe-area-inset-*)`) y se
  ocultan en vertical, mientras la escena muestra "Gira tu celular".

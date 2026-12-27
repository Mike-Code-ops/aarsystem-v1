# ADR-0019: Cardboard (visor de cartón con celular)

- **Estado:** Reemplazado por [ADR-0028](0028-visor-cardboard.md) (2026-12-27); antes, rechazado (2026-12-02)
- **Fecha:** 2026-12-01

## Contexto

El plan original incluía investigar si el juego podría usarse con un visor de cartón tipo
Google Cardboard: el celular dentro del visor, con la pantalla dividida en dos. Sería una
opción barata de realidad virtual para la escuela. No se implementa en esta fase; este ADR
resume la investigación y deja una recomendación.

## Qué se encontró (diciembre de 2026)

- **iPhone (Safari):** no soporta sesiones `immersive-vr` de WebXR. En los dispositivos de
  Apple, solo Safari en visionOS (Vision Pro) tiene realidad virtual inmersiva. Un iPhone no
  puede usarse como Cardboard con este juego web.
- **Android (Chrome):** el soporte es incierto. Chrome lanzó WebXR con soporte para Cardboard
  en Android, pero Google descontinuó Cardboard en 2019, y las guías recientes no coinciden:
  algunas dicen que Chrome en Android solo ofrece realidad aumentada (`immersive-ar`) y
  otras que todavía permite `immersive-vr` con Cardboard. Hay que probarlo en el celular
  concreto antes de contar con ello.
- **Cómo se dispararía sin controles:** en WebXR, Cardboard aparece como una fuente de
  entrada de tipo "mirada" (`targetRayMode: 'gaze'`): el rayo sale del centro de la vista y
  el botón del visor (o un toque en la pantalla) produce el evento `select`. Se apuntaría
  girando la cabeza y se dispararía con el botón del visor.
- **Lo que ya funcionaría:** `XRInput` usa los controles que entrega three.js, que también
  cubren una fuente de tipo mirada. Con poco trabajo, apuntar con la cabeza y disparar con el
  botón del visor podría funcionar.

## Decisión (2 dic 2026)

Rechazado por decisión de Cardona: el estudio se hace con lentes de realidad virtual
(Meta Quest). Cardboard no se implementa ni se prueba.

## Recomendación (de la investigación)

No usar Cardboard en el estudio:

- No funciona en iPhone, y en Android no está garantizado.
- Los visores de cartón varían mucho (lentes, ajuste, botón), lo que agrega variables al
  estudio.
- Pasar tiempo con un celular pegado a la cara es menos cómodo e higiénico para niños de
  tercer grado que el Quest.
- El estudio ya tiene dos modalidades sólidas: el Quest (RV) y el celular en la mano
  (joystick).

Si más adelante se quiere probar, el camino sería:

1. Probar `navigator.xr.isSessionSupported('immersive-vr')` en el celular Android de la
   escuela, servido por HTTPS.
2. Si responde que sí, aceptar en `XRInput` la fuente de tipo mirada (rayo desde la cámara)
   y dejar el botón "Entrar a realidad virtual" también en celular.
3. Revisar la lectura de los textos y el rendimiento en ese celular.

## Alternativas consideradas

- Implementar Cardboard ahora. Se descarta por la falta de soporte en iPhone y el soporte
  incierto en Android.
- Un modo estereoscópico propio sin WebXR (dividir la pantalla con three.js y usar el
  giroscopio). Se descarta: requiere permisos de sensores, no tiene un botón confiable y
  duplica lo que WebXR ya resuelve.

## Consecuencias

- Cardboard no se soporta y no está en los planes del estudio.
- Hoy, un celular táctil se juega con el joystick ([ADR-0017](0017-controles-tactiles-en-html.md)).
  Si un Android reportara soporte de `immersive-vr`, el juego lo trataría como el Quest:
  mostraría el botón de entrar a RV ([ADR-0018](0018-boton-entrar-rv-en-html.md)) y, fuera de
  la RV, solo el aviso de ponerse los lentes. Ese caso no se ha probado.

## Fuentes consultadas

- WebXR Device API (W3C) y explicación de entradas de WebXR (immersive-web).
- MDN: `XRInputSource.targetRayMode` y entradas de WebXR.
- Anuncios de Chromium sobre WebXR en Android (blink-dev).
- Foros de Babylon.js sobre entrada en Cardboard.
- Guías de compatibilidad de navegadores con WebXR de 2026 (con información contradictoria
  sobre Android).

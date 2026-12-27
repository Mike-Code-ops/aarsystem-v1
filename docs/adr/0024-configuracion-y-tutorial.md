# ADR-0024: Configuración guardada en el dispositivo y tutorial antes de jugar

- **Estado:** Aceptado
- **Fecha:** 2026-12-03

## Contexto

El juego necesitaba dos cosas que tiene cualquier videojuego: un menú de opciones (sobre todo
para el volumen) y una forma de enseñar a jugar. Las opciones las puede usar cualquiera, no
solo el investigador, así que no deben poder cambiar nada de las condiciones del estudio. El
tutorial no debe contaminar los datos: la práctica no se registra ni cuenta tiempo.

## Decisión

**Configuración**

- Un menú dentro de la escena 3D, con un botón de engrane en la bienvenida y la opción
  "Configuración" del menú de pausa. Funciona igual con mouse, joystick y control de RV.
- Opciones: volumen general, de música y de efectos (subir, bajar y silenciar), mano
  principal en RV (de qué control sale el rayo al empezar), velocidad de la mira en el
  celular (lenta, normal, rápida), mostrar FPS, "Mostrar tiempo de la sesión" y
  "Restablecer valores".
- "Mostrar tiempo de la sesión" (actualización del 27 dic 2026), apagada por defecto:
  encendida, la pantalla de resultados muestra el tiempo de juego de la sesión ("Tiempo:
  m:ss"), para que el encargado o el jugador vean al final cuánto tardó. Cambiarla, también a
  mitad de una sesión, solo muestra u oculta ese tiempo: no pide confirmación, no termina la
  sesión ni toca el reloj, el límite de 10 minutos o los datos
  ([ADR-0026](0026-limite-de-tiempo-invisible.md)). "Restablecer valores" la vuelve a No.
- No se puede configurar nada del estudio: número de preguntas, listas, tiempo de la
  retroalimentación ni distractores.
- Se guarda en el dispositivo con `localStorage`, dentro de `try/catch`: si el almacenamiento
  falla o no existe, el juego sigue con los valores en memoria. Vive en una capa propia,
  `src/settings/`, con una validación pura y probada: tipos incorrectos, valores fuera de
  rango, campos que faltan o datos corruptos vuelven al valor por defecto. `core/` no la usa.

**Tutorial**

- "¿Quieres ver cómo se juega?", con "Ver tutorial" y "Omitir", aparece justo después de la
  bienvenida ("Iniciar"; en el Quest, al entrar a la RV) y antes de elegir la dificultad.
  Al terminar o al omitirlo se pasa a la dificultad; "Jugar de nuevo" no lo vuelve a
  ofrecer. Cuando exista la selección del niño (pantalla del investigador), se ofrecerá
  solo la primera vez de cada niño, en este mismo punto del flujo.
- Actualización del 3 dic 2026: al principio el tutorial se ofrecía después de elegir
  dificultad y sesión. Se movió a después de la bienvenida por petición del director de
  tesis, para que el niño aprenda a jugar antes de cualquier otra elección. El tutorial no
  depende de la dificultad elegida.
- Pasos cortos para niños de 8 a 9 años: mover la mira (con el texto de la entrada en uso:
  mouse, joystick o control, y en RV la mención de las manos), disparar a una diana de
  práctica, dos multiplicaciones fáciles con la retroalimentación de siempre y
  "¡Listo! Ahora elige la dificultad". "Omitir" se ve en todo momento.
- La práctica nunca toca la sesión de juego: no se registra ni mide tiempo. Los pasos son una
  máquina de estados pura con pruebas (`scenes/tutorial/tutorialSteps.ts`).

## Alternativas consideradas

- Guardar la configuración en Supabase con cada niño. Se descarta: no es un dato del estudio,
  depende del dispositivo (la mano en RV, la velocidad en el celular) y no debe necesitar
  conexión.
- Un tutorial en video o en imágenes. Se descarta: practicar con la misma mira y las mismas
  dianas enseña mejor y funciona igual en RV.
- Mezclar la práctica en la sesión y marcarla. Se descarta: es más seguro que la práctica
  nunca llegue a la sesión.

## Consecuencias

- Cada dispositivo recuerda sus opciones; borrar los datos del navegador las regresa a los
  valores por defecto.
- El tutorial agrega unos segundos al empezar, que se pueden omitir.
- El volumen de cada canal se mezcla en el motor de audio, así que "8 de 10" suena como los
  volúmenes de antes ([ADR-0022](0022-audio-generado-con-codigo.md)).

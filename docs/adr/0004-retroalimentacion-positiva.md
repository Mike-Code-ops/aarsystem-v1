# ADR-0004: Retroalimentación positiva, sin rojo ni la palabra "incorrecto"

- **Estado:** Aceptado
- **Fecha:** 2026-09

## Contexto

Por completar.

## Decisión

La retroalimentación del juego es siempre positiva: no se usa el color rojo ni la palabra
"incorrecto".

## Alternativas consideradas

Por completar.

## Consecuencias

- Toda la interfaz del juego, incluida la de los lentes, debe respetar esta regla.
- Por completar.

## Implementación (D4, 17 nov 2026)

Así quedó la retroalimentación después de cada disparo:

- **Si acierta:** la diana correcta brilla en verde y el panel de la pregunta dice
  "¡Muy bien!".
- **Si se equivoca:** la diana **correcta** brilla en verde y el panel dice
  "¡Casi! 7 × 8 = 56", con los números reales de la pregunta. La diana que eligió el niño no
  se marca de ninguna forma.
- Nunca se usan rojo, tachas ni la palabra "incorrecto". La paleta de la interfaz
  (`src/scenes/ui/palette.ts`) no tiene rojo.
- La retroalimentación dura 1.5 segundos y luego aparece la siguiente pregunta. Durante ese
  tiempo la mira se mueve, pero no se puede disparar.
- En la pantalla de resultados el mensaje es siempre "¡Buen trabajo!", con el número de
  aciertos.

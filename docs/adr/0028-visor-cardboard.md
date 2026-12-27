# ADR-0028: Visor de bajo costo (Cardboard)

- **Estado:** Aceptado
- **Fecha:** 2026-12-27
- **Reemplaza a:** [ADR-0019](0019-cardboard.md)

## Contexto

El ADR-0019 rechazó Cardboard (un celular dentro de un visor de cartón) porque el estudio se
hace con Meta Quest y el soporte en celulares es incierto. El plan cambió: se quiere una
opción de bajo costo para que el juego pueda usarse en realidad virtual sin un Quest, por
ejemplo en escuelas que solo tienen celulares.

## Decisión

- El sistema tendrá una modalidad para **celular en un visor tipo Cardboard**: se apunta
  girando la cabeza (el rayo sale del centro de la vista) y se dispara con el botón del
  visor.
- Debe probarse en Android y en iPhone. Safari de iPhone no tiene WebXR, así que ahí puede
  requerir una vista estereoscópica propia (pantalla dividida y giroscopio). Lo encontrado
  en la investigación del ADR-0019 sirve de punto de partida.
- Los detalles técnicos se deciden en su fase (D8B).
- El estudio con niños sigue usando solo Meta Quest; la modalidad Cardboard no forma parte
  del experimento.

## Alternativas consideradas

- Seguir sin Cardboard (ADR-0019). Se descarta: deja fuera a quien no tiene un Quest.
- Solo Android con WebXR. Se descarta como decisión final: hay que probar también en iPhone,
  aunque ahí cueste más.

## Consecuencias

- Fase nueva D8B para esta modalidad, después del guardado sin conexión.
- La entrada debe aceptar el apuntado con la cabeza
  ([ADR-0015](0015-entrada-como-rayo.md): la entrada ya es un rayo).
- Los resultados del estudio no se mezclan con sesiones jugadas en Cardboard; cómo
  distinguirlas (por ejemplo, con el campo `device`) se decide en su fase.

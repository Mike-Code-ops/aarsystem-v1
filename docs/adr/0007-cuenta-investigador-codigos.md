# ADR-0007: Una cuenta de investigador; los niños se identifican con código

- **Estado:** Aceptado
- **Fecha:** 2026-11-10

## Contexto

El sistema registra resultados de menores de edad. Debe guardar solo lo que el estudio
necesita (minimización) y no debe permitir el acceso anónimo a los datos.

## Decisión

- Solo existe una cuenta de investigador, que inicia sesión en el dispositivo y es la única
  que lee y escribe datos.
- Los niños no tienen cuenta. Cada uno se identifica con un código (`NE01` grupo
  experimental, `NC01` grupo de control).
- La lista que une código y nombre se guarda en papel con la docente, fuera del sistema y
  del repositorio.

## Alternativas consideradas

Por completar.

## Consecuencias

- No se guardan nombres, edades, fechas de nacimiento, escuela, fotos ni texto libre.
- La política RLS de cada tabla permite el acceso solo si `auth.uid()` existe en
  `researchers`.
- Ver [protección de datos](../proteccion-datos.md).

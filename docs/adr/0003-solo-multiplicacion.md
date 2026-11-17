# ADR-0003: Una sola operación: multiplicación de tercer grado

- **Estado:** Aceptado
- **Fecha:** 2026-10-22
- **Nota:** el pendiente de la tabla del 10 se resolvió en [ADR-0016](0016-grupos-de-factores.md).

## Contexto

El estudio experimental se enfoca en la práctica de multiplicaciones de factores de una
cifra con alumnos de tercer grado de primaria.

## Decisión

El juego trabaja una sola operación: la multiplicación. Cada sesión usa un conjunto de
factores (`2-5-10`, `3-4` o `6-7-8-9`) y una lista fija de multiplicaciones, la misma que
recibe el grupo de control en esa sesión.

## Alternativas consideradas

Por completar.

## Consecuencias

- No se construye un selector de operaciones.
- El modelo de datos guarda el conjunto de factores y la lista de ejercicios de cada sesión
  (ver [modelo de datos](../modelo-datos.md)).
- Pendiente: la tabla del 10 tiene factores de dos cifras, lo que no coincide con
  "factores de una cifra". Hay que ajustar la descripción o el conjunto `2-5-10`.

# ADR-0001: Cliente web estático con Supabase, organizado por capas

- **Estado:** Aceptado
- **Fecha:** 2026-11-11

## Contexto

El juego debe correr en Meta Quest, celular y laptop sin instalar nada. Los resultados del
estudio deben guardarse sin mantener un servidor propio, y la lógica del juego (generador de
ejercicios y sesión) debe poder probarse y defenderse en la tesis sin depender del navegador
ni de la base de datos.

## Decisión

El sistema es una aplicación web estática servida desde Vercel, con Supabase como backend
como servicio (BaaS). Dentro del cliente, el código se separa en capas con dependencias en un
solo sentido, siguiendo los principios de Clean Architecture (Martin, 2017):

- `src/scenes/` (presentación) y `src/input/` (entrada) usan `src/core/`.
- `src/core/` (dominio) no conoce a ninguna otra capa ni a Three.js ni a Supabase.
- `src/data/` recibe los registros que produce `core` y los guarda o sincroniza.

## Alternativas consideradas

Por completar.

## Consecuencias

- Una sola base de código para las tres modalidades.
- La capa `core` se prueba con pruebas unitarias, sin navegador ni base de datos.
- No hay servidor que mantener; la protección de los datos depende de las reglas de acceso
  por fila de Supabase.
- Ver [ADR-0006](0006-backend-supabase.md) y [ADR-0008](0008-hosting-vercel.md).

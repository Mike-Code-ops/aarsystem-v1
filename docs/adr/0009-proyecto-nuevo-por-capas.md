# ADR-0009: Proyecto nuevo desde cero, por capas desde el inicio

- **Estado:** Aceptado
- **Fecha:** 2026-11-16

## Contexto

Existe un repositorio anterior del prototipo (`aarsystem`). La arquitectura por capas
([ADR-0001](0001-cliente-web-por-capas.md)) pide que la lógica del dominio esté separada de
las escenas y de los datos desde el principio.

## Decisión

El desarrollo empieza desde cero en el repositorio `aarsystem-v1`, organizado por capas
desde el inicio. El repositorio anterior solo sirve de referencia; su código no se copia
tal cual.

## Alternativas consideradas

- Continuar el desarrollo sobre el repositorio anterior. Razones detalladas del descarte:
  por completar.

## Consecuencias

- La estructura `scenes/`, `input/`, `core/` y `data/` existe desde el primer commit.
- Lo que se reutilice del repositorio anterior se reescribe dentro de la capa que le
  corresponde.

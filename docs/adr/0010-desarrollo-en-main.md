# ADR-0010: Desarrollo directo en `main`, sin ramas

- **Estado:** Aceptado
- **Fecha:** 2026-11-16

## Contexto

El proyecto tiene un solo desarrollador.

## Decisión

Todo el trabajo se hace directamente en la rama `main`, sin ramas de trabajo ni pull
requests. Los commits se validan localmente antes del push.

## Alternativas consideradas

- Proteger `main` con pull requests obligatorios. Se descarta porque bloquearía el push
  directo.

## Consecuencias

- Antes de cada commit se corren localmente typecheck, lint, formato, pruebas y build.
- Si el CI falla, se corrige con un commit nuevo.
- Riesgo: un push roto llega directo a producción. Por eso nada se sube sin pasar las
  revisiones locales.

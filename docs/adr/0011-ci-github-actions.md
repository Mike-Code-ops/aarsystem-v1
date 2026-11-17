# ADR-0011: CI con GitHub Actions

- **Estado:** Aceptado
- **Fecha:** 2026-11-09
- **Nota:** la versión de Node pasó de 22 a 24 en [ADR-0013](0013-node-24.md).

## Contexto

Como se trabaja directo en `main` ([ADR-0010](0010-desarrollo-en-main.md)), hace falta una
verificación automática en cada push que confirme que el código compila y pasa las pruebas.

## Decisión

Se usa GitHub Actions con un flujo `.github/workflows/ci.yml` que, en cada push a `main`,
corre typecheck, lint, revisión de formato, pruebas y build con Node 22.

## Alternativas consideradas

Por completar.

## Consecuencias

- El resultado del CI queda visible en el repositorio en cada push.
- El CI no bloquea el despliegue en Vercel; si falla, se corrige con un commit nuevo.
- Detalle del flujo en [despliegue](../despliegue.md).

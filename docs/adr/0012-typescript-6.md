# ADR-0012: TypeScript 6.0 en lugar de TypeScript 7

- **Estado:** Aceptado
- **Fecha:** 2026-11-16

## Contexto

El proyecto se creó con TypeScript 7.0.2, la versión estable más reciente. Para revisar el
código se usa ESLint con typescript-eslint, que necesita una versión de TypeScript que
soporte oficialmente.

La versión estable más reciente de typescript-eslint (8.73.0) declara como dependencia par
`typescript >=4.8.4 <6.1.0`. Su soporte para TypeScript 7 todavía está en pruebas y solo
acepta las versiones preliminares de 7.1, no la 7.0 estable.

## Decisión

Se usa TypeScript 6.0 (`~6.0.3`), la versión más reciente dentro del rango que soporta
typescript-eslint. Se fija con `~` para que una actualización no salga de ese rango.

## Alternativas consideradas

- Mantener TypeScript 7 e instalar con `--force` o `--legacy-peer-deps`. Se descarta porque
  oculta el conflicto y deja el lint funcionando sobre una combinación sin soporte.
- Mantener TypeScript 7 sin typescript-eslint. Se descarta porque se perderían las reglas de
  TypeScript en el lint.
- Usar las versiones preliminares de TypeScript 7.1 y typescript-eslint. Se descarta porque
  no son estables.

## Consecuencias

- typecheck, lint y build usan la misma versión de TypeScript, con soporte oficial.
- No se aprovecha la compilación más rápida de TypeScript 7; con un proyecto de este tamaño
  la diferencia no importa.
- Cuando una versión estable de typescript-eslint soporte TypeScript 7, se puede subir la
  versión y registrar el cambio en un ADR nuevo que reemplace a este.

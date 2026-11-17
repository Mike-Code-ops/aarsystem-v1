# Integración y despliegue

## 1. Flujo

Un solo desarrollador, una sola rama (`main`). No hay ramas de trabajo ni pull requests.

```
commit local en main
   │  (antes del commit: typecheck · lint · format:check · test · build)
   ▼
validación del desarrollador
   │
   ▼  push a main
GitHub Actions (CI) ──► typecheck · lint · format:check · test · build
   │
Vercel ──► compila y publica producción con HTTPS
           (la URL que se abre en el Quest y en el celular)
```

- Las revisiones se hacen antes del push: los commits se validan localmente.
- `main` no se protege con pull requests obligatorios, porque bloquearía el push directo.
  Si el CI falla, se corrige con un commit nuevo.
- Riesgo: un push roto llega directo a producción. Por eso nada se sube sin pasar las
  revisiones locales.

## 2. GitHub Actions

Archivo `.github/workflows/ci.yml` (se crea en D2):

```yaml
name: CI

on:
  push:
    branches: [main]

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run typecheck
      - run: npm run lint
      - run: npm run format:check
      - run: npm run test
      - run: npm run build
```

Scripts de `package.json` que usa el CI:

```json
"typecheck": "tsc --noEmit",
"lint": "eslint .",
"format": "prettier --write .",
"format:check": "prettier --check .",
"test": "vitest run --passWithNoTests"
```

## 3. Vercel

- Proyecto conectado al repositorio `Mike-Code-ops/aarsystem-v1`, en la cuenta personal.
- Producción: cada push a `main`.
- Comando de build `npm run build`, carpeta de salida `dist`.
- Variables de entorno en el panel de Vercel, nunca en el repositorio:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
- Plan Hobby: uso personal y no comercial. No cobrar ni poner anuncios.

Pasos para conectar el proyecto en el panel: por definir en D2.

## 4. Supabase

- El esquema vive en `supabase/migrations/` como scripts SQL en orden.
- Se aplican con la CLI de Supabase (que les pone prefijo de fecha) o con el editor SQL, en orden.
- Antes de cada día de prueba, entrar al panel para que el proyecto no esté pausado
  (el plan gratuito pausa tras 7 días sin actividad).

Configuración del proyecto local y primeras migraciones: por definir en D7.

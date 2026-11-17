# Integración y despliegue

## 1. Flujo

Un solo desarrollador, una sola rama (`main`). No hay ramas de trabajo ni pull requests.

Todo el desarrollo y las pruebas se hacen en local (ver [pruebas](pruebas.md)). El CI de
GitHub corre en cada push desde ahora; la publicación en Vercel se conecta hasta la D11
([ADR-0014](adr/0014-desarrollo-local-vercel-al-final.md)).

```
commit local en main
   │  (antes del commit: typecheck · lint · format:check · test · build)
   ▼
validación del desarrollador
   │
   ▼  push a main
GitHub Actions (CI) ──► typecheck · lint · format:check · test · build
   │
Vercel (desde D11) ──► compila y publica producción con HTTPS
                       (la URL final para el Quest y el celular)
```

- Las revisiones se hacen antes del push: los commits se validan localmente.
- `main` no se protege con pull requests obligatorios, porque bloquearía el push directo.
  Si el CI falla, se corrige con un commit nuevo.
- Riesgo (desde D11): un push roto llega directo a producción. Por eso nada se sube sin pasar las
  revisiones locales.

## 2. GitHub Actions

El flujo está en [`.github/workflows/ci.yml`](../.github/workflows/ci.yml):

- Se ejecuta en cada push a `main` y también a mano, desde la pestaña Actions
  ("Run workflow").
- Solo tiene permiso de lectura sobre el repositorio (`contents: read`).
- Si llega un push nuevo mientras otra ejecución sigue en curso, la vieja se cancela.
- Usa la versión de Node de `.nvmrc` (24) y guarda en caché las dependencias de npm.
- Pasos, en este orden: `npm ci`, `npm run typecheck`, `npm run lint`,
  `npm run format:check`, `npm run test` y `npm run build`.

Para repetir el CI en local antes de un push:

```bash
npm ci
npm run typecheck
npm run lint
npm run format:check
npm run test
npm run build
```

### Cómo revisar el resultado

1. En GitHub, abre el repositorio y entra a la pestaña **Actions**.
2. Cada push aparece como una ejecución de **CI** con el mensaje del commit. Un círculo
   verde indica que todo pasó; una cruz indica que algún paso falló.
3. Abre la ejecución y luego el trabajo `check` para ver la salida de cada paso.
4. El badge del README muestra el estado de la última ejecución en `main`.

### Si el CI falla

1. Abre el paso que falló y lee el error.
2. Reprodúcelo en local con el mismo comando.
3. Corrige el problema y haz un **commit nuevo** en `main`, luego push.
4. No se reescribe el historial: nada de `git commit --amend`, `rebase`, `reset` ni
   `push --force` sobre commits que ya se subieron.

Cuando Vercel esté conectado (D11), el CI no detendrá el despliegue: si un push roto llega a
`main`, también llegará a producción hasta que se suba la corrección.

## 3. Vercel

La publicación en Vercel ocurre en la D11, al final del desarrollo. Los pasos de esta
sección se siguen en ese momento; antes, la aplicación solo corre en local.

- Proyecto conectado al repositorio `Mike-Code-ops/aarsystem-v1`, en la cuenta personal.
- Producción: cada push a `main`, con HTTPS automático (WebXR lo exige).
- No hace falta `vercel.json`: Vercel detecta Vite, y la aplicación tiene una sola página,
  sin rutas del lado del cliente.
- Plan Hobby: uso personal y no comercial. No cobrar ni poner anuncios.

### Conectar el proyecto (una sola vez)

1. Entra a [vercel.com](https://vercel.com) con la cuenta personal (inicio de sesión con
   GitHub).
2. **Add New… → Project**.
3. En **Import Git Repository**, busca `aarsystem-v1` y pulsa **Import**. Si no aparece,
   usa **Adjust GitHub App Permissions** para dar acceso a ese repositorio y vuelve.
4. En **Configure Project**, revisa:
   - **Framework Preset:** `Vite` (debe detectarse solo).
   - **Root Directory:** `./`
   - **Build and Output Settings:** Build Command `npm run build` y Output Directory
     `dist`. Si muestra otro valor, activa **Override** y escribe estos.
   - **Environment Variables:** déjalas vacías por ahora (ver abajo).
5. Pulsa **Deploy** y espera a que termine la primera compilación.

### Versión de Node

El proyecto usa Node.js 24 en desarrollo, CI y Vercel (ver
[ADR-0013](adr/0013-node-24.md)). En Vercel la versión la define `engines.node` en
`package.json` (`^24.0.0`), que tiene prioridad sobre la del panel. Para que el panel no
muestre otra cosa, elige también **24.x** en **Settings → Build and Deployment → Node.js
Version**.

### Rama de producción

Por omisión, Vercel toma como producción la rama por defecto del repositorio (`main`). Para
confirmarlo, entra a **Settings → Environments → Production** (en versiones anteriores del
panel: **Settings → Git → Production Branch**) y verifica que diga `main`.

### Dónde ver la URL

- Al terminar el primer despliegue, Vercel muestra la vista previa del sitio con un enlace.
- Después, en el proyecto, pestaña **Overview**, sección **Domains**: ahí está la URL de
  producción (del tipo `nombre-del-proyecto.vercel.app`).
- Cada despliegue aparece en la pestaña **Deployments** con su estado y su registro de
  compilación.

Esa URL es la que se abre en el navegador del celular y del Meta Quest, y la que va en el
README.

### Variables de entorno

Las variables de Supabase se agregarán en D7, cuando exista la capa de datos. No se
configuran ahora. Irán en **Settings → Environment Variables**, nunca en el repositorio:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

## 4. Supabase

- El esquema vive en `supabase/migrations/` como scripts SQL en orden.
- Se aplican con la CLI de Supabase (que les pone prefijo de fecha) o con el editor SQL, en orden.
- Antes de cada día de prueba, entrar al panel para que el proyecto no esté pausado
  (el plan gratuito pausa tras 7 días sin actividad).

Configuración del proyecto local y primeras migraciones: por definir en D7.

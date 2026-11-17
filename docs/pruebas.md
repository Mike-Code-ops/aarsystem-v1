# Pruebas

## 1. Qué se prueba

Solo lo que importa para el estudio:

- Generador de ejercicios: productos correctos, cuatro opciones distintas, la correcta
  siempre incluida, factores del conjunto elegido.
- Sesión: diez preguntas, conteo de aciertos, registro del tiempo.
- Cola local: no pierde registros y no duplica al sincronizar.

Las escenas 3D se prueban a mano en los tres dispositivos, con el checklist de la sección 5.

## 2. Revisiones automáticas

Se corren desde la raíz del repositorio, después de `npm install`. Las cinco deben pasar antes
de cada commit:

```bash
npm run typecheck
npm run lint
npm run format:check
npm run test
npm run build
```

| Herramienta | Comando                | Qué revisa                                                                                                                                                                        |
| ----------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TypeScript  | `npm run typecheck`    | Tipos en modo estricto (`strict`), variables y parámetros sin usar y casos de `switch` que caen al siguiente sin `break`.                                                         |
| ESLint      | `npm run lint`         | Errores comunes de JavaScript y reglas recomendadas de TypeScript (por ejemplo `any` explícito o variables sin usar). Las reglas de estilo se apagan para no chocar con Prettier. |
| Prettier    | `npm run format:check` | Que todo el código y la documentación tengan el mismo formato. `npm run format` lo corrige.                                                                                       |
| Vitest      | `npm run test`         | Pruebas unitarias en archivos `*.test.ts`. Mientras no haya pruebas, el comando termina sin error.                                                                                |
| Vite        | `npm run build`        | Que el proyecto compile para producción (incluye la revisión de tipos).                                                                                                           |

## 3. Pruebas unitarias

Vitest sobre la capa `src/core/`, que no depende del navegador. Vitest toma cualquier archivo
`*.test.ts` del proyecto. Las primeras pruebas reales llegan con el generador de ejercicios y
la sesión en D3.

## 4. Pruebas de integración

Capa `src/data/` contra Supabase local. Por definir en D7.

## 5. Checklist manual por dispositivo

### Escritorio (teclado y mouse)

Por definir en D3.

### Celular (joystick táctil)

Por definir en D5.

### Meta Quest (WebXR)

Por definir en D6.

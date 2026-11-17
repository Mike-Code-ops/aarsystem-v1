# Pruebas

## 1. Qué se prueba

Solo lo que importa para el estudio:

- Generador de ejercicios: productos correctos, cuatro opciones distintas, la correcta
  siempre incluida, factores del conjunto elegido (en D3, factores de 2 a 9).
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
| Vitest      | `npm run test`         | Pruebas unitarias en archivos `*.test.ts` (hoy, las de `src/core/`).                                                                                                              |
| Vite        | `npm run build`        | Que el proyecto compile para producción (incluye la revisión de tipos).                                                                                                           |

## 3. Pruebas unitarias

Vitest sobre la capa `src/core/`, que no depende del navegador. Cada módulo tiene su prueba
al lado, con el mismo nombre y terminación `.test.ts`. El azar se reemplaza por una secuencia
fija con semilla, así que una falla siempre se puede reproducir.

| Archivo                      | Qué comprueba                                                                                                                                                                                                                                                      |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/core/exercises.test.ts` | Producto correcto; factores enteros entre 2 y 9; siempre cuatro opciones distintas, enteras y positivas; la correcta siempre está y aparece en las cuatro posiciones; funciona incluso con un azar degenerado.                                                     |
| `src/core/session.test.ts`   | La sesión tiene 10 preguntas y empieza en la primera; registra la opción elegida y si fue correcta; no modifica el estado anterior; cuenta bien los aciertos; termina justo después de la décima; no acepta respuestas al terminar ni valores que no son opciones. |

## 4. Pruebas de integración

Capa `src/data/` contra Supabase local. Por definir en D7.

## 5. Checklist manual por dispositivo

Todas las pruebas manuales se hacen en local, con el servidor de desarrollo; la versión
publicada en Vercel llega hasta la D11.

- **Escritorio:** `npm run dev` y abrir `http://localhost:5173`.
- **Celular y Meta Quest:** con el dispositivo en la misma red Wi-Fi que la computadora,
  correr `npm run dev -- --host` y abrir en el dispositivo la dirección **Network** que
  muestra la terminal (del tipo `http://192.168.x.x:5173`).

Pendiente para D5 y D6: WebXR solo funciona en un contexto seguro (HTTPS o `localhost`). Por
la red local la dirección es `http://`, así que el modo VR no estará disponible así. Hay
dos caminos a evaluar: un certificado local en Vite para servir por HTTPS, o conectar el
Quest por USB y reenviar el puerto para que lo vea como `localhost`.

### Escritorio (teclado y mouse)

Con `npm run dev`, en Chrome, Edge, Firefox o Safari, en una ventana horizontal. Abre la
consola del navegador antes de empezar.

**Bienvenida**

- [ ] Se ve cielo celeste, pasto verde, un panel blanco con "Arquería de multiplicaciones" y
      "Dispara a la diana con el resultado correcto", y un botón amarillo "Iniciar".
- [ ] El cursor del sistema no se ve sobre la escena; en su lugar hay una mira circular
      blanca que sigue al mouse.
- [ ] Al pasar la mira sobre "Iniciar", el botón se aclara y crece un poco; al salir, vuelve
      a la normalidad.
- [ ] Un clic fuera del botón no hace nada.
- [ ] Un clic en "Iniciar" abre el juego.

**Juego**

- [ ] Arriba se ve "Pregunta 1 de 10" y, debajo, un panel con una multiplicación del tipo
      "7 × 8 = ?", con factores entre 2 y 9.
- [ ] Hay cuatro dianas sobre postes de madera, cada una con un número distinto; una de
      ellas tiene el resultado correcto.
- [ ] El clic que abrió el juego no contó como respuesta: el contador sigue en
      "Pregunta 1 de 10".
- [ ] Al apuntar a una diana, la diana crece un poco.
- [ ] Al hacer clic en una diana aparece un aro blanco alrededor de ella por un momento,
      igual si la respuesta es correcta o no. No aparece rojo ni la palabra "incorrecto".
- [ ] Después del aro, cambian la pregunta, los números y el contador ("Pregunta 2 de 10").
- [ ] Hacer clic varias veces seguidas mientras se ve el aro no salta preguntas.
- [ ] Un clic en el cielo o en el pasto no cuenta como respuesta.
- [ ] Al responder la pregunta 10 se pasa a los resultados.

**Resultados**

- [ ] Se ve "¡Buen trabajo!" y "Aciertos: N de 10", donde N coincide con las respuestas
      correctas que diste.
- [ ] Un clic en "Jugar de nuevo" empieza otra sesión desde "Pregunta 1 de 10", con
      preguntas nuevas.

**Toda la sesión**

- [ ] Al cambiar el tamaño de la ventana, la escena se ajusta sin deformarse y la mira
      sigue al mouse.
- [ ] Al sacar el mouse del canvas, la mira desaparece; al volver, reaparece.
- [ ] Después de dos o tres sesiones seguidas, la consola no muestra errores. Solo puede
      aparecer el aviso de `favicon.ico` (404), que no viene de la aplicación.

### Celular (joystick táctil)

Por definir en D5.

### Meta Quest (WebXR)

Por definir en D6.

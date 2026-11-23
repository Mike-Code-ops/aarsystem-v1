# Pruebas

## 1. Qué se prueba

Solo lo que importa para el estudio:

- Listas de ejercicios: productos correctos, cuatro opciones distintas, la correcta siempre
  incluida, factores del grupo elegido y las demás reglas de las listas fijas.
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

| Archivo                          | Qué comprueba                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/core/factorSets.test.ts`    | Los tres grupos en orden de dificultad; ids y etiquetas únicos; el id coincide con sus tablas; la tabla del 10 está en el primer grupo.                                                                                                                                                                                                                                                                                                                                          |
| `src/core/random.test.ts`        | La misma semilla da la misma secuencia; valores en [0, 1); `randomInt` respeta los extremos; `shuffle` da una permutación sin tocar la entrada.                                                                                                                                                                                                                                                                                                                                  |
| `src/core/listGenerator.test.ts` | Los distractores cercanos son positivos, distintos de la respuesta, salen de las tablas del 1 al 10 y siempre alcanzan tres para cada tabla de cada grupo y b del 1 al 10; solo se amplía a b ± 3 y a ± 2 cuando hace falta; `isTableProduct` distingue productos de las tablas; con 300 semillas por grupo, toda lista generada cumple las reglas; producto correcto y cuatro opciones distintas; la misma semilla da la misma lista y semillas distintas dan listas distintas. |
| `src/core/exerciseLists.test.ts` | Ids de lista únicos y una lista por grupo; cada lista guardada cumple todas las reglas (10 ejercicios, un factor del grupo y otro del 1 al 10, sin repetidos ni a × b / b × a, a lo más un × 1, todas las tablas del grupo, la correcta en las cuatro posiciones y distractores cercanos de las tablas del 1 al 10); cada lista es exactamente la que produce su semilla.                                                                                                        |
| `src/core/session.test.ts`       | La sesión tiene 10 preguntas, guarda el id de la lista y empieza en la primera; mide el tiempo de respuesta con un reloj falso, lo reinicia en cada pregunta y lo redondea; no acepta respuestas antes de mostrar la pregunta ni después de terminar; registra la opción elegida y si fue correcta; no modifica el estado anterior; cuenta bien los aciertos; termina justo después de la décima.                                                                                |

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
      "Elige las tablas para jugar", y tres botones amarillos: "Tablas del 2, 5 y 10",
      "Tablas del 3 y 4" y "Tablas del 6, 7, 8 y 9".
- [ ] La pestaña del navegador muestra el ícono de una diana.
- [ ] El cursor del sistema no se ve sobre la escena; en su lugar hay una mira circular
      blanca que sigue al mouse.
- [ ] Al pasar la mira sobre un botón, se aclara y crece un poco; al salir, vuelve a la
      normalidad.
- [ ] Un clic fuera de los botones no hace nada.
- [ ] Un clic en un botón abre el juego con ese grupo.

**Juego (repetir con cada grupo)**

- [ ] Arriba se ve "Pregunta 1 de 10" y, debajo, un panel con una multiplicación del tipo
      "7 × 8 = ?". El primer factor es de las tablas del grupo elegido y el segundo, del 1
      al 10.
- [ ] Primera pregunta de cada grupo: "2 × 7" en el 2-5-10, "3 × 2" en el 3-4 y "6 × 7" en
      el 6-7-8-9. Al repetir el mismo grupo salen las mismas preguntas en el mismo orden.
- [ ] Hay cuatro dianas sobre postes de madera, cada una con un número distinto; una tiene
      el resultado correcto y las otras, números cercanos.
- [ ] El clic que abrió el juego no contó como respuesta: el contador sigue en
      "Pregunta 1 de 10".
- [ ] Al apuntar a una diana, la diana crece un poco.
- [ ] **Acierto:** al disparar a la diana correcta, esa diana brilla en verde y el panel
      dice "¡Muy bien!".
- [ ] **Error (fallar a propósito al menos una vez):** al disparar a una diana equivocada,
      la diana **correcta** brilla en verde y el panel dice "¡Casi! a × b = c" con los
      números de la pregunta. La diana elegida no cambia.
- [ ] En ningún momento aparece rojo, una tacha ni la palabra "incorrecto".
- [ ] La retroalimentación dura alrededor de 1.5 segundos; después cambian la pregunta, los
      números y el contador ("Pregunta 2 de 10").
- [ ] Hacer clic varias veces mientras brilla la diana verde no cuenta como respuesta ni
      salta preguntas.
- [ ] Un clic en el cielo o en el pasto no cuenta como respuesta.
- [ ] Al responder la pregunta 10 se pasa a los resultados.

**Resultados**

- [ ] Se ve "¡Buen trabajo!" y "Aciertos: N de 10", donde N coincide con las respuestas
      correctas que diste.
- [ ] Un clic en "Jugar de nuevo" regresa a la bienvenida para elegir grupo; ese clic no
      elige ningún grupo por sí solo.

**Toda la sesión**

- [ ] Al cambiar el tamaño de la ventana, la escena se ajusta sin deformarse y la mira
      sigue al mouse.
- [ ] Al sacar el mouse del canvas, la mira desaparece; al volver, reaparece.
- [ ] Después de jugar los tres grupos seguidos, la consola no muestra errores ni avisos 404.

### Celular (joystick táctil)

Por definir en D5.

### Meta Quest (WebXR)

Por definir en D6.

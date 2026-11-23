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

Vitest sobre la capa `src/core/`, que no depende del navegador, y sobre las funciones puras
de `src/input/` y `src/scenes/` (detección de modalidad, movimiento de la mira, filtro de
entrada y campo de visión). Cada módulo tiene su prueba al lado, con el mismo nombre y terminación `.test.ts`. El azar se reemplaza por una secuencia
fija con semilla, así que una falla siempre se puede reproducir.

| Archivo                          | Qué comprueba                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/core/factorSets.test.ts`    | Los tres grupos en orden de dificultad; ids y etiquetas únicos; el id coincide con sus tablas; la tabla del 10 está en el primer grupo.                                                                                                                                                                                                                                                                                                                                          |
| `src/core/random.test.ts`        | La misma semilla da la misma secuencia; valores en [0, 1); `randomInt` respeta los extremos; `shuffle` da una permutación sin tocar la entrada.                                                                                                                                                                                                                                                                                                                                  |
| `src/core/listGenerator.test.ts` | Los distractores cercanos son positivos, distintos de la respuesta, salen de las tablas del 1 al 10 y siempre alcanzan tres para cada tabla de cada grupo y b del 1 al 10; solo se amplía a b ± 3 y a ± 2 cuando hace falta; `isTableProduct` distingue productos de las tablas; con 300 semillas por grupo, toda lista generada cumple las reglas; producto correcto y cuatro opciones distintas; la misma semilla da la misma lista y semillas distintas dan listas distintas. |
| `src/core/exerciseLists.test.ts` | Ids de lista únicos y una lista por grupo; cada lista guardada cumple todas las reglas (10 ejercicios, un factor del grupo y otro del 1 al 10, sin repetidos ni a × b / b × a, a lo más un × 1, todas las tablas del grupo, la correcta en las cuatro posiciones y distractores cercanos de las tablas del 1 al 10); cada lista es exactamente la que produce su semilla.                                                                                                        |
| `src/core/session.test.ts`       | La sesión tiene 10 preguntas, guarda el id de la lista y empieza en la primera; mide el tiempo de respuesta con un reloj falso, lo reinicia en cada pregunta y lo redondea; no acepta respuestas antes de mostrar la pregunta ni después de terminar; registra la opción elegida y si fue correcta; no modifica el estado anterior; cuenta bien los aciertos; termina justo después de la décima.                                                                                |
| `src/input/modality.test.ts`     | Celular (táctil sin puntero preciso) usa táctil; escritorio y laptop con pantalla táctil usan mouse; sin datos, mouse; `?input=` fuerza táctil o mouse; valores desconocidos y `xr` se ignoran hasta la D6.                                                                                                                                                                                                                                                                      |
| `src/input/aimMotion.test.ts`    | La mira va en la dirección del joystick; a fondo recorre la velocidad configurada; más inclinación y más tiempo mueven más; misma velocidad visual en pantallas anchas; no se mueve dentro de la zona muerta ni sin tiempo; nunca sale de la pantalla; una inclinación mayor a 1 cuenta como 1.                                                                                                                                                                                  |
| `src/input/InputGate.test.ts`    | Abierto deja pasar disparos y apuntado; cerrado los descarta y al reabrir vuelven a pasar; reenvía `waitForRelease` y la cancelación de la suscripción.                                                                                                                                                                                                                                                                                                                          |
| `src/scenes/fieldOfView.test.ts` | En pantallas anchas se queda en 60°; en angostas se amplía lo justo para que quepa el área de juego; en cualquier pantalla horizontal el área de juego cabe; nunca pasa de 100°.                                                                                                                                                                                                                                                                                                 |

## 4. Pruebas de integración

Capa `src/data/` contra Supabase local. Por definir en D7.

## 5. Checklist manual por dispositivo

Todas las pruebas manuales se hacen en local, con el servidor de desarrollo; la versión
publicada en Vercel llega hasta la D11.

- **Escritorio:** `npm run dev` y abrir `http://localhost:5173`.
- **Celular y Meta Quest:** con el dispositivo en la misma red Wi-Fi que la computadora,
  correr `npm run dev -- --host` y abrir en el dispositivo la dirección **Network** que
  muestra la terminal (del tipo `http://192.168.x.x:5173`).

El juego táctil del celular funciona por `http://` en la red local; no necesita HTTPS.

Pendiente para D6: WebXR solo funciona en un contexto seguro (HTTPS o `localhost`). Por la
red local la dirección es `http://`, así que el modo VR no estará disponible así. Hay dos
caminos a evaluar: un certificado local en Vite para servir por HTTPS, o conectar el Quest
por USB y reenviar el puerto para que lo vea como `localhost`.

Para probar los controles táctiles en la computadora (por ejemplo, con la vista de
dispositivo de Chrome), se puede forzar la entrada con `?input=touch` al final de la URL;
`?input=mouse` fuerza el mouse.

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

**Preparación (en la computadora):**

1. Conecta la computadora y el celular a la **misma red Wi-Fi**.
2. En la carpeta del proyecto, corre `npm run dev -- --host`.
3. La terminal muestra dos direcciones: `Local` y `Network`. Copia la de **Network** (del
   tipo `http://192.168.1.23:5173`). Si aparece más de una, usa la que empieza igual que la
   IP de tu red Wi-Fi.
4. Si macOS pregunta si permite conexiones entrantes para `node`, responde que sí.

**En el celular:**

1. Abre el navegador (Safari en iPhone, Chrome en Android) y escribe la dirección
   **Network** completa, con `http://` y `:5173`.
2. Si no carga: revisa que los dos equipos estén en la misma red, que el servidor siga
   corriendo y que la red no aísle a los dispositivos (algunas redes de escuela u hotel lo
   hacen).

**Checklist:**

- [ ] **Vertical:** con el celular en vertical se ve un panel "Gira tu celular" sobre el
      cielo y no hay controles. Tocar la pantalla no hace nada.
- [ ] **Horizontal:** al girar se ve la bienvenida completa (título y los tres botones) con
      el botón amarillo "Disparar" abajo a la izquierda y el joystick abajo a la derecha.
- [ ] La mira empieza en el centro. Al mover el joystick, la mira se mueve en esa
      dirección: más rápido cuanto más se inclina, y se detiene al soltarlo.
- [ ] La mira no sale de la pantalla aunque se empuje el joystick contra un borde.
- [ ] Al pasar la mira sobre un botón, el botón se aclara y crece un poco.
- [ ] Al tocar "Disparar" con la mira sobre un botón de grupo, empieza el juego con ese
      grupo. Tocar "Disparar" con la mira en el cielo no hace nada.
- [ ] El toque que eligió el grupo no contó como respuesta: el contador dice
      "Pregunta 1 de 10".
- [ ] Las cuatro dianas, el panel de la pregunta y el contador se ven completos.
- [ ] Al disparar a la diana correcta: brilla en verde y el panel dice "¡Muy bien!".
- [ ] Al fallar a propósito: la diana correcta brilla en verde, la elegida no cambia y el
      panel dice "¡Casi! a × b = c". Nada rojo ni "incorrecto".
- [ ] Mientras dura la retroalimentación, "Disparar" no cuenta.
- [ ] Se pueden jugar las 10 preguntas y llegar a "¡Buen trabajo!" con los aciertos.
- [ ] "Jugar de nuevo" regresa a la bienvenida.
- [ ] Mover el joystick y disparar al mismo tiempo (dos dedos) funciona.
- [ ] En ningún momento la página hace scroll, zoom, selecciona texto ni abre un menú al
      dejar el dedo presionado.
- [ ] Girar a vertical a mitad de una pregunta muestra el aviso; al volver a horizontal el
      juego sigue en la misma pregunta.

### Meta Quest (WebXR)

Por definir en D6.

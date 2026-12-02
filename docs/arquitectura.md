# Arquitectura del sistema

## 1. Qué hace el sistema

Un entorno de realidad virtual donde un niño de tercer grado practica las tablas de
multiplicar del 2 al 10, en tres dificultades (Fácil: 2-5-10, Intermedio: 3-4 y Avanzado: 6-7-8-9; ver
[ADR-0016](adr/0016-grupos-de-factores.md)). En cada pregunta ve la operación en un panel flotante y cuatro dianas
con posibles resultados; apunta y dispara a la que considera correcta. Una sesión tiene diez
preguntas. Cada respuesta se registra con su tiempo para el estudio experimental.

El niño juega en primera persona: no hay personaje visible, solo la mira con la que apunta.
El arco y la flecha se agregan con el ambiente visual (D6B).

Fuera de alcance de esta tesis: la plataforma para docentes y los reportes en línea.
El análisis de datos se hace fuera del sistema, a partir de una exportación.

## 2. Estilo arquitectónico

**Cliente web estático con backend como servicio (BaaS), organizado por capas.**

- El juego es una aplicación web estática (HTML, JS y recursos) que se sirve desde Vercel.
- No hay servidor propio. Supabase da la base de datos, la autenticación y la API.
- Dentro del cliente, el código se separa en capas con dependencias en un solo sentido,
  siguiendo los principios de Clean Architecture (Martin, 2017).

### Por qué esta arquitectura

| Necesidad                                           | Decisión                     | Razón                                                                                        |
| --------------------------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------- |
| Correr en Quest, celular y laptop sin instalar nada | Aplicación web con WebXR     | Una sola base de código para las tres modalidades; el navegador del Quest soporta WebXR.     |
| WebXR exige HTTPS                                   | Hosting en Vercel            | HTTPS automático para la versión final. Durante el desarrollo se prueba en local (ADR-0014). |
| Guardar resultados sin mantener un servidor         | Supabase                     | PostgreSQL administrado con API y autenticación integradas; reglas de acceso por fila.       |
| Escuelas con conexión inestable                     | Cola local en el dispositivo | Las respuestas se guardan primero en el dispositivo y se suben cuando hay red.               |
| Probar la lógica y defenderla                       | Capa `core` sin dependencias | El generador de ejercicios y la sesión se prueban sin navegador ni base de datos.            |
| Pocos niños a la vez (2)                            | Plan gratuito de Supabase    | La carga es mínima. Riesgo: el proyecto se pausa tras 7 días sin actividad.                  |

Las decisiones de diseño están registradas como ADR en [adr/](adr/README.md).

## 3. Stack tecnológico

| Capa             | Tecnología                            | Uso                                                                  |
| ---------------- | ------------------------------------- | -------------------------------------------------------------------- |
| Lenguaje         | TypeScript                            | Tipado estático en todo el cliente.                                  |
| Gráficos 3D      | Three.js                              | Escenas, dianas, panel flotante, raycasting y escenario procedural.  |
| Realidad virtual | WebXR (vía Three.js)                  | Modo inmersivo en Meta Quest.                                        |
| Entrada táctil   | nipplejs                              | Joystick virtual en celular.                                         |
| Empaquetado      | Vite                                  | Servidor de desarrollo y compilación.                                |
| Pruebas          | Vitest                                | Pruebas de la capa `core` y de `data`.                               |
| Calidad          | ESLint                                | Errores comunes y reglas de TypeScript.                              |
| Formato          | Prettier                              | Formato uniforme del código.                                         |
| Backend          | Supabase (PostgreSQL, Auth, API REST) | Datos del estudio, cuenta del investigador.                          |
| CI               | GitHub Actions                        | Tipos, estilo, formato, pruebas y compilación en cada push a `main`. |
| Hosting          | Vercel (plan Hobby)                   | Producción con HTTPS desde `main`.                                   |

## 4. Capas del cliente

```
┌──────────────────────────────────────────────────────────┐
│ PRESENTACIÓN   src/scenes/                               │
│ Welcome · Game · Results · Researcher                    │
├──────────────────────────────────────────────────────────┤
│ ENTRADA        src/input/                                │
│ MouseInput · TouchInput (nipplejs) · XRInput             │
├──────────────────────────────────────────────────────────┤
│ DOMINIO        src/core/  (sin Three.js ni Supabase)     │
│ factorSets · exerciseLists · session · types             │
├──────────────────────────────────────────────────────────┤
│ DATOS          src/data/                                 │
│ localQueue · supabaseClient · sync                       │
├──────────────────────────────────────────────────────────┤
│ SERVICIOS EXTERNOS                                       │
│ Supabase (Auth + PostgreSQL)                             │
└──────────────────────────────────────────────────────────┘
```

Regla de dependencias: presentación y entrada usan `core`; `data` recibe los registros que
produce `core`. `core` no conoce a ninguna otra capa. Las escenas dependen de la interfaz de
entrada, nunca de un dispositivo concreto; `main.ts` elige la implementación.

### Dominio

- `core/factorSets.ts` define los tres grupos de factores, con su id, sus tablas, el nombre
  de su dificultad (Fácil, Intermedio, Avanzado) y el texto de sus tablas.
- `core/exerciseLists.ts` guarda las listas fijas como datos: tres por dificultad, una por
  sesión (`A`, `B` y `C`), con 10 ejercicios y las cuatro opciones en orden fijo.
  `listForSession(grupo, sesión)` da la lista de una sesión. No se genera nada al azar al
  jugar.
- `core/listGenerator.ts` y `core/listRules.ts` generan una lista a partir de una semilla
  (`core/random.ts`) y revisan sus reglas: un factor del grupo y otro del 1 al 10, sin
  repetidos, todas las tablas del grupo, a lo más un × 1, la correcta en posiciones
  variadas y distractores cercanos, siempre de las tablas del 1 al 10. Se usan para crear listas nuevas y en las pruebas, que
  comprueban que cada lista guardada sigue saliendo igual de su semilla.
- `core/sessionRules.ts` revisa las tres listas de una dificultad juntas: ninguna idéntica a
  otra, solo las repeticiones que hacen falta y repartidas parejo entre sesiones, cada
  multiplicación en dos sesiones a lo más y nunca en la misma posición.
  `core/laterSessionGenerator.ts` genera las listas de las sesiones 2 y 3 a partir de las
  anteriores, cumpliendo esas reglas.
- `core/session.ts` maneja una sesión de diez preguntas como un estado inmutable, creada a
  partir de una lista fija (guarda su id). `markQuestionShown` arranca el cronómetro cuando
  aparece la pregunta y `submitAnswer` registra la opción elegida, si fue correcta y el
  tiempo de respuesta en milisegundos. El reloj se recibe como parámetro, así que las pruebas
  usan un reloj falso. Sabe cuándo terminó y rechaza respuestas después del final.
- ESLint impide que `core/` importe Three.js u otras capas, o use `window`, `document`,
  `navigator` o `localStorage`.

### Administrador de escenas

`scenes/SceneManager.ts` muestra una escena a la vez (bienvenida, sesión, juego, resultados) y la
dibuja en cada cuadro del bucle `renderer.setAnimationLoop`, el que exige WebXR.

- Un cambio de escena se pide con `show()` y se aplica al inicio del siguiente cuadro, nunca
  dentro de un manejador de entrada.
- Al salir de una escena se liberan sus geometrías, materiales, texturas y luces, y la
  escena cancela sus suscripciones a la entrada.
- `scenes/flow.ts` define el orden de las pantallas: bienvenida (elige la dificultad),
  sesión (elige "Sesión 1", "Sesión 2" o "Sesión 3", o "Volver" a la bienvenida), juego y
  resultados. Cada escena solo conoce sus propias acciones (por ejemplo, `onChooseSession` o
  `onFinish`), no a las demás escenas. La sesión de juego guarda el id de la lista que usó.
  Mientras no exista la pantalla del investigador, la dificultad y la sesión se eligen en el
  juego; después se elegirán allí.
- La cámara es una sola, compartida por todas las escenas, en primera persona a 1.6 m del
  suelo. Vive dentro de un grupo "jugador" que el administrador agrega a la escena que
  muestra y quita antes de liberarla; en RV ese grupo también lleva los controles.
- El escenario es un "fondo compartido" (`Backdrop`: un grupo raíz y su niebla). Se crea una
  sola vez en `main.ts` y el administrador lo mueve a cada escena nueva junto con el jugador,
  y lo saca antes de liberar la anterior. Así nunca se regenera ni se libera al cambiar de
  pantalla. Cada escena empieza como una `Scene` vacía con solo sus paneles y objetos.

### Escenario

`scenes/environment/` construye un escenario de fantasía low-poly con código, sin modelos
descargados ([ADR-0021](adr/0021-escenario-procedural.md)). Un archivo por pieza:

| Archivo        | Pieza                 | Cómo se construye                                                                                                         |
| -------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `sky.ts`       | Cielo                 | Complemento `Sky` de three.js (sol, turbidez, rayleigh); sus nubes de shader están apagadas.                              |
| `lighting.ts`  | Luces                 | Luz hemisférica y una direccional alineada con el sol del cielo. Sin sombras.                                             |
| `terrain.ts`   | Terreno               | Plano con vértices desplazados por `ImprovedNoise`, caras planas y verdes por cara. Plano a altura 0 en el área de juego. |
| `mountains.ts` | Montañas              | Anillo de conos irregulares con nieve en la punta, unidos en una malla.                                                   |
| `trees.ts`     | Árboles               | Tres variantes (pino, árbol redondo, pino alto), cada una un `InstancedMesh`.                                             |
| `props.ts`     | Rocas, flores y pasto | Un `InstancedMesh` por tipo, con tono o color por copia.                                                                  |
| `castle.ts`    | Castillo              | Muros con almenas, torres, torre central, puerta y banderines, unidos en dos mallas.                                      |
| `islands.ts`   | Islas flotantes       | Conos de roca invertidos con pasto y árboles encima, en una malla.                                                        |
| `clouds.ts`    | Nubes                 | Grupos de icosaedros aplanados, unidos en una malla.                                                                      |
| `index.ts`     | Todo                  | `createEnvironment()` arma las piezas con una semilla fija y devuelve el `Backdrop`.                                      |

- **Funciones puras:** `layout.ts` define las zonas despejadas (el lugar del jugador, el área
  con el panel y las dianas, y una cuña de 40° al frente donde no va nada alto) y reparte
  posiciones con semilla. `terrain.ts` expone `terrainHeight(x, z)`. Ambas tienen pruebas.
- **Rendimiento:** un solo material para casi todo (`lowPoly.ts`, Lambert con caras planas y
  color por vértice), `InstancedMesh` para lo que se repite y geometrías unidas para lo
  estático. Las matrices se calculan una vez y no se actualizan cada cuadro. Medido en
  escritorio: 17 draw calls y unos 52 mil triángulos en la bienvenida, 26 y unos 52 mil en el
  juego (presupuesto: menos de 100 y menos de 150 mil).
- **Color:** el renderer usa tone mapping ACES (lo necesita el cielo). Los materiales de la
  interfaz lo desactivan (`toneMapped: false`) para que los paneles, las dianas y la mira se
  vean igual que antes.
- **Cambiar una pieza por un modelo glTF:** cargar el modelo con `GLTFLoader` en la función
  de esa pieza y devolverlo en lugar de la malla procedural, con el mismo nombre y posición
  (por ejemplo, en `createCastle()` usar `CASTLE_POSITION` y la rotación hacia el jugador). Si
  el modelo se carga de forma asíncrona, `createEnvironment()` puede agregar primero la pieza
  procedural y cambiarla por el modelo cuando termine de cargar. Las demás piezas, las
  escenas y el administrador no cambian.

### Interfaz de entrada

`input/types.ts` define `AimInput`, la interfaz común de apuntar y disparar:

- `aim(raycaster, camera)` orienta un rayo hacia donde apunta el jugador.
- `onShoot(listener)` avisa de cada disparo.
- `waitForRelease()` ignora los disparos hasta que se suelta el botón que esté presionado.
  El administrador lo llama en cada cambio de escena, para que el clic que cambió de
  pantalla no dispare nada en la escena nueva. No se usan retrasos fijos.

Con un rayo como abstracción ([ADR-0015](adr/0015-entrada-como-rayo.md)), el mouse (D3), el
joystick táctil (D5) y los controles del Quest (D6) se conectan sin cambiar las escenas.

- `input/MouseInput.ts` convierte la posición del mouse sobre el canvas en un rayo desde la
  cámara y dispara al presionar el botón izquierdo.
- `input/TouchInput.ts` (celular) usa un joystick de nipplejs en la esquina inferior derecha
  para mover la mira y un botón "Disparar" grande en la esquina inferior izquierda. El
  movimiento de la mira lo calcula `input/aimMotion.ts`, una función pura con pruebas: zona
  muerta, velocidad según la inclinación y el tiempo, misma velocidad visual en los dos
  ejes y sin salir de la pantalla. El botón produce el mismo evento que el clic, incluido
  `waitForRelease`.
- `input/XRInput.ts` (Quest, dentro de la RV) toma el rayo del control que jaló el gatillo
  por última vez, de cualquiera de las dos manos (empieza con la derecha). El gatillo
  dispara, `waitForRelease` espera a que se suelten todos los gatillos y cada control
  muestra una línea a lo largo de su rayo. La conversión de la pose del control en rayo
  está en `input/controllerRay.ts`, una función pura con pruebas.
- `input/InputSwitch.ts` usa la entrada de pantalla (mouse o táctil) fuera de la RV y los
  controles dentro de ella, y descarta los disparos de la que no está en uso.
- `input/InputGate.ts` envuelve cualquier entrada y descarta sus disparos mientras está
  cerrado. El administrador de escenas lo usa para pausar el juego.

#### Detección de modalidad

`input/modality.ts` decide la entrada con funciones puras a partir de las capacidades del
dispositivo. `detectModality` responde `xr` si el navegador soporta sesiones
`immersive-vr` (`navigator.xr.isSessionSupported`, que se lee antes y se pasa como dato).
Si no, o fuera de la RV, `screenModality` aplica esta regla:

| RV disponible | Pantalla táctil | Puntero preciso (mouse o trackpad) | Entrada         |
| ------------- | --------------- | ---------------------------------- | --------------- |
| Sí (Quest)    | Cualquiera      | Cualquiera                         | Mouse (puntero) |
| No            | Sí              | No                                 | Táctil          |
| No            | Sí              | Sí (laptop con pantalla táctil)    | Mouse           |
| No            | No              | Cualquiera                         | Mouse           |

`readCapabilities` lee esos datos del navegador (`navigator.maxTouchPoints`, la consulta
`(pointer: fine)` y WebXR). Para probar, `?input=touch` o `?input=mouse` en la URL fuerzan
la entrada (y desactivan la RV). `main.ts` crea la entrada que corresponde; nada más en el
código conoce el dispositivo. Fuera de la RV, el navegador del Quest usa siempre el puntero:
reporta pantalla táctil y puntero no preciso (sus rayos llegan como toques), pero el joystick
y el botón "Disparar" no sirven ahí, así que nunca se muestran en un dispositivo con RV.

En un dispositivo con RV no se juega fuera de ella: `mustEnterVrToPlay` (función pura con
pruebas) es verdadera mientras haya RV y no se esté dentro. Entonces el panel de la
bienvenida dice "Ponte los lentes y pulsa Entrar a realidad virtual" y los botones de
dificultad no se muestran ni se pueden elegir; solo queda el botón HTML para entrar. En
escritorio y celular sin RV no cambia nada, y `?input=` desactiva la regla para probar con
un emulador de RV.

#### Realidad virtual (Quest)

- **Entrar:** si hay RV, aparece un botón HTML "Entrar a realidad virtual"
  ([ADR-0018](adr/0018-boton-entrar-rv-en-html.md)). Pide una sesión `immersive-vr` con el
  espacio de referencia `local-floor` (`scenes/VrSession.ts`). WebXR solo existe en un
  contexto seguro, por eso en la red local se sirve con HTTPS (`npm run dev:https`).
- **Dentro:** `InputSwitch` pasa a los controles. En el primer cuadro se ajusta la altura:
  el jugador se mueve para que el visor quede a 1.6 m y centrado, así el área de juego se ve
  igual que en pantalla sin importar la estatura o si el niño está sentado
  ([ADR-0020](adr/0020-rv-jugador-fijo-y-altura.md)). No se camina; solo se gira la cabeza.
- **Salir:** con el botón del sistema del Quest. El jugador y la cámara vuelven a su lugar,
  se recalcula la proyección de la ventana, `InputSwitch` regresa a la entrada de pantalla,
  el botón vuelve a aparecer y el juego regresa a la bienvenida con el aviso (fuera de la RV
  no se puede jugar). Una partida a medias se pierde.
- **Rendimiento:** foveación al máximo (`setFoveation(1)`) y la resolución por defecto del
  visor. Con `?debug=fps`, un contador de cuadros por segundo cuelga de la cámara y se ve
  también dentro de los lentes. La meta es 72 FPS estables.

#### Celular: orientación y campo de visión

- En vertical, el administrador de escenas pausa el juego y muestra dentro de la escena 3D
  un panel "Gira tu celular"; la entrada se cierra con `InputGate` y los controles táctiles
  se ocultan. Al girar a horizontal, el juego sigue donde estaba.
- `scenes/fieldOfView.ts` ajusta el campo de visión vertical de la cámara: con pantallas
  anchas se queda en 60°, y si la ventana es angosta lo amplía (hasta 100°) para que las
  cuatro dianas, el panel y los botones de la bienvenida quepan siempre.
- La página no hace zoom ni scroll: el viewport desactiva el zoom y el canvas usa
  `touch-action: none`.

### Interfaz dentro de la escena 3D

Toda la interfaz (paneles, textos, botones, contador y mira) se dibuja dentro de la escena
3D. El único elemento HTML es el canvas, con dos excepciones que nunca se ven dentro de los
lentes: en celular, el joystick y el botón "Disparar"
([ADR-0017](adr/0017-controles-tactiles-en-html.md)); y el botón "Entrar a realidad
virtual", que se usa antes de ponerse los lentes ([ADR-0018](adr/0018-boton-entrar-rv-en-html.md)).

- **Por qué:** en modo VR el navegador no muestra el HTML que esté encima del canvas. Como la
  interfaz vive en la escena desde la D3, en RV se ve igual sin rehacerla: los textos miden
  entre 0.2 y 0.6 m a 5 m de distancia, de sobra para leerse en los lentes.
- **Cómo:** cada panel es un plano con una `CanvasTexture`, donde se dibujan el fondo y el
  texto (`scenes/ui/TextPanel.ts`). Los botones y las dianas se seleccionan con
  raycasting (`scenes/AimController.ts`), que también coloca la mira donde pega el rayo y la
  escala con la distancia para que se vea siempre del mismo tamaño.
- **Colores y retroalimentación:** la paleta (`scenes/ui/palette.ts`) no tiene rojo. Después
  de cada disparo, la diana correcta brilla en verde durante 1.5 s y el panel dice
  "¡Muy bien!" o "¡Casi! 7 × 8 = 56". La diana elegida nunca se marca. Detalle en
  [ADR-0004](adr/0004-retroalimentacion-positiva.md).

## 5. Diagrama general

```
DISPOSITIVO (Meta Quest · celular · laptop)
┌────────────────────────────────────────────────────┐
│ Entrada: XR / táctil / ratón                       │
│        │                                           │
│ Escenas Three.js ──► Dominio: ejercicios + sesión  │
│                              │                     │
│ Pantalla del investigador    ▼                     │
│ (código del niño, pretest,   Cola local            │
│  postest, hoja de control)   (guarda sin red)      │
└──────────────────────────────┬─────────────────────┘
                               │ HTTPS · sesión del investigador
VERCEL (sirve la aplicación)   │
                               ▼
SUPABASE
┌────────────────────────────────────────────────────┐
│ Autenticación: solo cuenta de investigador         │
│ Reglas de acceso por fila (RLS)                    │
│ PostgreSQL: participants · sessions · responses ·  │
│             assessments · control_sheets           │
└──────────────────────────────┬─────────────────────┘
                               │ exportación CSV
ANÁLISIS (fuera del sistema): comparación de grupos

Fuera de todo sistema: lista código ↔ niño, en papel, con la docente.
```

## 6. Flujo de una sesión

1. El investigador inicia sesión una vez en el dispositivo.
2. Elige el código del niño (por ejemplo `NE03`), la dificultad (grupo de factores) y el
   número de sesión (1, 2 o 3), que fija la lista.
3. El niño juega diez preguntas. Cada respuesta se guarda en la cola local con su tiempo.
4. Al terminar se muestra la pantalla de resultados.
5. La cola se sincroniza con Supabase cuando hay conexión. Cada registro lleva un
   identificador único generado en el dispositivo, así que reenviarlo no lo duplica.

## 7. Modalidades de interacción

| Dispositivo            | Detección                                                                             | Apuntar                                         | Disparar                                      |
| ---------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------- | --------------------------------------------- |
| Meta Quest en RV (D6)  | `navigator.xr.isSessionSupported('immersive-vr')` y botón "Entrar a realidad virtual" | Rayo del control (cualquier mano)               | Gatillo                                       |
| Meta Quest fuera de RV | `immersive-vr` soportado, antes de entrar o al salir                                  | Rayo del control como puntero del navegador     | Gatillo (clic del navegador)                  |
| Celular (D5)           | Pantalla táctil y puntero no preciso                                                  | Joystick de nipplejs (esquina inferior derecha) | Botón "Disparar" (esquina inferior izquierda) |
| Escritorio (D3)        | Por defecto, o pantalla táctil con puntero preciso                                    | Mouse                                           | Clic izquierdo                                |
| Cardboard              | No soportado ([ADR-0019](adr/0019-cardboard.md), propuesto)                           | Mirada                                          | Botón del visor                               |

## 8. Pendientes que afectan la arquitectura

- Cardboard: investigado; la recomendación es no usarlo en el estudio ([ADR-0019](adr/0019-cardboard.md)).
- Captura de pretest y postest: pantalla en la app o archivo que se importa.
- Si se registra un cuestionario de caritas (Smileyometer) para la parte cualitativa.

## Referencias

- Martin, R. C. (2017). _Clean Architecture: A Craftsman's Guide to Software Structure and Design_. Prentice Hall.

# Arquitectura del sistema

## 1. Qué hace el sistema

Un entorno de realidad virtual donde un niño de tercer grado practica las tablas de
multiplicar del 2 al 10, en tres dificultades (Fácil: 2-5-10, Intermedio: 3-4 y Avanzado: 6-7-8-9; ver
[ADR-0016](adr/0016-grupos-de-factores.md)). En cada pregunta ve la operación en un panel flotante y cuatro dianas
con posibles resultados; apunta y dispara a la que considera correcta. Una sesión tiene diez
preguntas. Cada respuesta se registra con su tiempo para el estudio experimental.

El niño juega en primera persona: no hay personaje visible, solo la mira con la que apunta.
Al disparar sale una flecha que vuela hasta la diana; el arco no se dibuja.

Después del backend se construyen una plataforma web para docentes, con la misma base de
datos ([ADR-0027](adr/0027-plataforma-para-docentes.md)), y una modalidad para celular en un
visor tipo Cardboard ([ADR-0028](adr/0028-visor-cardboard.md)). El estudio con niños se hace
solo con Meta Quest.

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
│ Welcome · Session · Tutorial · Game · Results            │
├──────────────────────────────────────────────────────────┤
│ ENTRADA       AUDIO          CONFIGURACIÓN               │
│ src/input/    src/audio/     src/settings/               │
│ Mouse · Touch AudioEngine    settings · SettingsStore    │
│ · XRInput     · música       (localStorage)              │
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
entrada, nunca de un dispositivo concreto; `main.ts` elige la implementación. Del audio, las
escenas solo conocen la interfaz `SoundEffects`; `src/audio/` no conoce las escenas. La
configuración (`src/settings/`) no depende de nadie; `main.ts` la aplica al audio y a la
entrada, y las escenas la leen y cambian con `SettingsAccess`. `core/` no la usa.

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
  usan un reloj falso.
- **Estados de la sesión** ([ADR-0023](adr/0023-salir-de-la-sesion.md)): en curso, completa
  (al responder la décima) o incompleta. `endSessionEarly` la deja incompleta, con sus
  respuestas, la pregunta en la que se quedó (`stoppedAtQuestion`) y el motivo
  (`endReason`): `quit` (salió desde la pausa), `leftVr` (salió de la RV), `modeChange`
  (cambió el modo de tiro) o `timeUp` (se acabaron los 10 minutos de juego). `pauseQuestionTimer` y
  `resumeQuestionTimer` sacan del tiempo de respuesta el tiempo con la confirmación de salir
  abierta. Una sesión terminada (completa o incompleta) rechaza respuestas.
- **Límite de tiempo** ([ADR-0026](adr/0026-limite-de-tiempo-invisible.md)): `playTime.ts`
  cuenta el tiempo de juego activo con un reloj inyectado. Empieza con la primera pregunta
  (`startPlayTimer`), no cuenta las pausas (`pausePlayTimer` y `resumePlayTimer`, en los
  mismos momentos que el cronómetro de la pregunta) y `shouldStopForTime` dice si hay que
  detenerse: nunca mientras una respuesta va en camino (flecha en vuelo o
  retroalimentación). El límite es `SESSION_TIME_LIMIT_MS` (10 minutos);
  `timeLimitFromSeconds` lee `?limite=<segundos>` y usa el real si el valor no es válido.
- **Modo de tiro y tiros fallidos** ([ADR-0025](adr/0025-arco-inmersivo.md)): la sesión guarda
  su modo (`immersive` o `simple`) al crearse y lo conserva. `recordMiss` cuenta una flecha que
  no pegó en ninguna diana sin responder ni detener el cronómetro; la siguiente respuesta
  guarda cuántas hubo (`missedShots`).
- ESLint impide que `core/` importe Three.js u otras capas, o use `window`, `document`,
  `navigator` o `localStorage`.

### Administrador de escenas

`scenes/SceneManager.ts` muestra una escena a la vez (bienvenida, sesión, juego, resultados) y la
dibuja en cada cuadro del bucle `renderer.setAnimationLoop`, el que exige WebXR.

- Un cambio de escena se pide con `show()` y se aplica en un cuadro posterior, nunca dentro
  de un manejador de entrada. Con un `Fader` hay un fundido corto: se cubre la vista
  (0.18 s), se cambia la escena y se descubre (0.28 s); mientras se cubre no se aceptan
  disparos. El fundido (`scenes/ScreenFade.ts`) es una esfera pequeña de color claro colgada de
  la cámara: en RV cubre los dos ojos por igual y nada se mueve, para no marear.
- Al salir de una escena se liberan sus geometrías, materiales, texturas y luces, y la
  escena cancela sus suscripciones a la entrada.
- `scenes/flow.ts` define el orden de las pantallas: bienvenida ("Iniciar"), oferta del
  tutorial ([ADR-0024](adr/0024-configuracion-y-tutorial.md)), dificultad
  (`DifficultyScene`: "Fácil", "Intermedio" o "Avanzado", o "Volver"), sesión ("Sesión 1",
  "Sesión 2" o "Sesión 3", o "Volver" a la dificultad), juego y resultados ("Jugar de nuevo"
  regresa a la dificultad, sin volver a ofrecer el tutorial). En el Quest, el botón "Entrar
  a realidad virtual" hace de "Iniciar": al entrar a la RV la bienvenida pasa sola a la
  oferta del tutorial, y dentro de la RV la oferta (con el título arriba) es la primera
  pantalla: "Volver" desde la dificultad y "Terminar sesión" en la pausa llevan ahí. Fuera de
  la RV, "Volver" y "Terminar sesión" regresan a la bienvenida. Cada sesión que termina,
  completa o incompleta, se entrega a `onSessionEnd` (con `?debug=session` se muestra en la
  consola; el guardado llega en D7). Cada escena solo conoce sus propias acciones (por ejemplo, `onChooseSession` o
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
  En cada cuadro el administrador le pasa al escenario el tiempo (`Backdrop.update`) para
  mover sus partes vivas.

### Escenario

`scenes/environment/` construye un escenario de fantasía low-poly con código, sin modelos
descargados ([ADR-0021](adr/0021-escenario-procedural.md)). Un archivo por pieza:

| Archivo           | Pieza                 | Cómo se construye                                                                                                                                                                             |
| ----------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sky.ts`          | Cielo                 | Complemento `Sky` de three.js (sol, turbidez, rayleigh); sus nubes de shader están apagadas.                                                                                                  |
| `lighting.ts`     | Luces                 | Luz hemisférica y una direccional alineada con el sol del cielo. Sin sombras.                                                                                                                 |
| `terrain.ts`      | Terreno               | Terrazas de pasto sobre muros de roca (escalones de 4 m), cortadas de un relieve de `ImprovedNoise`. Plano a 0 en el área de juego; detrás del mirador baja a un valle con el hueco del lago. |
| `mountains.ts`    | Montañas              | Anillo de conos irregulares con nieve en la punta, unidos en una malla.                                                                                                                       |
| `trees.ts`        | Árboles               | Tres variantes (pino, árbol redondo, pino alto), cada una un `InstancedMesh`.                                                                                                                 |
| `forest.ts`       | Bosque                | Junta los árboles de antes, los de otoño y los del valle, y cuida que ninguna copa se encime con otra.                                                                                        |
| `lookout.ts`      | Mirador               | Barandal bajo de piedra en arco a 8.2 m, al frente, con flores blancas, amarillas y lavanda; siempre se ve por debajo de las dianas.                                                          |
| `lake.ts`         | Valle y lago          | Agua que refleja el cielo (shader: más clara mientras más de lado se ve, con un brillo muy suave que se mueve lento), orilla de arena y rocas y matorrales en la bajada del mirador.          |
| `props.ts`        | Rocas, flores y pasto | Un `InstancedMesh` por tipo, con tono o color por copia.                                                                                                                                      |
| `castle.ts`       | Castillo              | Muros con almenas, cuatro torres, torre de entrada, torre del homenaje, foso, puente levadizo bajado con dos cadenas, luz cálida en la puerta y estandartes azules y dorados. Tres mallas.    |
| `stairs.ts`       | Escaleras y portal    | Escalones de piedra que suben y bajan las terrazas de la derecha y terminan en un arco con un brillo azul y dorado que gira (shader).                                                         |
| `statues.ts`      | Estatuas guardianas   | Dos lanceros de piedra (unos 19 m) sobre agujas de roca, al frente del otro lado del lago (100 m, ±21.8°); vistos desde los ojos se asoman junto al panel, encima del brillo de las dianas.   |
| `tower.ts`        | Torre de mago         | Torre alta y esbelta de piedra con balcón, techo cónico morado y una ventana con luz cálida tenue, a la derecha (56°, 96 m), sobre la falda de la montaña.                                    |
| `autumnTrees.ts`  | Árboles de otoño      | Copa ancha amarilla o naranja, a los lados y atrás, en un `InstancedMesh` con color por copia y su propia semilla. En el valle, otro con ocres apagados alrededor del lago.                   |
| `bigWaterfall.ts` | Cascada grande        | Un risco de roca al pie de las montañas, atrás a la derecha, con una cascada de 40 m y un estanque con espuma.                                                                                |
| `huts.ts`         | Chozas                | Cuatro chozas con techo de tejas moradas o azules; cada una busca suelo plano cerca de su ángulo. Humo de chimenea animado (`InstancedMesh`).                                                 |
| `bridge.ts`       | Puente                | Puente de piedra con muretes, dos pilares y un arco, entre dos terrazas detrás a la izquierda.                                                                                                |
| `islands.ts`      | Islas flotantes       | Conos de roca invertidos con pasto y árboles encima, en una malla. Dos a los lados y atrás, y dos más altas en las esquinas del frente (±42°), cada una con su cascada pequeña.               |
| `clouds.ts`       | Nubes                 | Grupos de icosaedros aplanados, unidos en una malla. La capa gira despacio de ida y vuelta sin llegar al frente.                                                                              |
| `pathMesh.ts`     | Camino                | Franja de tierra del lado del jugador hasta la puerta del castillo, con piedras en las orillas (`InstancedMesh`).                                                                             |
| `shadows.ts`      | Sombras falsas        | Discos oscuros y difuminados bajo árboles, rocas y dianas, en un `InstancedMesh` por grupo.                                                                                                   |
| `waterfall.ts`    | Cascada               | Plano con una textura de franjas que se desplaza (en una sola pasada); cae de una isla y se desvanece a medio camino.                                                                         |
| `dragon.ts`       | Dragón                | Cuerpo, cabeza y cola unidos, y dos alas que aletean. Vuela según `dragonFlight.ts`.                                                                                                          |
| `parts.ts`        | Bandera `?ocultar=`   | Lee qué piezas apagar (terreno, escaleras, castillo, estatuas, arboles, cascada, chozas, puente, mirador, lago, torre, islas), para medir su costo.                                           |
| `index.ts`        | Todo                  | `createEnvironment()` arma las piezas con una semilla fija y devuelve el `Backdrop`.                                                                                                          |

- **Funciones puras:** `layout.ts` define las zonas despejadas (el lugar del jugador, el área
  con el panel y las dianas, y una cuña de 40° al frente donde no va nada alto) y reparte
  posiciones con semilla. `terrain.ts` expone `terrainHeight(x, z)` y `groundHeight(x, z)`
  (la altura exacta de la malla, para que el camino y las sombras no queden tapados).
  `path.ts` traza el camino, `motion.ts` da el giro de las nubes, el degradado por altura y la
  bruma azulada de las montañas, y `dragonFlight.ts` dice cuándo y por dónde vuela el dragón:
  en todas las pantallas da una vuelta completa alrededor del jugador (unos 40 s) a 185 m,
  más lejos que las montañas (hasta 160 m) y más alto que sus picos (hasta 64 m): a 80 m
  detrás y a 118 m enfrente, para pasar por encima del panel. Luego desaparece 55 s y vuelve
  a dar otra vuelta en sentido contrario; la primera es a los 20 s. Aparece y desaparece
  detrás del jugador con un desvanecido de 3 s. La niebla no lo afecta (a esa distancia lo
  borraría) y la cámara ve hasta 300 m. Todas tienen pruebas.
- **Reloj del escenario:** las partes vivas siguen un reloj propio (`steadyClock` en
  `motion.ts`) que suma el tiempo de cada cuadro, nunca hacia atrás y como mucho 0.1 s por
  cuadro. Si el reloj de los cuadros salta (por ejemplo al pasar al reloj de los lentes), el
  dragón no aparece de golpe a mitad de una vuelta.
- **Partes vivas:** el pasto se mueve con el viento en el shader de sus copias (un material
  propio con `onBeforeCompile`); la cascada desplaza su textura; las nubes y el dragón son las
  únicas piezas que actualizan sus matrices.
- **Color por altura:** el terreno es más claro en las crestas y más oscuro en los valles, y
  las montañas lejanas se mezclan con un azul de bruma.
- **Camino sin mover lo demás:** los árboles y detalles que caen sobre el camino, sobre un
  muro de roca o sobre una de las piezas grandes (escaleras, estatuas, cascada, chozas,
  puente, mirador, lago, torre) se quitan después de colocarlos (`instances.ts`), así el
  resto del escenario conserva sus lugares. Las piezas nuevas no usan la semilla común.
- **Árboles sin encimarse:** cada tipo de árbol declara el radio de su copa. De los árboles de
  antes se quita el que tocaría la copa de uno anterior; los de otoño y los del valle solo se
  colocan donde caben (`scatter` acepta una separación mínima). Una prueba revisa todos los
  pares.
- **Terrazas** (D6E): `terrainHeight` corta un relieve suave en escalones de 4 m con muros
  empinados (`terrace`); las caras empinadas se pintan de roca. El castillo queda sobre una
  terraza plana (radio 26 m) y el camino es una calzada a la altura de la terraza del
  jugador y del castillo, sin muros. Al frente (cuña de unos 40°) el suelo baja y el pasto
  es de un tono seco y suave, para que el verde de acierto destaque. La malla tiene 135
  divisiones por lado (número impar, para que el jugador quede en medio de una celda).
- **Mirador y valle** (D6E, parche 1): la terraza del jugador termina al frente en un
  barandal a 8.2 m, tan bajo (0.45 m) que desde los ojos siempre se ve por debajo de las
  dianas; más lejos ya no cabría. Detrás, el suelo baja una terraza (4 m) en una bajada de
  roca suavizada con rocas y matorrales, también por debajo de las dianas, hasta un valle
  con el lago (elipse de 52 × 32 m a unos 60 m). `layout.ts` define el mirador, el lago y la
  forma del valle; `sightElevation` y `TARGETS_BOTTOM_DEG` dicen si algo se ve por debajo de
  las dianas. Las flechas que fallan siguen el suelo real y caen al valle en lugar de quedar
  flotando (`simulateFlight` recibe la altura del terreno).
- **Nada detrás de las dianas:** el castillo está a unos 46° del frente. Las estatuas están
  enfrente, pero sobre agujas de roca: vistas desde los ojos aparecen entre el borde del
  panel y la diana de la orilla, por encima del brillo. Las pruebas revisan con la geometría
  real que el castillo y las estatuas nunca queden detrás de una diana ni de su brillo, que el
  mirador y la bajada se vean por debajo de las dianas y que las islas del frente queden a los
  lados o por encima del panel y las dianas. Lo que se ve detrás de las dianas (el valle, el
  lago, el bosque en ocres y las agujas) es tranquilo y de tonos apagados. El dragón vuela
  lejos y por encima de todas las piezas, también de la torre y las islas (con prueba).
- **Bandera `?ocultar=`:** apaga piezas en esa carga de la página, por ejemplo
  `?ocultar=estatuas,chozas`. `terreno` deja el relieve suave de antes (sin terrazas); `lago`
  quita el agua, la bajada, el bosque del valle y la forma del valle; `islas` quita las dos
  islas del frente y sus cascadas; las demás quitan su pieza.
- **Rendimiento:** un solo material para casi todo (`lowPoly.ts`, Lambert con caras planas y
  color por vértice), `InstancedMesh` para lo que se repite y geometrías unidas para lo
  estático. Las matrices de lo fijo se calculan una vez y no se actualizan cada cuadro.
  Las hojas de agua se dibujan en una sola pasada. Medido en escritorio después del parche 1
  de la D6E: 37 draw calls y unos 87 mil triángulos en la bienvenida, 45 y unos 87 mil en el
  juego (después de la D6E eran 29 y 37, con unos 81 mil). Mirando alrededor en RV, la peor
  dirección queda en unos 36 y 87 mil por ojo, y en el juego con el arco y las manos en unos
  44 a 47 (presupuesto: menos de 100 y menos de 150 mil).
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
  no se puede jugar). Si había una partida a medias, la sesión queda incompleta con sus
  respuestas.
- **Rendimiento:** foveación al máximo (`setFoveation(1)`) y la resolución por defecto del
  visor. Con `?debug=fps`, un contador de cuadros por segundo cuelga de la cámara y se ve
  también dentro de los lentes. La meta es 72 FPS estables.

#### Arco inmersivo (RV)

En RV hay dos modos de tiro ([ADR-0025](adr/0025-arco-inmersivo.md)): **inmersivo** (por
defecto) y **simple** (el rayo y el gatillo de siempre). La sesión toma el modo al empezar
(`SceneContext.shootingMode`): inmersivo solo si se está en RV y la configuración lo pide.

- **Manos:** `XRInput` también implementa `VrHands`: da el control de cada mano, si su gatillo
  (o el pellizco con las manos) está apretado, su vibración y si se ven los rayos. Con
  "Mano en RV: Derecha" el arco va en la izquierda y la derecha jala la cuerda; al revés con
  "Izquierda".
- **El arco** (`bow/BowModel.ts`): geometrías de Three.js en estilo low-poly, colgado del
  control de la mano del arco. La cuerda se dobla hasta la mano que jala y una flecha se
  coloca en ella.
- **Tensar** (`bow/bowMechanics.ts`, funciones puras): con el gatillo apretado cerca de la
  cuerda, la mano la toma; el tensado es lo que la mano se aleja hacia atrás (hasta 42 cm).
  Al soltar sale la flecha si el tensado pasó el mínimo (25 %); si no, vuelve a su lugar. La
  velocidad va de 8 a 18 m/s y la vibración crece con el tensado, con un pulso al soltar.
- **Vuelo** (`bow/ballistics.ts`, funciones puras): la flecha sale en la dirección del arco y
  cae con gravedad. Al soltar se calcula dónde termina: una diana (o a menos de 25 cm de su
  borde: puntería asistida), el botón "Pausa" (útil con las manos) o "Omitir" en el tutorial,
  o el pasto. El
  dibujo del vuelo se curva al final para quedar clavado en la diana.
- **Guía** (`bow/BowRig.ts`): mientras se tensa, una línea blanca tenue dibuja la curva y un
  punto pequeño marca su final; se detiene antes de la diana para no tapar el número.
- **Manos** (`bow/Glove.ts`): las dos manos se ven como guantes low-poly cafés con puño
  dorado. La del arco siempre lo sostiene por el mango (debajo de la flecha) y no lo suelta.
  La otra sigue a su control, abierta; al tomar la cuerda se cierra en pinza sobre el punto
  de la cuerda, la acompaña al tensar y se abre al soltar. El guante se refleja según "Mano
  en RV". Se ocultan con el arco (menús, pausa, "¡Tiempo!"). La mecánica de tiro no cambia.
- **En el juego:** durante las preguntas el rayo y la mira se ocultan y el arco responde: una
  diana responde en el momento de soltar; el pasto es un tiro fallido (`recordMiss`), la
  flecha desaparece y sigue la misma pregunta.
- **Pausa en inmersivo:** el botón A del control derecho abre la pausa y cierra el menú que
  esté abierto (`XRInput.onPauseButton`; lo lee en cada cuadro porque no tiene eventos). B, X,
  Y, el gatillo (que tensa la cuerda) y el botón del sistema no pausan. El botón "Pausa" de la
  escena dice "o botón A" y, sin controles (con las manos), se abre disparándole.
  Con un menú abierto (pausa, configuración o "¿Quieres terminar?") el arco y la flecha
  tensada se ocultan y aparece el rayo para elegir; al cerrarlo vuelve el arco. El
  cronómetro se pausa igual que en el modo simple.
- **Escritorio y celular** siempre usan el modo simple.

#### Celular: orientación y campo de visión

- En vertical, el administrador de escenas pausa el juego y muestra dentro de la escena 3D
  un panel "Gira tu celular"; la entrada se cierra con `InputGate` y los controles táctiles
  se ocultan. Al girar a horizontal, el juego sigue donde estaba.
- `scenes/fieldOfView.ts` ajusta el campo de visión vertical de la cámara: con pantallas
  anchas se queda en 60°, y si la ventana es angosta lo amplía (hasta 100°) para que las
  cuatro dianas, el panel y los botones de la bienvenida quepan siempre.
- La página no hace zoom ni scroll: el viewport desactiva el zoom y el canvas usa
  `touch-action: none`.
- El tamaño de dibujo sigue al canvas tal como está en la página (`scenes/canvasSize.ts`) y
  se revisa en cada cuadro: justo después de girar el celular, el evento de cambio de
  tamaño puede traer todavía el tamaño anterior, y así la escena nunca se queda estirada.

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
- **Animaciones:** paneles y botones aparecen con un pequeño crecimiento (`ui/PopIn.ts`,
  `ui/Button.ts`), y en cada pregunta las dianas aparecen una tras otra. Botones y dianas
  crecen y se aclaran de forma suave cuando la mira está encima, igual con mouse, joystick o
  control de RV. Las curvas de movimiento son funciones puras con pruebas (`ui/motion.ts`).
- **Flecha:** al disparar sale una flecha (`objects/Arrow.ts`) del arco (debajo y a la
  derecha de la vista) o del control en RV, y llega a la diana en menos de medio segundo con
  un arco suave (`objects/arrowFlight.ts`). El tiempo de respuesta se mide al disparar; la
  retroalimentación empieza cuando llega la flecha.
- **Acierto:** la diana da un salto y salen pedazos de confeti de colores, sin rojo
  (`objects/Confetti.ts`, un solo `InstancedMesh`). Al fallar no hay animación negativa.
- **Aparición y cronómetro:** en cada pregunta las cuatro dianas aparecen una tras otra
  (`scenes/questionTiming.ts`). El cronómetro empieza y las dianas aceptan disparos solo
  cuando la última terminó de aparecer (unos 0.5 s), así la animación no cuenta como tiempo
  de respuesta.
- **Pausa** ([ADR-0023](adr/0023-salir-de-la-sesion.md)): un botón "Pausa" arriba a la
  derecha del panel, lejos de las dianas, abre delante del juego "Seguir jugando",
  "Configuración" y "Terminar sesión"; esta última pregunta "¿Quieres terminar?" con
  "Sí, salir" y "No, seguir". Mientras hay un menú abierto se pausan el cronómetro de la
  pregunta y el reloj de la sesión, y las
  dianas no aceptan disparos; si se pulsa mientras vuela la flecha o dura la
  retroalimentación, el menú aparece con la siguiente pregunta. Si en la configuración de la
  pausa se cambia "Tiro en RV", aparece "Para cambiar de modo, la sesión va a terminar." con
  "Terminar y cambiar" (la sesión queda incompleta con motivo `modeChange`, se guarda el modo
  nuevo y se vuelve a la bienvenida) y "Cancelar" (el modo no cambia y se vuelve a la
  configuración). `SettingsMenu` recibe para eso una función que puede detener un cambio
  antes de guardarlo. Desde la bienvenida se cambia sin aviso. Los menús (`ui/OverlayMenu.ts`,
  `ui/SettingsMenu.ts`) se dibujan encima de la escena (`ui/layering.ts`) y no mueven la
  cámara.
- **"¡Tiempo!"** ([ADR-0026](adr/0026-limite-de-tiempo-invisible.md)): `GameScene` lleva el
  reloj de la sesión y nunca lo muestra (solo con `?debug=session`, arriba a la izquierda,
  para pruebas). Al acabarse, si la pregunta espera un tiro, se detiene ya; si una flecha
  vuela o se ve la retroalimentación, se detiene al terminar eso. Aparece "¡Tiempo!" dorado
  en grande frente al jugador (`ui/TimeUpBanner.ts`, encima de todo), entra creciendo y
  rebotando (`ui/bounce.ts`, funciones puras con pruebas), suena el silbato (`whistle`) y a
  los 2 s siguen los resultados de siempre. Mientras tanto, las dianas, el arco y el botón
  de pausa no responden.
- **Resultados:** "¡Buen trabajo!" y los aciertos: "Aciertos: N de 10" en una sesión
  completa y "Aciertos: N" en una detenida por tiempo. Con "Mostrar tiempo de la sesión"
  encendida, debajo dice "Tiempo: m:ss": el tiempo de juego que `GameScene` toma de
  `playTime` al terminar la sesión y pasa a `ResultsScene` (`onFinish(session, playedMs)`).
  Los textos son funciones puras con pruebas (`resultsText.ts`).
- **Bienvenida:** el título "Arquería de multiplicaciones" va en un arco suave, en dorado con
  contorno oscuro (`ui/ArcText.ts`). Un brillo dorado lo recorre cada 4.5 s (efecto de
  shader, sin redibujar la textura) y flota despacio; el arco, el brillo y la flotación son
  funciones puras con pruebas (`ui/titleMotion.ts`). Debajo, "¡Prepara tu arco!" (o el
  aviso de RV, en dos líneas) va sin panel, también con `ArcText`: el mismo dorado, el mismo
  brillo y la misma flotación, en un arco más suave para que se lea bien. Más abajo, un
  botón "Iniciar". El engrane abre la configuración (`ui/GearSettings.ts`, el mismo engrane
  y menú en la bienvenida y en la dificultad).
- **Dificultad** (`DifficultyScene`): "Elige la dificultad" en el mismo dorado en arco,
  botones que solo dicen "Fácil", "Intermedio" y "Avanzado" (las tablas aparecen abajo, con
  una transición suave, solo mientras la mira está encima), "Volver" arriba a la izquierda
  y el engrane arriba a la derecha.
- **Tutorial** ([ADR-0024](adr/0024-configuracion-y-tutorial.md)): `TutorialScene` ofrece
  "¿Quieres ver cómo se juega?", bajo el título, justo después de la bienvenida y antes de
  la dificultad. No depende de la dificultad (usa sus propias multiplicaciones). Al terminar
  o al omitirlo se pasa a la dificultad. Si se elige, enseña a mover la mira
  (texto según la entrada en uso: `SceneContext.modality`), a disparar y dos multiplicaciones
  de práctica con la retroalimentación de siempre; en modo inmersivo enseña el arco (tomar la
  cuerda, jalar, mirar la línea y soltar) y las prácticas se tiran con el arco; en la oferta
  y en "¡Listo!" el arco se oculta y vuelve el rayo, como en los menús del juego.
  "Omitir" siempre está visible. Los pasos
  son una máquina de estados pura (`tutorial/tutorialSteps.ts`); la práctica nunca toca la
  sesión ni mide tiempo.

### Configuración

`src/settings/` guarda las opciones del jugador en el dispositivo
([ADR-0024](adr/0024-configuracion-y-tutorial.md)):

- `settings.ts`: el tipo `Settings` (volúmenes de 0 a 10 y silencio por canal, mano principal
  en RV, tiro en RV inmersivo o simple, velocidad de la mira en celular, mostrar FPS y
  mostrar el tiempo de la sesión en los resultados), los
  valores por defecto y
  `validateSettings`, que convierte cualquier dato guardado en opciones válidas.
- `SettingsStore.ts`: lee y escribe en `localStorage` dentro de `try/catch` y avisa a quien
  esté suscrito. Si el almacenamiento falla, sigue con los valores en memoria.
- `main.ts` aplica cada cambio al momento: volúmenes al `AudioEngine`, la mano a `XRInput`
  (`setMainHand`), la velocidad a `TouchInput` (`setSpeed`) y el contador de FPS.
- Nada del estudio (preguntas, listas, retroalimentación) es configurable.

### Audio

`src/audio/` genera todo el sonido con la Web Audio API, sin archivos
([ADR-0022](adr/0022-audio-generado-con-codigo.md)):

- `AudioEngine.ts` crea el contexto de audio con el primer toque, clic o tecla (o al entrar a
  la RV), tiene tres volúmenes (general, música y efectos) que maneja la configuración, mezcla
  cada canal para que la música quede por debajo de los efectos y se pausa cuando la pestaña
  se oculta.
- `effects.ts` arma cada efecto con osciladores y ruido (`synth.ts`): disparo, impacto,
  acierto, "¡Casi!" (suave y neutral), clic, hover discreto y cambio de pantalla.
- `musicScore.ts` tiene el tema medieval en re dórico (datos y funciones puras con pruebas) y
  `MusicPlayer.ts` programa sus notas por adelantado en el reloj de audio.
- `ambience.ts` hace el sonido del mundo, por debajo de la música y por el mismo canal (le
  aplican el volumen y el silencio de "Música"): agua corriendo (ruido filtrado con una
  subida y bajada lenta) que sale de la cascada grande con sonido posicional (`PannerNode`,
  HRTF) y, más bajito, de las cascadas de las islas; y cantos cortos de pájaros cada 4 a 12 s
  desde direcciones lejanas al azar. `main.ts` mueve al oyente con la cámara en cada cuadro.
  Suena en todas las escenas, también en la pausa, y se calla con la pestaña oculta.
  `?ambiente=0` lo apaga para probar. Los intervalos, direcciones y cantos son funciones puras
  con pruebas.
- Las escenas suenan a través de `SoundEffects`: `AimController` toca el hover y el clic de
  los botones, `GameScene` el disparo, el impacto y el sonido de la respuesta, y el
  administrador de escenas el cambio de pantalla.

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
4. Al terminar se muestra la pantalla de resultados. Si sale antes con "Pausa" y
   "Terminar sesión", la sesión queda incompleta con sus respuestas y se regresa a la
   bienvenida.
5. La cola se sincroniza con Supabase cuando hay conexión. Cada registro lleva un
   identificador único generado en el dispositivo, así que reenviarlo no lo duplica.

## 7. Modalidades de interacción

| Dispositivo            | Detección                                                                             | Apuntar                                          | Disparar                                      |
| ---------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------ | --------------------------------------------- |
| Meta Quest en RV (D6)  | `navigator.xr.isSessionSupported('immersive-vr')` y botón "Entrar a realidad virtual" | Rayo del control (cualquier mano)                | Gatillo                                       |
| Meta Quest fuera de RV | `immersive-vr` soportado, antes de entrar o al salir                                  | No se juega: solo el aviso para entrar a la RV   | —                                             |
| Celular (D5)           | Pantalla táctil y puntero no preciso                                                  | Joystick de nipplejs (esquina inferior derecha)  | Botón "Disparar" (esquina inferior izquierda) |
| Escritorio (D3)        | Por defecto, o pantalla táctil con puntero preciso                                    | Mouse                                            | Clic izquierdo                                |
| Cardboard (D8B)        | Por definir en su fase ([ADR-0028](adr/0028-visor-cardboard.md))                      | Con la cabeza (rayo desde el centro de la vista) | Botón del visor                               |

## 8. Pendientes que afectan la arquitectura

- Cardboard (D8B): WebXR en Android; en iPhone, Safari no tiene WebXR y puede hacer falta una
  vista estereoscópica propia ([ADR-0028](adr/0028-visor-cardboard.md)).
- Plataforma para docentes (D9): consultas por código, sesión y nivel, y captura de pretest,
  postest y grupo de control ([ADR-0027](adr/0027-plataforma-para-docentes.md)).
- Si se registra un cuestionario de caritas (Smileyometer) para la parte cualitativa.

## Referencias

- Martin, R. C. (2017). _Clean Architecture: A Craftsman's Guide to Software Structure and Design_. Prentice Hall.

# aarsystem-v1

[![CI](https://github.com/Mike-Code-ops/aarsystem-v1/actions/workflows/ci.yml/badge.svg)](https://github.com/Mike-Code-ops/aarsystem-v1/actions/workflows/ci.yml)

Prototipo de entorno de realidad virtual para practicar multiplicación con alumnos de tercer
grado de primaria. Es parte de una tesis de maestría.

El juego es de tiro con arco: el niño ve una multiplicación en un panel flotante y dispara a
la diana que tiene el resultado correcto. Funciona en Meta Quest (WebXR), en celular
(joystick táctil) y en escritorio (teclado y mouse).

Estado: en desarrollo. Ya se puede jugar, en un escenario de fantasía low-poly, en
escritorio (mouse), en celular (joystick y botón "Disparar", en horizontal) y en los lentes
Meta Quest (realidad virtual: por defecto se sostiene un arco con una mano y se tensa la
cuerda con la otra, con una guía de puntería y flechas que caen por gravedad; también hay un
modo simple que apunta con el rayo del control): se elige una
dificultad (Fácil: tablas del 2, 5 y 10; Intermedio: del 3 y 4; Avanzado: del 6, 7, 8 y 9) y
una sesión (1, 2 o 3), y se responde la lista fija de diez multiplicaciones de esa sesión,
con retroalimentación positiva después de cada disparo. Al disparar vuela una flecha y al
acertar sale confeti. Después de la bienvenida se ofrece un tutorial opcional, un menú de pausa
(seguir, configuración o terminar la sesión) y un menú de configuración (volúmenes, mano
principal en RV, modo de tiro en RV, velocidad de la mira en celular y FPS) que se recuerda en el dispositivo. El escenario
está vivo (viento, cascadas, nubes y un dragón a lo lejos), con un mirador que da a un valle
con un lago, terrazas de roca, un castillo con puente levadizo, estatuas de lanceros, una torre
de mago, islas flotantes, árboles de otoño, chozas y un portal. En RV con el arco se ven las dos
manos. Hay música, efectos y sonido ambiente (agua y pájaros) generados con código. El juego elige solo la entrada según el dispositivo; en los lentes
solo se juega dentro de la realidad virtual.

Versión en línea: se publicará en Vercel al final del desarrollo. Mientras tanto, el
proyecto se corre en local.

## Stack

- TypeScript y Three.js, con WebXR para el modo inmersivo
- Vite para desarrollo y compilación
- nipplejs para el joystick táctil
- Supabase como backend (base de datos y autenticación)
- Vercel como hosting y GitHub Actions como CI

## Cómo correrlo

Requiere Node.js 24, definido en `.nvmrc` (con nvm basta `nvm use`).

```bash
npm install
npm run dev
```

Abre la URL que muestra la terminal (por defecto `http://localhost:5173`).

Para jugar en un celular conectado a la misma red Wi-Fi, corre `npm run dev -- --host` y
abre en el celular la dirección **Network** que muestra la terminal. Los pasos completos
están en [docs/pruebas.md](docs/pruebas.md). Para probar los controles táctiles en la
computadora, agrega `?input=touch` a la URL.

Para jugar en el **Meta Quest**, que necesita HTTPS para la realidad virtual, corre
`npm run dev:https -- --host` y abre en el navegador del Quest la dirección **Network**, que
empieza con `https://`. La primera vez hay que aceptar el aviso de sitio no seguro (el
certificado es local). Luego pulsa "Entrar a realidad virtual". Con `?debug=fps` en la URL
se ve un contador de cuadros por segundo.

Cada sesión termina sola a los 10 minutos de juego, con un reloj que no se ve. Para
probarlo sin esperar, agrega `?limite=<segundos>` a la URL (por ejemplo `?limite=30`); con
`?debug=session` se ve el tiempo restante y cada sesión aparece en la consola al terminar.
Para medir cuánto cuesta cada pieza del escenario, `?ocultar=estatuas,chozas` (u otros
nombres: terreno, escaleras, castillo, arboles, cascada, puente, mirador, lago, torre, islas)
las apaga en esa carga. `?ambiente=0` calla el agua y los pájaros.

## Scripts disponibles

| Comando                | Qué hace                                                       |
| ---------------------- | -------------------------------------------------------------- |
| `npm run dev`          | Servidor de desarrollo con recarga automática.                 |
| `npm run dev:https`    | Igual, pero con HTTPS y un certificado local (para el Quest).  |
| `npm run build`        | Revisa los tipos y compila la versión de producción a `dist/`. |
| `npm run preview`      | Sirve la versión compilada para revisarla localmente.          |
| `npm run typecheck`    | Revisa los tipos de TypeScript sin compilar.                   |
| `npm run lint`         | Busca errores comunes con ESLint.                              |
| `npm run format`       | Da formato a todo el repositorio con Prettier.                 |
| `npm run format:check` | Comprueba el formato sin cambiar archivos.                     |
| `npm run test`         | Corre las pruebas con Vitest.                                  |

Antes de cada commit deben pasar `typecheck`, `lint`, `format:check`, `test` y `build`.
El detalle está en [docs/pruebas.md](docs/pruebas.md).

## Estructura

```
src/
├─ core/                 dominio, sin Three.js ni navegador
│  ├─ types.ts           Exercise, ExerciseList, SessionState, AnswerRecord
│  ├─ factorSets.ts      dificultades: Fácil (2-5-10), Intermedio (3-4), Avanzado (6-7-8-9)
│  ├─ exerciseLists.ts   listas fijas de ejercicios, tres por dificultad (datos)
│  ├─ listGenerator.ts   genera la lista de la sesión 1 con semilla
│  ├─ laterSessionGenerator.ts  genera las listas de las sesiones 2 y 3
│  ├─ listRules.ts       reglas de cada lista y distractores cercanos
│  ├─ sessionRules.ts    reglas entre las tres sesiones de una dificultad
│  ├─ random.ts          azar con semilla
│  ├─ session.ts         sesión de diez preguntas: tiempos, estado, salir antes y pausa
│  └─ *.test.ts          pruebas unitarias
├─ input/                entrada
│  ├─ types.ts           interfaz común de apuntar y disparar
│  ├─ modality.ts        detecta realidad virtual y elige mouse o táctil
│  ├─ MouseInput.ts      implementación con mouse
│  ├─ TouchInput.ts      joystick (nipplejs) y botón "Disparar" en celular
│  ├─ aimMotion.ts       movimiento de la mira con el joystick
│  ├─ XRInput.ts         controles del Quest dentro de la realidad virtual
│  ├─ controllerRay.ts   rayo a partir de la pose del control
│  ├─ InputSwitch.ts     cambia entre la entrada de pantalla y la de RV
│  └─ InputGate.ts       pausa la entrada (celular en vertical)
├─ scenes/               presentación con Three.js
│  ├─ SceneManager.ts    cambia de escena con un fundido y libera la memoria de la anterior
│  ├─ ScreenFade.ts      fundido de color alrededor de la cabeza
│  ├─ flow.ts            orden de las pantallas
│  ├─ WelcomeScene.ts    bienvenida: título, "Iniciar", engrane (o aviso de RV en el Quest)
│  ├─ TutorialScene.ts   tutorial opcional después de la bienvenida (pasos en tutorial/)
│  ├─ DifficultyScene.ts elige la dificultad
│  ├─ SessionScene.ts    elige la sesión 1, 2 o 3
│  ├─ GameScene.ts       preguntas, dianas, flecha, confeti y menú de pausa
│  ├─ bow/               arco inmersivo en RV: tensado, vuelo con gravedad y guía
│  ├─ ResultsScene.ts    aciertos y "Jugar de nuevo"
│  ├─ AimController.ts   mira y selección por raycasting
│  ├─ fieldOfView.ts     campo de visión para pantallas angostas
│  ├─ RotateNotice.ts    aviso "Gira tu celular"
│  ├─ VrSession.ts       entrar y salir de la RV, botón y ajuste de altura
│  ├─ vrCalibration.ts   cálculo del ajuste de altura en RV
│  ├─ FpsMeter.ts        contador de FPS (?debug=fps)
│  ├─ environment/       escenario procedural (cielo, terreno, árboles, castillo, camino,
│  │                     sombras, cascada, nubes y dragón)
│  ├─ objects/           objetos del juego (dianas, flecha, confeti)
│  └─ ui/                paneles, botones, menús, título y animaciones dentro de la escena
├─ audio/                música, efectos y ambiente con la Web Audio API, sin archivos
├─ settings/             configuración del jugador guardada en el dispositivo
├─ data/                 cola local, cliente de Supabase y sincronización (desde D7)
└─ main.ts               arma el renderer, el administrador de escenas y el bucle
public/      archivos estáticos (ícono)
docs/        documentación del proyecto (capturas en docs/media/)
.github/     flujo de CI (GitHub Actions)
```

## Documentación

- [Arquitectura](docs/arquitectura.md)
- [Modelo de datos](docs/modelo-datos.md)
- [Protección de datos](docs/proteccion-datos.md)
- [Pruebas](docs/pruebas.md)
- [Despliegue](docs/despliegue.md)
- [Decisiones de arquitectura (ADR)](docs/adr/README.md)

Para reportar un problema de seguridad, consulta [SECURITY.md](SECURITY.md).

## Licencia

Copyright (c) 2026 José Manuel De Ávila Herrera. Todos los derechos reservados. El código se
publica solo como referencia académica; ver [LICENSE](LICENSE).

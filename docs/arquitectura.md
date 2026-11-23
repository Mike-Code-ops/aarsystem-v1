# Arquitectura del sistema

## 1. Qué hace el sistema

Un entorno de realidad virtual donde un niño de tercer grado practica las tablas de
multiplicar del 2 al 10, en tres grupos de dificultad (2-5-10, 3-4 y 6-7-8-9; ver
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
| Gráficos 3D      | Three.js                              | Escenas, dianas, panel flotante, raycasting.                         |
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

- `core/factorSets.ts` define los tres grupos de factores, con su id, sus tablas y la
  etiqueta de su botón.
- `core/exerciseLists.ts` guarda las listas fijas como datos: 10 ejercicios por lista, con
  las cuatro opciones en orden fijo. No se genera nada al azar al jugar.
- `core/listGenerator.ts` y `core/listRules.ts` generan una lista a partir de una semilla
  (`core/random.ts`) y revisan sus reglas: un factor del grupo y otro del 1 al 10, sin
  repetidos, todas las tablas del grupo, a lo más un × 1, la correcta en posiciones
  variadas y distractores cercanos, siempre de las tablas del 1 al 10. Se usan para crear listas nuevas y en las pruebas, que
  comprueban que cada lista guardada sigue saliendo igual de su semilla.
- `core/session.ts` maneja una sesión de diez preguntas como un estado inmutable, creada a
  partir de una lista fija (guarda su id). `markQuestionShown` arranca el cronómetro cuando
  aparece la pregunta y `submitAnswer` registra la opción elegida, si fue correcta y el
  tiempo de respuesta en milisegundos. El reloj se recibe como parámetro, así que las pruebas
  usan un reloj falso. Sabe cuándo terminó y rechaza respuestas después del final.
- ESLint impide que `core/` importe Three.js u otras capas, o use `window`, `document`,
  `navigator` o `localStorage`.

### Administrador de escenas

`scenes/SceneManager.ts` muestra una escena a la vez (bienvenida, juego, resultados) y la
dibuja en cada cuadro del bucle `renderer.setAnimationLoop`, el que exige WebXR.

- Un cambio de escena se pide con `show()` y se aplica al inicio del siguiente cuadro, nunca
  dentro de un manejador de entrada.
- Al salir de una escena se liberan sus geometrías, materiales, texturas y luces, y la
  escena cancela sus suscripciones a la entrada.
- `scenes/flow.ts` define el orden de las pantallas. Cada escena solo conoce sus propias
  acciones (por ejemplo, `onStart` o `onFinish`), no a las demás escenas.
- La cámara es una sola, compartida por todas las escenas, en primera persona a 1.6 m del
  suelo. En VR la posición y la altura las dará el visor.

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
- `input/InputGate.ts` envuelve cualquier entrada y descarta sus disparos mientras está
  cerrado. El administrador de escenas lo usa para pausar el juego.

#### Detección de modalidad

`input/modality.ts` decide la entrada con una función pura, `detectModality`, a partir de
las capacidades del dispositivo:

| Pantalla táctil | Puntero preciso (mouse o trackpad) | Entrada |
| --------------- | ---------------------------------- | ------- |
| Sí              | No                                 | Táctil  |
| Sí              | Sí (laptop con pantalla táctil)    | Mouse   |
| No              | Cualquiera                         | Mouse   |

`readCapabilities` lee esos datos del navegador (`navigator.maxTouchPoints` y la consulta
`(pointer: fine)`). Para probar, `?input=touch` o `?input=mouse` en la URL fuerzan la
entrada. El caso `xr` está reservado para la D6: se detectará con `navigator.xr` antes que
los otros dos. `main.ts` crea la entrada que corresponde; nada más en el código conoce el
dispositivo.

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
3D. El único elemento HTML es el canvas, con una excepción: en celular, el joystick y el
botón "Disparar" son HTML ([ADR-0017](adr/0017-controles-tactiles-en-html.md)), porque el
celular nunca se usa con lentes.

- **Por qué:** en modo VR el navegador no muestra el HTML que esté encima del canvas. Si la
  interfaz vive en la escena desde el inicio, la D6 no tiene que rehacerla.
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
2. Elige el código del niño (por ejemplo `NE03`) y el grupo de factores de la sesión.
3. El niño juega diez preguntas. Cada respuesta se guarda en la cola local con su tiempo.
4. Al terminar se muestra la pantalla de resultados.
5. La cola se sincroniza con Supabase cuando hay conexión. Cada registro lleva un
   identificador único generado en el dispositivo, así que reenviarlo no lo duplica.

## 7. Modalidades de interacción

| Dispositivo     | Detección                                          | Apuntar                                         | Disparar                                      |
| --------------- | -------------------------------------------------- | ----------------------------------------------- | --------------------------------------------- |
| Meta Quest (D6) | `navigator.xr.isSessionSupported('immersive-vr')`  | Control o mano (rayo)                           | Gatillo                                       |
| Celular (D5)    | Pantalla táctil y puntero no preciso               | Joystick de nipplejs (esquina inferior derecha) | Botón "Disparar" (esquina inferior izquierda) |
| Escritorio (D3) | Por defecto, o pantalla táctil con puntero preciso | Mouse                                           | Clic izquierdo                                |
| Cardboard       | Por definir                                        | Mirada                                          | Por investigar (sin controles)                |

## 8. Pendientes que afectan la arquitectura

- Soporte de Cardboard: viabilidad de WebXR en celulares y mecánica sin controles.
- Captura de pretest y postest: pantalla en la app o archivo que se importa.
- Si se registra un cuestionario de caritas (Smileyometer) para la parte cualitativa.

## Referencias

- Martin, R. C. (2017). _Clean Architecture: A Craftsman's Guide to Software Structure and Design_. Prentice Hall.

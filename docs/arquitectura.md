# Arquitectura del sistema

## 1. Qué hace el sistema

Un entorno de realidad virtual donde un niño de tercer grado practica multiplicaciones de
factores de una cifra. En cada pregunta ve la operación en un panel flotante y cuatro dianas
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
│ exercises · session · types                              │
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

- `core/exercises.ts` genera multiplicaciones con factores de 2 a 9 y cuatro opciones
  distintas y positivas, con la correcta en una posición al azar. Recibe la función de azar
  como parámetro, así que las pruebas usan una secuencia fija y reproducible.
- `core/session.ts` maneja una sesión de diez preguntas como un estado inmutable: cada
  respuesta produce un estado nuevo con su registro (opción elegida y si fue correcta).
  Sabe cuándo terminó y rechaza respuestas después del final.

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
joystick táctil (D5) y los controles del Quest (D6) se conectan sin cambiar las escenas. `input/MouseInput.ts` convierte la posición
del mouse sobre el canvas en un rayo desde la cámara y dispara al presionar el botón
izquierdo.

### Interfaz dentro de la escena 3D

Toda la interfaz (paneles, textos, botones, contador y mira) se dibuja dentro de la escena
3D. El único elemento HTML es el canvas.

- **Por qué:** en modo VR el navegador no muestra el HTML que esté encima del canvas. Si la
  interfaz vive en la escena desde el inicio, la D6 no tiene que rehacerla.
- **Cómo:** cada panel es un plano con una `CanvasTexture`, donde se dibujan el fondo y el
  texto (`scenes/ui/TextPanel.ts`). Los botones y las dianas se seleccionan con
  raycasting (`scenes/AimController.ts`), que también coloca la mira donde pega el rayo y la
  escala con la distancia para que se vea siempre del mismo tamaño.
- **Colores:** la paleta (`scenes/ui/palette.ts`) no tiene rojo. Al responder, la diana
  elegida recibe un resaltado neutro (un aro blanco) que no distingue entre acierto y error.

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

| Dispositivo | Detección                                         | Apuntar               | Disparar                       |
| ----------- | ------------------------------------------------- | --------------------- | ------------------------------ |
| Meta Quest  | `navigator.xr.isSessionSupported('immersive-vr')` | Control o mano (rayo) | Gatillo                        |
| Celular     | Pantalla táctil                                   | Joystick de nipplejs  | Botón en pantalla              |
| Escritorio  | Por defecto                                       | Ratón                 | Clic                           |
| Cardboard   | Por definir                                       | Mirada                | Por investigar (sin controles) |

## 8. Pendientes que afectan la arquitectura

- Soporte de Cardboard: viabilidad de WebXR en celulares y mecánica sin controles.
- Captura de pretest y postest: pantalla en la app o archivo que se importa.
- Si se registra un cuestionario de caritas (Smileyometer) para la parte cualitativa.
- Los factores de la tabla del 10 tienen dos cifras: ajustar la descripción de la sección 1
  o el conjunto 2-5-10.

## Referencias

- Martin, R. C. (2017). _Clean Architecture: A Craftsman's Guide to Software Structure and Design_. Prentice Hall.

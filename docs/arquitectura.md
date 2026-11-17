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
produce `core`. `core` no conoce a ninguna otra capa.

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

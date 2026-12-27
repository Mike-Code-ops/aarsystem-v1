# Registro de decisiones de arquitectura (ADR)

Cada decisión importante del proyecto queda registrada en un archivo propio. Un ADR aceptado
no se borra: si una decisión se reemplaza, su estado cambia a "Reemplazado por ADR-XXXX".

Formato de cada ADR: Estado, Fecha, Contexto, Decisión, Alternativas consideradas y
Consecuencias.

| Número                                           | Título                                                                 | Estado               | Fecha                |
| ------------------------------------------------ | ---------------------------------------------------------------------- | -------------------- | -------------------- |
| [0001](0001-cliente-web-por-capas.md)            | Cliente web estático con Supabase, organizado por capas                | Aceptado             | 2026-11-11           |
| [0002](0002-threejs-webxr.md)                    | Three.js + TypeScript + WebXR en lugar de Unity                        | Aceptado             | 2026 (por confirmar) |
| [0003](0003-solo-multiplicacion.md)              | Una sola operación: multiplicación de tercer grado                     | Aceptado             | 2026-10-22           |
| [0004](0004-retroalimentacion-positiva.md)       | Retroalimentación positiva, sin rojo ni la palabra "incorrecto"        | Aceptado             | 2026-09              |
| [0005](0005-sin-plataforma-docente.md)           | Sin plataforma docente en esta tesis                                   | Reemplazado por 0027 | 2026-11-11           |
| [0006](0006-backend-supabase.md)                 | Backend en Supabase                                                    | Aceptado             | 2026-11-09           |
| [0007](0007-cuenta-investigador-codigos.md)      | Una cuenta de investigador; los niños se identifican con código        | Aceptado             | 2026-11-10           |
| [0008](0008-hosting-vercel.md)                   | Hosting en Vercel                                                      | Aceptado             | 2026-11-11           |
| [0009](0009-proyecto-nuevo-por-capas.md)         | Proyecto nuevo desde cero, por capas desde el inicio                   | Aceptado             | 2026-11-16           |
| [0010](0010-desarrollo-en-main.md)               | Desarrollo directo en `main`, sin ramas                                | Aceptado             | 2026-11-16           |
| [0011](0011-ci-github-actions.md)                | CI con GitHub Actions                                                  | Aceptado             | 2026-11-09           |
| [0012](0012-typescript-6.md)                     | TypeScript 6.0 en lugar de TypeScript 7                                | Aceptado             | 2026-11-16           |
| [0013](0013-node-24.md)                          | Node.js 24 en desarrollo, CI y Vercel                                  | Aceptado             | 2026-11-16           |
| [0014](0014-desarrollo-local-vercel-al-final.md) | Desarrollo y pruebas en local; publicación en Vercel al final          | Aceptado             | 2026-11-16           |
| [0015](0015-entrada-como-rayo.md)                | La entrada se abstrae como un rayo de apuntado                         | Aceptado             | 2026-11-16           |
| [0016](0016-grupos-de-factores.md)               | Grupos de factores, tabla del 10 incluida y segundo factor del 1 al 10 | Aceptado             | 2026-11-17           |
| [0017](0017-controles-tactiles-en-html.md)       | Controles táctiles en HTML como excepción a la interfaz en 3D          | Aceptado             | 2026-11-23           |
| [0018](0018-boton-entrar-rv-en-html.md)          | Botón "Entrar a realidad virtual" en HTML                              | Aceptado             | 2026-12-01           |
| [0019](0019-cardboard.md)                        | Cardboard (visor de cartón con celular)                                | Reemplazado por 0028 | 2026-12-01           |
| [0020](0020-rv-jugador-fijo-y-altura.md)         | En RV el jugador no camina y la altura se ajusta al entrar             | Aceptado             | 2026-12-01           |
| [0021](0021-escenario-procedural.md)             | Escenario de fantasía procedural con Three.js                          | Aceptado             | 2026-12-02           |
| [0022](0022-audio-generado-con-codigo.md)        | Música y efectos de sonido generados con código                        | Aceptado             | 2026-12-02           |
| [0023](0023-salir-de-la-sesion.md)               | Salir de una sesión sin terminarla                                     | Aceptado             | 2026-12-02           |
| [0024](0024-configuracion-y-tutorial.md)         | Configuración guardada en el dispositivo y tutorial antes de jugar     | Aceptado             | 2026-12-03           |
| [0025](0025-arco-inmersivo.md)                   | Arco inmersivo en RV y modo simple                                     | Aceptado             | 2026-12-03           |
| [0026](0026-limite-de-tiempo-invisible.md)       | Límite de tiempo invisible por sesión                                  | Aceptado             | 2026-12-27           |
| [0027](0027-plataforma-para-docentes.md)         | Plataforma para docentes                                               | Aceptado             | 2026-12-27           |
| [0028](0028-visor-cardboard.md)                  | Visor de bajo costo (Cardboard)                                        | Aceptado             | 2026-12-27           |

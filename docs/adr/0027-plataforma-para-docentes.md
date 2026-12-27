# ADR-0027: Plataforma para docentes

- **Estado:** Aceptado
- **Fecha:** 2026-12-27
- **Reemplaza a:** [ADR-0005](0005-sin-plataforma-docente.md)

## Contexto

El ADR-0005 dejaba la plataforma para docentes fuera de la tesis: el análisis se haría fuera
del sistema con una exportación. El plan cambió: la plataforma sí se hace, para que la
docente y el investigador consulten el avance de los niños sin depender de hojas de cálculo
y para capturar en un solo lugar los puntajes del pretest, del postest y del grupo de
control.

## Decisión

- Un sitio web para docentes que usa **la misma base de datos de Supabase** que el juego
  ([ADR-0006](0006-backend-supabase.md)).
- Funciones:
  - consultar las sesiones de cada estudiante por su código (nunca por nombre);
  - aciertos y tiempo de respuesta por sesión y por nivel;
  - las multiplicaciones con más errores en el grupo;
  - captura de los puntajes del pretest, del postest y de las hojas del grupo de control.
- Se construye después del backend y del guardado sin conexión, en la fase de herramientas
  del estudio.
- Sigue la protección de datos de siempre: solo códigos de participante, acceso con cuenta y
  RLS en todas las tablas ([protección de datos](../proteccion-datos.md)).

## Alternativas consideradas

- Mantener solo la exportación en CSV (ADR-0005). Se descarta: obliga a procesar los datos
  fuera para ver cualquier avance y deja la captura del pretest, el postest y el grupo de
  control en archivos sueltos.
- Una base de datos aparte para la plataforma. Se descarta: duplicaría datos y obligaría a
  sincronizar dos fuentes.

## Consecuencias

- El modelo de datos debe permitir esas consultas por código, sesión y nivel, y guardar los
  puntajes capturados.
- La exportación en CSV se conserva para el análisis estadístico.
- Hace falta definir los permisos de la cuenta docente en las reglas de RLS.

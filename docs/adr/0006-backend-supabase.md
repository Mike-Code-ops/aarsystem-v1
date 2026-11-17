# ADR-0006: Backend en Supabase

- **Estado:** Aceptado
- **Fecha:** 2026-11-09

## Contexto

Los resultados del estudio deben guardarse sin mantener un servidor propio. La carga es
mínima: pocos niños a la vez (2).

## Decisión

Se usa Supabase (PostgreSQL administrado, autenticación y API REST) en su plan gratuito.

## Alternativas consideradas

Por completar.

## Consecuencias

- Todas las tablas llevan reglas de acceso por fila (RLS); sin sesión no se lee ni escribe
  nada.
- La llave `anon` del frontend es pública por diseño; la protección real son las reglas RLS.
  La llave `service_role` nunca llega al cliente.
- El esquema vive en `supabase/migrations/` como scripts SQL.
- Riesgo: el plan gratuito pausa el proyecto tras 7 días sin actividad. Antes de cada día de
  prueba hay que entrar al panel para reactivarlo.

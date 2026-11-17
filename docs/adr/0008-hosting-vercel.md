# ADR-0008: Hosting en Vercel

- **Estado:** Aceptado
- **Fecha:** 2026-11-11
- **Nota:** la conexión de Vercel se movió a la D11 en [ADR-0014](0014-desarrollo-local-vercel-al-final.md).

## Contexto

WebXR exige HTTPS. La versión que se prueba en los lentes y en el celular debe estar
publicada en una URL con certificado.

## Decisión

La aplicación se publica en Vercel (plan Hobby), conectada a la rama `main`: cada push
publica producción con HTTPS.

## Alternativas consideradas

Por completar.

## Consecuencias

- HTTPS automático, necesario para WebXR.
- Las variables de entorno (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) se configuran en
  el panel de Vercel, nunca en el repositorio.
- El plan Hobby es de uso personal y no comercial: no se cobra ni se ponen anuncios.
- Un push roto llega directo a producción (ver [ADR-0010](0010-desarrollo-en-main.md)).

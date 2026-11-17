# ADR-0014: Desarrollo y pruebas en local; publicación en Vercel al final

- **Estado:** Aceptado
- **Fecha:** 2026-11-16

## Contexto

El plan inicial conectaba Vercel desde la configuración del CI, para que cada push a `main`
publicara una versión con HTTPS que se probara en el Quest y en el celular
([ADR-0008](0008-hosting-vercel.md)). Durante el desarrollo, la aplicación cambia en cada
fase y todavía no guarda datos; las pruebas en los dispositivos se pueden hacer desde la
computadora de desarrollo, por la red local.

## Decisión

- Todo el desarrollo y las pruebas manuales se hacen en local: escritorio con
  `npm run dev`, y celular y Quest por la red local con `npm run dev -- --host`.
- El CI de GitHub Actions corre en cada push desde ahora.
- Vercel se conecta hasta la D11 (release). El hosting sigue siendo Vercel, como dice el
  ADR-0008; solo cambia el momento de publicar.

## Alternativas consideradas

- Conectar Vercel desde la D2 y probar siempre con la URL pública. Se descarta por ahora: no
  hace falta publicar versiones intermedias para probarlas.

## Consecuencias

- No hay URL pública hasta la D11; el README lo indica.
- WebXR exige un contexto seguro (HTTPS o `localhost`). Por la red local la dirección es
  `http://`, así que el modo VR no funciona así sin más. Hay que resolverlo en D5/D6 con un
  certificado local en Vite o con el Quest conectado por USB y reenvío de puertos.
- Los pasos para conectar Vercel ya están en [despliegue](../despliegue.md) y se siguen en la
  D11.
- Mientras no haya publicación, un push roto no llega a producción; el CI sigue avisando
  si algo falla.

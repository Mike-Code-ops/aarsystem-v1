# ADR-0002: Three.js + TypeScript + WebXR en lugar de Unity

- **Estado:** Aceptado
- **Fecha:** 2026 (por confirmar)

## Contexto

El entorno debe funcionar en Meta Quest (modo inmersivo), celular y laptop sin instalar nada.
El navegador del Quest soporta WebXR, lo que permite una sola base de código web para las
tres modalidades.

## Decisión

El juego se construye con Three.js para los gráficos 3D, TypeScript como lenguaje y WebXR
(vía Three.js) para el modo inmersivo, en lugar de Unity.

## Alternativas consideradas

- Unity. Razones detalladas del descarte: por completar.

## Consecuencias

- La aplicación se abre desde una URL; no hay que instalar nada en los dispositivos.
- WebXR exige HTTPS, lo que obliga a publicar en un hosting con certificado
  (ver [ADR-0008](0008-hosting-vercel.md)).
- El bucle de render usa `renderer.setAnimationLoop`, que es el que WebXR necesita.
- La interfaz dentro de los lentes debe dibujarse en la escena 3D, porque el HTML no se ve
  en modo inmersivo.

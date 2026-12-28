# ADR-0022: Música y efectos de sonido generados con código

- **Estado:** Aceptado
- **Fecha:** 2026-12-02

## Contexto

El juego no tenía sonido. Para que se sienta como un juego hacen falta efectos (disparo,
impacto, acierto, botones) y una música de fondo suave. Usar archivos de audio implica
buscar piezas libres de derechos, anotar sus licencias, cargarlas al iniciar y vigilar su
peso. Además, el sonido debe sonar igual en escritorio, celular y Meta Quest, y los
navegadores solo permiten reproducirlo después de un gesto del usuario.

## Decisión

- Todo el audio se genera con código usando la Web Audio API del navegador: osciladores,
  ruido filtrado y envolventes. No hay archivos de sonido ni dependencias nuevas.
- Vive en una capa propia, `src/audio/`, separada de las escenas. Las escenas solo conocen
  la interfaz `SoundEffects` (`play(nombre)`), que reciben en el contexto de escena.
- **Efectos:** disparo, flecha que pega, acierto (tres notas agradables), "¡Casi!" (dos
  notas suaves y neutras, nunca un sonido de error), clic de botón, un hover muy discreto y
  el cambio de pantalla.
- **Música:** un tema de estilo medieval en re dórico, en compás de 3/4, con melodía tipo
  laúd, bajo y un bordón suave. Dura unos 30 segundos y se repite a volumen bajo. Las notas
  se programan con anticipación en el reloj de audio para que el ritmo no dependa de los
  cuadros por segundo.
- **Volúmenes:** general, música y efectos, cada uno ajustable de 0 a 1, listos para el
  botón de configuración.
- **Arranque:** con el primer toque, clic o tecla (regla de los navegadores); en RV, también
  al entrar. Se pausa cuando la pestaña se oculta.

## Alternativas consideradas

- Archivos de audio libres de derechos. Se descartan por ahora: más peso, licencias que
  anotar y un formato que podría no reproducirse igual en todos los navegadores.
- Una biblioteca de audio (por ejemplo Tone.js o Howler). Se descarta: la Web Audio API
  alcanza para estos sonidos y no se agregan dependencias.

## Consecuencias

- No hay licencias de audio que anotar.
- La parte musical es pura (`musicScore.ts`) y tiene pruebas: escala, compases completos,
  sin notas encimadas, duración del ciclo y programación sin huecos ni repeticiones.
- El sonido no se puede probar automáticamente; se revisa a mano en escritorio, iPhone y
  Quest.
- En iPhone, el interruptor de silencio puede apagar el audio de la página.
- Desde el 28 dic 2026 hay también **sonido ambiente**, igual hecho con código
  (`ambience.ts`): agua corriendo (ruido filtrado con una subida y bajada lenta) que sale de
  la cascada grande con sonido posicional (`PannerNode`), y más bajito de las cascadas de las
  islas, y cantos cortos de pájaros cada 4 a 12 s desde direcciones lejanas al azar. Va por
  el canal de la música, así que le aplican su volumen y su silencio (no hay otra fila en la
  configuración), suena en todas las escenas y se calla con la pestaña oculta. El oyente
  sigue a la cámara en cada cuadro, así que en los lentes el agua se oye más fuerte al
  voltear hacia la cascada. `?ambiente=0` lo apaga para probar. Los intervalos, las
  direcciones y los cantos de los pájaros son funciones puras con pruebas; cómo suenan se
  revisa a mano.

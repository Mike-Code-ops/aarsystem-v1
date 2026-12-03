# ADR-0025: Arco inmersivo en RV y modo simple

- **Estado:** Aceptado
- **Fecha:** 2026-12-03

## Contexto

Hasta ahora, en realidad virtual se apuntaba con el rayo del control y se disparaba con el
gatillo, igual que con el mouse. Faltaba la mecánica principal de un juego de tiro con
arco: tensar el arco con las dos manos. Al mismo tiempo, el estudio necesita que todos los
niños respondan en las mismas condiciones.

## Decisión

- **Dos modos de tiro en RV**, que se eligen en la configuración ("Tiro en RV"):
  - **Inmersivo** (por defecto): una mano sostiene el arco y la otra jala la cuerda.
  - **Simple**: sin arco, con el rayo y el gatillo, como antes.
    En escritorio y celular siempre es simple.
- **Manos como en la vida real:** con "Mano en RV: Derecha" (diestro) el arco va en la mano
  izquierda y la derecha jala la cuerda; con "Izquierda", al revés.
- **Tensar:** se acerca la mano a la cuerda y se mantiene el gatillo (o se juntan los dedos
  si se usan las manos); al llevar la mano hacia atrás se tensan la cuerda y la flecha.
  Al soltar sale la flecha con más fuerza cuanto más se tensó. Por debajo de un tensado
  mínimo (25 %) no sale y vuelve a su lugar. El control vibra al tensar, más fuerte cuanto
  más tenso, y da un pulso al soltar; si no hay vibración, el juego sigue igual.
- **Gravedad y guía:** la flecha sale en la dirección del arco y cae por gravedad
  (9.8 m/s², de 8 a 18 m/s según el tensado), con una curva ligera a tensado completo.
  Mientras se tensa, una línea blanca tenue dibuja la curva y un punto pequeño marca hacia
  dónde va; la línea se detiene antes de la diana para no tapar su número.
- **Puntería asistida:** una flecha que pasa a menos de 25 cm del borde de una diana cuenta
  como que la eligió (gana la diana más cercana). Las dianas están a 1.8 m entre sí, así que
  los márgenes no se tocan.
- **Tiros fallidos:** si la flecha no pega en ninguna diana, cae al pasto y desaparece. No
  es respuesta: sigue la misma pregunta y el cronómetro sigue corriendo. Se cuenta, y la
  siguiente respuesta guarda cuántos tiros fallidos hubo antes (en modo simple siempre 0).
- **Tiempo de respuesta:** se mide hasta el disparo que pega en una diana (el momento de
  soltar, no el de la llegada).
- **Menús:** se siguen eligiendo con el rayo en los dos modos. En inmersivo, el rayo solo
  aparece cuando hay un menú; durante las preguntas se usa el arco.
- **Pausa en inmersivo** (actualización del 3 dic 2026): el botón A del control derecho abre
  la pausa y cierra el menú abierto; B, X, Y, el gatillo (tensa la cuerda) y el botón del
  sistema no hacen nada. Al principio se usaban los cuatro botones A, B, X y Y; tras probarlo
  en el Quest se dejó solo A. El botón "Pausa" de la escena lo indica ("o botón A") y, al
  jugar con las manos sin controles, se abre disparándole una flecha (lo mismo "Omitir" en el
  tutorial). Con un menú abierto, el arco y la flecha tensada se ocultan y aparece el rayo.
  Antes la pausa solo se abría disparándole al botón, y era incómodo.
- **Mismo modo para todos:** la sesión guarda su modo al empezar y lo conserva hasta el
  final. Para el análisis, todos los niños deben jugar con el mismo modo; el investigador lo
  deja fijo en el dispositivo antes de las sesiones.
- **Cambiar de modo a mitad de sesión** (actualización del 3 dic 2026): antes el cambio se
  guardaba pero no hacía nada hasta la siguiente sesión, y confundía. Ahora pide confirmación
  ("Para cambiar de modo, la sesión va a terminar."): con "Terminar y cambiar" la sesión
  queda incompleta con motivo `modeChange`, se aplica el modo nuevo y se vuelve a la
  bienvenida; con "Cancelar" nada cambia. Así una sesión nunca mezcla dos modos. Se pide
  también en escritorio y celular, aunque ahí siempre se juegue en simple, para que la
  opción se comporte igual en todos lados.

## Alternativas consideradas

- Solo el modo inmersivo. Se descarta: el modo simple sirve si un niño no puede usar las dos
  manos o si el arco resulta difícil, y es el que existe en escritorio y celular.
- Tiro sin gravedad (en línea recta). Se descarta: la caída hace que se sienta real; la
  guía y la puntería asistida compensan la dificultad.
- Guardar el modo por respuesta. Se descarta: el modo no debe cambiar a mitad de sesión.

## Consecuencias

- `core/` guarda el modo en la sesión y los tiros fallidos en cada respuesta, con pruebas.
- Las reglas del arco (`scenes/bow/bowMechanics.ts`) y del vuelo
  (`scenes/bow/ballistics.ts`) son funciones puras con pruebas.
- La sensación del arco (tamaño, fuerza, guía, vibración) solo se puede ajustar probando en
  el Quest.
- El investigador debe revisar la opción "Tiro en RV" antes de cada sesión del estudio.

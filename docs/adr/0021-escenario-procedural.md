# ADR-0021: Escenario de fantasía procedural con Three.js

- **Estado:** Aceptado
- **Fecha:** 2026-12-02

## Contexto

Hasta la D6, el fondo del juego era un cielo de color plano y un piso verde. Para el estudio
y para presentar el prototipo hacía falta un escenario de fantasía que se viera bien en 360°,
porque en los lentes el niño gira la cabeza a todos lados.

El plan anterior era descargar modelos 3D listos: el paquete de naturaleza de Quaternius y
el castillo de Kenney. Eso implicaba elegir y revisar licencias, preparar los archivos
glTF, cargarlos al iniciar y vigilar su peso en el Quest.

## Decisión

El escenario se construye con código, sin descargar modelos ni agregar dependencias. Solo usa
lo que ya trae Three.js: geometrías del núcleo, materiales, luces, niebla, `InstancedMesh` y
los complementos `Sky`, `ImprovedNoise` y `BufferGeometryUtils`.

- **Estilo:** low-poly de fantasía, con caras planas y colores por vértice. Sin rojo.
- **Organización:** `src/scenes/environment/` tiene un archivo por pieza (cielo, terreno,
  montañas, árboles, detalles del piso, castillo, islas, nubes, luces) y un `index.ts` que las
  arma. Cada pieza es una malla con nombre (`castle`, `islands`, `trees-0`...) que se puede
  cambiar por un modelo glTF sin tocar las demás.
- **Composición en 360°:** al frente solo la pregunta y las dianas. El área de juego y una
  cuña frente al jugador quedan despejadas de objetos altos; la decoración va a los lados y
  atrás. El castillo queda lejos y en diagonal, y las islas flotantes a los lados.
- **Semilla fija:** el escenario es idéntico en cada dispositivo y cada vez que se abre.
- **Se crea una sola vez** y se comparte entre bienvenida, juego y resultados; no se libera al
  cambiar de pantalla.
- **Presupuesto para el Quest:** menos de 100 draw calls y menos de 150 mil triángulos.
  Medido: 17 draw calls y unos 52 mil triángulos en la bienvenida; 26 y unos 52 mil en el
  juego.

## Alternativas consideradas

- Modelos de Quaternius (naturaleza) y Kenney (castillo). Quedan como opción futura: se
  podrán cargar en lugar de una pieza procedural cuando se quiera más detalle.
- Un fondo de imagen (skybox con fotos o dibujos). Se descarta: en RV se nota plano y no
  tiene profundidad.

## Consecuencias

- No hay archivos de modelos que descargar ni licencias de assets que anotar por el
  escenario.
- El renderer usa tone mapping ACES, que necesita el complemento `Sky`. Los materiales de la
  interfaz (paneles, dianas, mira) lo desactivan para conservar sus colores exactos.
- El suelo queda a altura 0 en el lugar del jugador, así que el ajuste de altura en RV
  ([ADR-0020](0020-rv-jugador-fijo-y-altura.md)) sigue funcionando.
- Desde el 2 dic 2026 el escenario tiene partes vivas, también hechas con código: pasto que
  se mueve con el viento (en el shader), una cascada con textura que se desplaza, nubes que
  van y vienen despacio sin llegar al frente y un dragón low-poly que pasa de vez en cuando,
  en todas las pantallas. Desde el 3 dic 2026 (segundo ajuste) da una vuelta completa
  alrededor del jugador, más lejos que las montañas y más alto que sus picos, se ve pequeño,
  como algo de fondo, y desaparece 55 s antes de la siguiente vuelta; enfrente pasa por
  encima del panel. Antes se probaron una ruta por enfrente en la bienvenida (se acercaba
  demasiado y distraía) y una ruta solo por detrás, entre 90 y 175 m (también se veía
  demasiado cerca). Las partes vivas siguen un reloj propio que no salta. Se agregaron también un camino de tierra al
  castillo, sombras falsas (discos bajo árboles, rocas y dianas) y un degradado de color por
  altura, con montañas lejanas azuladas. Las piezas fijas siguen con sus matrices congeladas;
  solo las nubes y el dragón actualizan las suyas. Medido: 20 draw calls y unos 57 mil
  triángulos en la bienvenida; 31 y unos 57 mil en el juego.
- Desde el 27 dic 2026 (escenario 2.0) el mundo deja de ser plano y suma piezas más
  vistosas, todas procedurales y con el estilo propio del juego: terrazas de pasto sobre
  muros de roca (el jugador en una terraza plana; al frente el suelo baja), escaleras que
  terminan en un portal con brillo, un castillo más grande con foso, puente levadizo
  bajado, cadenas y luz cálida (movido a unos 46° del frente para no quedar detrás de las
  dianas), dos estatuas gigantes de arqueros, árboles de otoño amarillos y naranjas, una
  cascada grande en un risco, chozas con humo y un puente entre terrazas. Lo vistoso va a
  los lados, atrás o lejos; detrás de las dianas solo hay cielo, montañas lejanas y pasto
  de tono suave. `?ocultar=` apaga cada pieza para medir su costo. Medido: 29 draw calls y
  unos 81 mil triángulos en la bienvenida; 37 y unos 81 mil en el juego.
- Desde el 28 dic 2026 (escenario 2.0, primer ajuste, después de probarlo en el Quest) el
  frente deja de ser un acantilado vacío: la terraza del jugador termina en un mirador (un
  barandal bajo de piedra con flores suaves, tan cerca y tan bajo que desde los ojos siempre
  se ve por debajo de las dianas) que da a un valle con un lago que refleja el cielo, una
  orilla de arena y un bosque de otoño en tonos apagados. Las estatuas pasan al frente, del
  otro lado del lago, con lanza en lugar de arco; como el brillo de dos dianas vecinas casi
  se toca, se alzan sobre agujas de roca para asomarse junto al panel, por encima del
  brillo. Se agregan una torre de mago a la derecha (sobre la falda de la montaña) y dos
  islas flotantes altas en las esquinas del frente, con cascadas pequeñas. Ningún árbol se
  encima con otro. Esto cambia la regla de antes: detrás de las dianas ya no hay solo cielo
  y montañas, sino decoración lejana, quieta y de tonos apagados (el valle, el lago, el
  bosque y las agujas), y nada brillante ni rojo. Medido: 37 draw calls y unos 87 mil
  triángulos en la bienvenida; 45 y unos 87 mil en el juego.

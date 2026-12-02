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
- El escenario es estático. El movimiento (cascada, pasto con viento, nubes que se mueven,
  dragón, animaciones al acertar) y el audio llegan en una fase posterior.

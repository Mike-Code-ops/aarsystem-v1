# Pruebas

## 1. Qué se prueba

Solo lo que importa para el estudio:

- Listas de ejercicios: productos correctos, cuatro opciones distintas, la correcta siempre
  incluida, factores del grupo elegido y las demás reglas de las listas fijas.
- Sesión: diez preguntas, conteo de aciertos, registro del tiempo, salir antes (sesión
  incompleta) y pausa del cronómetro.
- Cola local: no pierde registros y no duplica al sincronizar.

Las escenas 3D y el sonido se prueban a mano en los tres dispositivos, con el checklist de la
sección 5. Las reglas puras detrás de ellos (vuelo de la flecha, confeti, curvas de animación,
horario del dragón, camino, degradado y música) sí tienen pruebas unitarias.

## 2. Revisiones automáticas

Se corren desde la raíz del repositorio, después de `npm install`. Las cinco deben pasar antes
de cada commit:

```bash
npm run typecheck
npm run lint
npm run format:check
npm run test
npm run build
```

| Herramienta | Comando                | Qué revisa                                                                                                                                                                        |
| ----------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TypeScript  | `npm run typecheck`    | Tipos en modo estricto (`strict`), variables y parámetros sin usar y casos de `switch` que caen al siguiente sin `break`.                                                         |
| ESLint      | `npm run lint`         | Errores comunes de JavaScript y reglas recomendadas de TypeScript (por ejemplo `any` explícito o variables sin usar). Las reglas de estilo se apagan para no chocar con Prettier. |
| Prettier    | `npm run format:check` | Que todo el código y la documentación tengan el mismo formato. `npm run format` lo corrige.                                                                                       |
| Vitest      | `npm run test`         | Pruebas unitarias en archivos `*.test.ts` (hoy, las de `src/core/`).                                                                                                              |
| Vite        | `npm run build`        | Que el proyecto compile para producción (incluye la revisión de tipos).                                                                                                           |

## 3. Pruebas unitarias

Vitest sobre la capa `src/core/`, que no depende del navegador, y sobre la lógica pura
de `src/input/` y `src/scenes/` (detección de modalidad, movimiento de la mira, rayo del
control, controles de RV, selector y filtro de entrada, campo de visión, ajuste de altura
en RV y contador de FPS). Cada módulo tiene su prueba al lado, con el mismo nombre y terminación `.test.ts`. El azar se reemplaza por una secuencia
fija con semilla, así que una falla siempre se puede reproducir.

| Archivo                                       | Qué comprueba                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/core/factorSets.test.ts`                 | Los tres grupos en orden de dificultad; ids y etiquetas únicos; los nombres son Fácil, Intermedio y Avanzado (nunca Difícil), con el texto de sus tablas; el id coincide con sus tablas; la tabla del 10 está en el primer grupo.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src/core/random.test.ts`                     | La misma semilla da la misma secuencia; valores en [0, 1); `randomInt` respeta los extremos; `shuffle` da una permutación sin tocar la entrada.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `src/core/listGenerator.test.ts`              | Los distractores cercanos son positivos, distintos de la respuesta, salen de las tablas del 1 al 10 y siempre alcanzan tres para cada tabla de cada grupo y b del 1 al 10; solo se amplía a b ± 3 y a ± 2 cuando hace falta; `isTableProduct` distingue productos de las tablas; con 300 semillas por grupo, toda lista generada cumple las reglas; producto correcto y cuatro opciones distintas; la misma semilla da la misma lista y semillas distintas dan listas distintas.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `src/core/exerciseLists.test.ts`              | Ids de lista únicos y tres listas por dificultad (A, B y C en orden de sesión); cada lista guardada cumple todas las reglas (10 ejercicios, un factor del grupo y otro del 1 al 10, sin repetidos ni a × b / b × a, a lo más un × 1, todas las tablas del grupo, la correcta en las cuatro posiciones y distractores cercanos de las tablas del 1 al 10); las tres sesiones de cada dificultad cumplen las reglas entre sesiones; las listas de la sesión 1 siguen iguales; cada lista es exactamente la que produce su semilla; `listForSession` da A, B o C para las sesiones 1, 2 y 3 y rechaza otras.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `src/core/sessionRules.test.ts`               | a × b y b × a son la misma multiplicación; Fácil tiene 27 multiplicaciones distintas, Intermedio 19 y Avanzado 34; las repeticiones entre pares de sesiones son 1, 1, 1 (Fácil), 4, 4, 3 (Intermedio) y 0 (Avanzado); el validador acepta tres sesiones generadas y rechaza: otra cantidad de sesiones u otro orden de variantes, dos listas idénticas, una multiplicación en tres sesiones, una repetida en la misma posición, repeticiones innecesarias y repeticiones mal repartidas.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `src/core/laterSessionGenerator.test.ts`      | Con 25 semillas por dificultad, a partir de la lista guardada de la sesión 1, las sesiones 2 y 3 generadas cumplen todas las reglas; la misma semilla da la misma lista; el id sigue el formato; falla si la sesión 1 hace imposible cumplir las reglas juntas.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `src/core/session.test.ts`                    | La sesión tiene 10 preguntas, guarda el id de la lista y empieza en la primera; mide el tiempo de respuesta con un reloj falso, lo reinicia en cada pregunta y lo redondea; no acepta respuestas antes de mostrar la pregunta ni después de terminar; registra la opción elegida y si fue correcta; no modifica el estado anterior; cuenta bien los aciertos; empieza en curso y queda completa justo después de la décima; terminar antes la deja incompleta con sus respuestas y la pregunta en la que se quedó (también en la primera), después no acepta respuestas, no cambia una sesión completa y llamarla dos veces no hace nada; guarda el motivo (`quit`, `leftVr` o `modeChange`), conserva el primero y una sesión completa no tiene motivo; pausar el cronómetro saca ese tiempo del tiempo de respuesta, suma varias pausas, cada pregunta empieza sin pausa, no acepta respuestas en pausa e ignora pausas y reanudaciones fuera de lugar.; el modo de tiro es simple salvo que se pida inmersivo y no cambia; los tiros fallidos se cuentan por pregunta en la siguiente respuesta, no son respuesta, no detienen el cronómetro, siempre son 0 en simple y se ignoran antes de la pregunta, en pausa o al terminar. |
| `src/core/playTime.test.ts`                   | El límite es de 10 minutos; no cuenta nada antes de la primera pregunta (el tutorial no cuenta); empieza con la primera pregunta y las siguientes no lo reinician; no cuenta las pausas, también varias seguidas; espera a que termine una respuesta en camino; `?limite=` acepta segundos positivos y cualquier otro valor deja los 10 minutos.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `src/core/playTime.flow.test.ts`              | Una sesión jugada como en el juego, con límite corto, hasta los resultados: se detiene en la pregunta en pantalla, que queda sin responder (`timeUp` y `stoppedAtQuestion`); una pausa de 20 s con límite de 30 s no adelanta el final; una flecha en vuelo cuenta y luego se detiene; contestar las 10 antes del límite la deja completa, sin motivo.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `src/input/modality.test.ts`                  | Celular (táctil sin puntero preciso) usa táctil; escritorio y laptop con pantalla táctil usan mouse; sin datos, mouse; con soporte de `immersive-vr` la modalidad es `xr`, sin importar el puntero; sin soporte nunca es `xr`; `?input=` fuerza táctil o mouse (y desactiva la RV); `xr` no se puede forzar; `screenModality` conserva la regla de pantalla aunque haya RV; `mustEnterVrToPlay` bloquea el juego fuera de la RV en un dispositivo con RV, lo permite dentro, nunca bloquea celular ni escritorio sin RV y `?input=` lo desactiva.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src/input/aimMotion.test.ts`                 | La mira va en la dirección del joystick; a fondo recorre la velocidad configurada; más inclinación y más tiempo mueven más; misma velocidad visual en pantallas anchas; no se mueve dentro de la zona muerta ni sin tiempo; nunca sale de la pantalla; una inclinación mayor a 1 cuenta como 1; la velocidad elegida en la configuración (lenta, normal, rápida) mueve más o menos.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `src/input/InputGate.test.ts`                 | Abierto deja pasar disparos y apuntado; cerrado los descarta y al reabrir vuelven a pasar; reenvía `waitForRelease` y la cancelación de la suscripción.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `src/scenes/fieldOfView.test.ts`              | En pantallas anchas se queda en 60°; en angostas se amplía lo justo para que quepa el área de juego; en cualquier pantalla horizontal el área de juego cabe; nunca pasa de 100°.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `src/input/controllerRay.test.ts`             | El rayo sale de la posición del control, apunta a su -Z y sigue su orientación; la dirección siempre mide 1; puede escribir en un rayo existente.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src/input/XRInput.test.ts`                   | Agrega los dos controles con su línea al jugador; sin control conectado no hay rayo; el rayo sale del control activo y respeta el movimiento del jugador; empieza con la mano derecha y cambia al gatillo que se jale; cada gatillo dispara; `waitForRelease` espera a que se suelten todos; si se desconecta el control activo usa el otro; al liberarse quita los controles; empieza con la mano principal de la configuración y cambia a ella cuando la opción cambia.; avisa una vez por cada pulsación de A del control derecho, nunca por B, X, Y o el gatillo, hasta que se da de baja.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `src/settings/settings.test.ts`               | Datos faltantes o corruptos dan los valores por defecto; los válidos se conservan; los volúmenes se regresan a 0..10 y se redondean; tipos incorrectos o valores no permitidos vuelven al defecto; los campos nuevos se llenan; los campos extra (como el número de preguntas) se ignoran; subir y bajar volumen sin salir de 0..10; silenciar y reactivar, y subir el volumen quita el silencio; el volumen efectivo va de 0 a 1. "Mostrar tiempo de la sesión" está apagada por defecto, una configuración guardada antes de existir carga con ella apagada y solo acepta true o false.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `src/settings/SettingsStore.test.ts`          | En un dispositivo nuevo empieza con los valores por defecto; recuerda la configuración al recargar; con datos corruptos usa los valores por defecto; sigue funcionando si el almacenamiento falla o no existe; valida lo que recibe y "Restablecer" regresa a los valores por defecto; avisa a sus suscriptores al inicio y en cada cambio hasta que se dan de baja.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `src/scenes/tutorial/tutorialSteps.test.ts`   | El tutorial va oferta, mira, disparo, dos prácticas, "¡Listo!" y juego; se puede omitir desde cualquier paso; ignora eventos que no tocan; las prácticas son fáciles con la respuesta entre las opciones; se revisan sin reloj ni sesión; la sesión que empieza después no tiene respuestas; los textos explican la entrada en uso y en RV mencionan juntar los dedos.; la indicación de pausa en RV nombra solo el botón A y no el gatillo.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `src/scenes/ui/titleMotion.test.ts`           | El arco del título es centrado y simétrico, mantiene el orden de las letras y baja poco las orillas (menos de 20°); con radio enorme queda recto; el brillo pasa cada 4.5 s y el resto del tiempo está apagado, y cruza todo el título; la flotación es de unos centímetros y lenta.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `src/scenes/ui/bounce.test.ts`                | La entrada de "¡Tiempo!" empieza en cero, crece más que su tamaño, rebota por debajo y se asienta; el giro es pequeño y se detiene.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `src/scenes/resultsText.test.ts`              | El tiempo se escribe m:ss (0:05, 4:32, 10:00), sin fracciones ni negativos; los aciertos dicen "N de 10" en una sesión completa y solo "N" en una detenida por tiempo; "Tiempo: m:ss" con el tiempo de juego.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `src/scenes/questionTiming.test.ts`           | Las dianas están listas cuando la última terminó de crecer, en menos de un segundo; con una sola diana igual espera su aparición.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src/scenes/canvasSize.test.ts`               | Se dibuja al tamaño del canvas en la página (o de la ventana si aún no tiene tamaño) y se detecta cuando el celular gira.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `src/input/InputSwitch.test.ts`               | Empieza con la entrada de pantalla; dentro de la RV solo cuentan los controles y al salir vuelve la pantalla; al cambiar ignora el botón presionado; cancela ambas suscripciones y libera ambas entradas.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `src/scenes/vrCalibration.test.ts`            | Sube al jugador para un niño de pie o sentado, lo baja para alguien más alto, centra la cabeza y la deja exactamente a la altura de diseño.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `src/scenes/frameRate.test.ts`                | Reporta 72 y 45 FPS con cuadros a ese ritmo; reporta una vez por ventana de tiempo; necesita un primer cuadro para empezar.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `src/scenes/SceneManager.test.ts`             | El fondo compartido, su niebla y el jugador entran a la escena que se muestra; al cambiar de escena pasan a la nueva y solo se libera la escena anterior; tras varios cambios el fondo sigue siendo el mismo objeto y nunca se libera; el escenario recibe el tiempo en segundos en cada cuadro; con fundido, cubre la vista, cambia la escena cubierta y la descubre.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `src/scenes/environment/layout.test.ts`       | El lugar del jugador y las cuatro dianas están en el área de juego; la cuña al frente está despejada y los lados y atrás no; el suelo es plano bajo el jugador y las dianas y deja de serlo lejos; la dispersión con la misma semilla da los mismos puntos, otra semilla da otros, nunca cae en la zona despejada, respeta el anillo y la regla extra. `scatter` mantiene la separación mínima entre puntos.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `src/scenes/environment/terrain.test.ts`      | La altura es exactamente 0 donde está el jugador (para el ajuste de altura en RV) y bajo las dianas y el panel; hay lomas lejos del área de juego; el mismo punto da siempre la misma altura; `groundHeight` coincide con la malla en sus esquinas, es 0 en el área de juego y es lineal dentro de cada triángulo. Terrazas: escalones planos unidos por muros empinados; lejos, la mayor parte del suelo queda en un escalón; hay muros hacia arriba y hacia abajo; al frente el suelo nunca sube; el castillo queda en una terraza plana; el camino es una calzada sin muros; `?ocultar=terreno` deja el relieve de antes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `src/scenes/environment/path.test.ts`         | El camino empieza y termina en los puntos dados, se curva suave y queda lejos de las dianas y del jugador; la distancia a una línea es 0 sobre ella y crece al alejarse.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `src/scenes/environment/motion.test.ts`       | Las nubes empiezan en su lugar, nunca giran más de su límite (menos de 10°, lejos del cielo al frente) y se mueven despacio; el degradado deja igual el suelo plano, aclara crestas, oscurece valles y no se sale de sus límites; la bruma no toca lo cercano y aumenta con la distancia.; el reloj del escenario sigue el tiempo de los cuadros, nunca va hacia atrás y no salta cuando el reloj de los cuadros cambia.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `src/scenes/environment/dragonFlight.test.ts` | El dragón sale por primera vez a los 20 s; da una vuelta de unos 40 s y luego desaparece entre 50 y 60 s, una y otra vez; cada vuelta es exactamente una vuelta completa; siempre más lejos que las montañas y más alto que su pico más alto; enfrente siempre pasa por encima del panel y las dianas, como las ve el jugador; aparece y desaparece detrás del jugador con un desvanecido; sin saltos y mirando hacia donde vuela; cada vuelta va en sentido contrario. También vuela lejos y por encima de las estatuas, el castillo, el portal y la cascada grande. También pasa lejos y por encima de la torre de mago y de las cuatro islas.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `src/scenes/environment/parts.test.ts`        | `?ocultar=` no apaga nada sin el parámetro; lee una lista; reconoce todas las piezas por su nombre, también las del parche 1 (mirador, lago, torre, islas); ignora mayúsculas, acentos, espacios y nombres que no existen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `src/scenes/environment/stairs.test.ts`       | Las escaleras nunca quedan bajo el suelo, suben y bajan de a un escalón pequeño y, donde el suelo es plano, se apoyan en él.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `src/scenes/environment/castle.test.ts`       | Con la geometría real, ninguna parte del castillo queda detrás de una diana ni de su brillo verde, vista desde el jugador.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `src/scenes/environment/bridge.test.ts`       | El puente une dos terrazas a la misma altura sobre suelo al menos 3 m más bajo.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `src/scenes/environment/forest.test.ts`       | El radio de copa de cada tipo de árbol cubre su geometría; ningún par de árboles se encima (los de antes, los de otoño y los del valle); en el valle solo hay árboles del valle y ninguno en el agua; sin los de otoño quedan tres tipos.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `src/scenes/environment/lookout.test.ts`      | Todo el mirador (barandal y flores) se ve por debajo de las dianas desde los ojos; está detrás de las dianas sobre suelo plano y el suelo baja justo detrás; los detalles del prado no caen sobre el barandal.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `src/scenes/environment/lake.test.ts`         | El valle queda una terraza más abajo que el mirador; el fondo del lago está bajo el agua y la orilla encima; los árboles no caen en el agua; las rocas y matorrales de la bajada nunca se ven detrás de las dianas.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `src/scenes/environment/statues.test.ts`      | Las estatuas están al frente, del otro lado del lago, a 91 m o un poco más; vistas desde los ojos, ningún punto queda detrás de una diana ni de su brillo, ni detrás del panel de la pregunta, y todas quedan entre una diana del centro y una de la orilla.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `src/scenes/environment/tower.test.ts`        | La torre está a la derecha, más lejos que el castillo; se apoya en el suelo o en la falda de la montaña, nunca hundida; no queda detrás de las dianas ni delante de las escaleras y el portal.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `src/scenes/environment/islands.test.ts`      | Hay una o dos islas nuevas, altas y lejos, en las esquinas del frente; con sus cascadas, nunca se ven detrás del panel ni de las dianas.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `src/scenes/environment/waterSounds.test.ts`  | El agua suena más fuerte en la cascada grande y más bajito en las de las islas; con `?ocultar=` las cascadas apagadas no suenan.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `src/scenes/bow/bowMechanics.test.ts`         | El tensado es 0 en reposo, crece al jalar hacia atrás y se detiene al máximo; la cuerda solo se toma con la mano cerca; la velocidad y la vibración crecen con el tensado; tomar, jalar y soltar dispara; soltar antes del mínimo no dispara; justo en el mínimo sí; apretar lejos de la cuerda no hace nada hasta soltar; al soltar cuenta el tensado del último cuadro.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `src/scenes/bow/Glove.test.ts`                | La mano que tensa solo se cierra en pinza mientras sostiene la cuerda; el guante es café y dorado (nunca rojo ni verde); cambia de pose y se refleja para la mano izquierda; la pinza queda en el punto de la cuerda; la mano del arco lo toma por debajo de la flecha.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `src/scenes/bow/ballistics.test.ts`           | La flecha cae con gravedad; a tensado completo llega cómoda a las dianas con una curva ligera; un tiro débil y recto cae al pasto; una flecha que pasa cerca del borde cuenta para la diana más cercana (puntería asistida); entre dianas, fuera del margen, es fallo; apuntando al cielo termina en el suelo; el punto de llegada queda sobre la diana; el camino empieza en el arco y termina en ese punto; la guía dibuja una curva y se detiene antes de la diana. Pasando el borde la flecha cae al suelo más bajo del valle; antes cae a 0 y nunca queda por encima de 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `src/scenes/ui/motion.test.ts`                | `approach` se acerca sin pasarse e igual a 72 o 36 FPS; `easeOutBack` va de 0 a 1 con un rebote pequeño; `popScale` espera, crece y termina en 1; `bounce` vuelve a 0; el fundido cubre y descubre y dura menos de medio segundo.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src/scenes/objects/arrowFlight.test.ts`      | La flecha llega en menos de medio segundo (y no en un instante), empieza en el arco, termina en la diana, va un poco arriba de la línea recta y siempre avanza.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `src/scenes/objects/confettiMotion.test.ts`   | El confeti sale del punto del impacto, vuela hacia donde se lanzó, cae y se queda cerca de la diana.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `src/audio/musicScore.test.ts`                | La música solo usa notas de re dórico, cada compás de la melodía está completo, ninguna voz toca dos notas a la vez, no hay notas muy graves ni muy agudas, el ciclo dura cerca de medio minuto y es igual cada vez; `midiToFrequency` da 440 Hz para La4; `notesInWindow` encuentra las notas de una ventana, salta del final del ciclo al inicio y programa cada nota una vez por ciclo, sin huecos ni repeticiones.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `src/audio/ambience.test.ts`                  | `?ambiente=0` apaga el ambiente y cualquier otro valor lo deja; los pájaros cantan cada 4 a 12 s al azar, con la misma semilla dan los mismos tiempos; vienen de todas direcciones, lejos y arriba; cada canto tiene de 2 a 5 notas cortas seguidas.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

## 4. Pruebas de integración

Capa `src/data/` contra Supabase local. Por definir en D7.

## 5. Checklist manual por dispositivo

Todas las pruebas manuales se hacen en local, con el servidor de desarrollo; la versión
publicada en Vercel llega hasta la D11.

- **Escritorio:** `npm run dev` y abrir `http://localhost:5173`.
- **Celular:** con el celular en la misma red Wi-Fi que la computadora, correr
  `npm run dev -- --host` y abrir en el celular la dirección **Network** que muestra la
  terminal (del tipo `http://192.168.x.x:5173`).
- **Meta Quest:** con el Quest en la misma red Wi-Fi, correr `npm run dev:https -- --host` y
  abrir en el navegador del Quest la dirección **Network**, que ahora empieza con
  `https://` (del tipo `https://192.168.x.x:5173`).

El juego táctil del celular funciona por `http://` en la red local; no necesita HTTPS.

La realidad virtual sí necesita HTTPS: WebXR solo existe en un contexto seguro (HTTPS o
`localhost`). `npm run dev:https` usa un certificado local generado por Vite
(`@vitejs/plugin-basic-ssl`). Como ese certificado no lo firma una autoridad conocida, **la
primera vez** el navegador del Quest muestra un aviso de sitio no seguro: hay que elegir
"Avanzado" (o "Detalles") y luego "Continuar al sitio". No hace falta cable ni modo
desarrollador. `npm run dev` sigue sirviendo por `http://` como antes.

Para medir el rendimiento, agrega `?debug=fps` al final de la URL: aparece un contador de
cuadros por segundo abajo a la izquierda de la vista, también dentro de los lentes.

Para saber cuánto cuesta cada pieza del escenario, agrega `?ocultar=<lista>`: apaga esas
piezas solo en esa carga de la página. Nombres: `terreno` (quita las terrazas y deja el
relieve suave de antes), `escaleras` (con el portal), `castillo`, `estatuas`, `arboles`
(los de otoño), `cascada` (la grande), `chozas`, `puente`, `mirador`, `lago` (el agua, la
bajada, el bosque del valle y la forma del valle), `torre` e `islas` (las dos del frente,
con sus cascadas). Por ejemplo `?debug=fps&ocultar=estatuas,chozas`.

Para probar sin el sonido del agua y los pájaros, agrega `?ambiente=0`.

Para probar el límite de 10 minutos sin esperar, agrega `?limite=<segundos>` (por ejemplo
`?limite=30`): cambia el límite solo en esa carga de la página. Con `?debug=session` el
juego muestra el tiempo de juego restante arriba a la izquierda (el niño nunca lo ve) y la
consola muestra cada sesión al terminar. Se pueden juntar: `?limite=30&debug=session`.

Para probar los controles táctiles en la computadora (por ejemplo, con la vista de
dispositivo de Chrome), se puede forzar la entrada con `?input=touch` al final de la URL;
`?input=mouse` fuerza el mouse.

### Escritorio (teclado y mouse)

Con `npm run dev`, en Chrome, Edge, Firefox o Safari, en una ventana horizontal. Abre la
consola del navegador antes de empezar.

**Bienvenida**

- [ ] Se ve el escenario de fantasía: cielo claro con sol, pasto con lomas, árboles, montañas
      nevadas al fondo y el castillo a la izquierda, en diagonal. Al frente no hay nada alto
      que distraiga del panel.
- [ ] Arriba, el título "Arquería de multiplicaciones" en un arco suave, dorado con contorno
      oscuro. Cada 4 o 5 segundos un brillo lo recorre de izquierda a derecha, y el título
      flota despacio; nada parpadea todo el tiempo.
- [ ] A los ~20 s aparece un dragón pequeño, muy lejos y alto, que da una vuelta completa
      alrededor: enfrente pasa por encima del título, sin taparlo. Aparece y desaparece poco
      a poco, nunca de golpe.
- [ ] Debajo, "¡Prepara tu arco!" en un arco suave, en dorado con contorno oscuro, con el
      mismo brillo y la misma flotación que el título, sin rectángulo blanco detrás, y un
      botón amarillo "Iniciar". No hay botones de dificultad.
- [ ] Arriba a la derecha hay un engrane amarillo.
- [ ] La pestaña del navegador muestra el ícono de una diana.
- [ ] El cursor del sistema no se ve sobre la escena; en su lugar hay una mira circular
      blanca que sigue al mouse.
- [ ] Al pasar la mira sobre un botón, se aclara y crece un poco; al salir, vuelve a la
      normalidad.
- [ ] Un clic fuera de los botones no hace nada.
- [ ] Un clic en "Iniciar" muestra, bajo el título, "¿Quieres ver cómo se juega?" con
      "Ver tutorial" y "Omitir". "Omitir" abre la pantalla de dificultad.

**Dificultad**

- [ ] Arriba, "Elige la dificultad" en el mismo dorado en arco; debajo, tres botones
      amarillos que solo dicen "Fácil", "Intermedio" y "Avanzado". La palabra "Difícil" no
      aparece en ningún lado.
- [ ] Al pasar la mira sobre un botón, el nombre sube un poco y aparecen sus tablas debajo
      con una transición suave ("Tablas del 2, 5 y 10", "Tablas del 3 y 4" o
      "Tablas del 6, 7, 8 y 9"); al quitar la mira, desaparecen.
- [ ] Arriba a la izquierda, "Volver" regresa a la bienvenida; arriba a la derecha, el
      engrane abre la configuración.
- [ ] Un clic en un botón abre la pantalla de sesión de esa dificultad.

**Sesión**

- [ ] El panel muestra el nombre de la dificultad, sus tablas y "Elige la sesión". Debajo
      hay tres botones, "Sesión 1", "Sesión 2" y "Sesión 3", y un botón "Volver".
- [ ] El clic que eligió la dificultad no eligió también una sesión.
- [ ] "Volver" regresa a la dificultad, sin elegir nada por sí solo.
- [ ] Un clic en una sesión abre el juego con la lista de esa sesión. Ya no aparece
      "¿Quieres ver cómo se juega?" aquí.

**Tutorial**

- [ ] Desde la bienvenida, "Iniciar" y luego "Ver tutorial": arriba se lee "Mueve el mouse para mover la mira." y en medio hay una
      diana que dice "¡Aquí!". "Omitir" se ve arriba a la derecha en todos los pasos.
- [ ] Al dejar la mira un momento sobre la diana, el texto cambia a "¡Muy bien! Ahora haz
      clic para disparar a la diana."
- [ ] Al disparar sale la flecha, la diana salta, sale confeti y pasa a "Práctica 1 de 2"
      con 2 × 2 y cuatro dianas (2, 4, 6, 8). Acertar muestra "¡Muy bien!"; fallar muestra
      "¡Casi! ..." con la correcta en verde, como en el juego.
- [ ] Después de la práctica 2 (5 × 2) aparece "¡Listo! Ahora elige la dificultad." con
      "¡A jugar!". Al pulsarlo se abre la pantalla de dificultad.
- [ ] Con `?debug=session`, la sesión que se juega después no incluye las respuestas de la
      práctica (10 respuestas al terminar, ni una más).
- [ ] "Omitir" en cualquier paso del tutorial lleva a la dificultad.

**Juego (repetir con cada dificultad y sesión)**

- [ ] Arriba se ve "Pregunta 1 de 10" y, debajo, un panel con una multiplicación del tipo
      "7 × 8 = ?". El primer factor es de las tablas del grupo elegido y el segundo, del 1
      al 10.
- [ ] Primera pregunta de cada lista:

      | Sesión | Fácil   | Intermedio | Avanzado |
      | ------ | ------- | ---------- | -------- |
      | 1      | 2 × 7   | 3 × 2      | 6 × 7    |
      | 2      | 10 × 10 | 3 × 10     | 7 × 3    |
      | 3      | 5 × 5   | 4 × 2      | 9 × 4    |

      Al repetir la misma dificultad y sesión salen las mismas preguntas en el mismo orden.

- [ ] Hay cuatro dianas sobre postes de madera, cada una con un número distinto; una tiene
      el resultado correcto y las otras, números cercanos.
- [ ] El clic que abrió el juego no contó como respuesta: el contador sigue en
      "Pregunta 1 de 10".
- [ ] Al empezar cada pregunta, las cuatro dianas aparecen una tras otra con un pequeño
      crecimiento, y el panel de la pregunta también. Mientras aparecen, disparar no hace
      nada; el tiempo de respuesta empieza cuando terminaron de aparecer.
- [ ] Al apuntar a una diana, la diana crece un poco de forma suave (no de golpe).
- [ ] **Flecha:** al disparar sale una flecha de abajo a la derecha de la vista y llega a la
      diana en menos de medio segundo. La retroalimentación empieza cuando llega.
- [ ] **Acierto:** al disparar a la diana correcta, esa diana brilla en verde, da un salto,
      salen pedazos de confeti de colores (ninguno rojo) y el panel dice "¡Muy bien!".
- [ ] **Error (fallar a propósito al menos una vez):** al disparar a una diana equivocada,
      la diana **correcta** brilla en verde y el panel dice "¡Casi! a × b = c" con los
      números de la pregunta. La diana elegida no cambia; no hay confeti ni animación
      negativa.
- [ ] En ningún momento aparece rojo, una tacha ni la palabra "incorrecto".
- [ ] La retroalimentación dura alrededor de 1.5 segundos; después cambian la pregunta, los
      números y el contador ("Pregunta 2 de 10").
- [ ] Hacer clic varias veces mientras brilla la diana verde no cuenta como respuesta ni
      salta preguntas.
- [ ] Un clic en el cielo o en el pasto no cuenta como respuesta.
- [ ] Al responder la pregunta 10 se pasa a los resultados.

**Pausa**

Abre el juego con `?debug=session` al final de la dirección (por ejemplo
`http://localhost:5173/?debug=session`) y la consola del navegador (F12, pestaña "Console").

- [ ] Arriba a la derecha del panel, lejos de las dianas, hay un botón amarillo "Pausa". Al
      pasar la mira encima, crece y se aclara.
- [ ] Responde 2 preguntas. Pulsa "Pausa": delante del juego aparece "Pausa" con
      "Seguir jugando", "Configuración" y "Terminar sesión". Disparar a las dianas no hace
      nada mientras está abierto.
- [ ] Espera unos 5 segundos y pulsa "Seguir jugando": el menú se cierra y sigue la misma
      pregunta (el contador no cambió).
- [ ] Pulsa "Pausa" y luego "Configuración": se abre la configuración; "Volver" regresa al
      menú de pausa.
- [ ] Responde la pregunta 3. Pulsa "Pausa" justo después de disparar, mientras vuela la
      flecha o brilla la diana verde: el menú aparece cuando sale la siguiente pregunta.
- [ ] "Terminar sesión" pregunta "¿Quieres terminar?". "No, seguir" regresa al juego en la
      misma pregunta.
- [ ] Repite y elige "Sí, salir": se regresa a la bienvenida con un fundido. En la consola
      aparece "Session ended" con `status: "incomplete"`, `stoppedAtQuestion: 4`,
      `endReason: "quit"` y 3 respuestas. El tiempo de la tercera no incluye los 5 segundos con la pausa abierta.
- [ ] Juega una sesión completa: en la consola aparece "Session ended" con
      `status: "complete"` y 10 respuestas.

**Límite de tiempo** (con `?limite=30&debug=session`)

- [ ] Sin `?debug=session` no se ve ningún reloj: ni en la pregunta, ni en la pausa, ni en
      los resultados.
- [ ] Con `?debug=session`, arriba a la izquierda se ve el tiempo restante (0:30). No baja
      durante el tutorial ni antes de la primera pregunta.
- [ ] A los 30 segundos de juego aparece "¡Tiempo!" en grande, dorado con contorno, que
      crece y rebota, con un silbato. Mientras se ve, las dianas no responden. A los 2
      segundos sigue "¡Buen trabajo!" con los aciertos. Nada en rojo ni mensajes negativos.
- [ ] La consola muestra `status: "incomplete"`, `endReason: "timeUp"` y
      `stoppedAtQuestion` con la pregunta que estaba en pantalla, que no cuenta como
      respuesta.
- [ ] Pausa 20 segundos a mitad de la partida: el reloj de depuración se detiene y el aviso
      llega 20 segundos más tarde.
- [ ] Dispara justo cuando el reloj llega a 0:00: la flecha llega, se ve la
      retroalimentación, esa respuesta cuenta y después aparece "¡Tiempo!".
- [ ] Con "Efectos" en silencio en la configuración, el silbato no suena.
- [ ] Sin `?limite`, contestar las 10 preguntas termina la sesión completa, como antes.
- [ ] En una partida, abre "Pausa" > "Configuración" y elige el otro "Tiro en RV": aparece
      "Para cambiar de modo, la sesión va a terminar." con "Terminar y cambiar" y "Cancelar".
      "Cancelar" vuelve a la configuración con el modo de antes. Repite y elige "Terminar y
      cambiar": se vuelve a la bienvenida, la configuración ya tiene el modo nuevo y la
      consola muestra `status: "incomplete"` y `endReason: "modeChange"`.
- [ ] Desde la bienvenida (sin partida) "Tiro en RV" cambia sin aviso.

**Configuración**

- [ ] El engrane de la bienvenida abre "Configuración" con: General, Música y Efectos (cada
      uno con "−", "+" y "Silenciar"), "Mano en RV" (Derecha, Izquierda), "Tiro en RV"
      (Inmersivo, Simple), "Mira en celular"
      (Lenta, Normal, Rápida), "Mostrar FPS" (Sí, No), "Mostrar tiempo de la sesión" (Sí,
      No; No al empezar), "Restablecer valores" y "Volver". La opción elegida se ve en azul.
      El menú se ve completo en la pantalla.
- [ ] Baja la música a 2 con "−": se nota más baja. "Silenciar" en Efectos: dejan de sonar,
      y el botón cambia a "Activar". "+" en Efectos vuelve a activarlos.
- [ ] "Mostrar FPS: Sí": al cerrar el menú aparece el contador abajo a la izquierda.
- [ ] Recarga la página y abre el engrane: los valores siguen como los dejaste.
- [ ] "Restablecer valores" regresa todo a 8 de 10, Derecha, Normal y No (también
      "Mostrar tiempo de la sesión").
- [ ] En una partida, abre "Pausa" > "Configuración" y cambia "Mostrar tiempo de la sesión":
      no sale ningún aviso, "Volver" y "Seguir jugando" siguen en la misma pregunta.
- [ ] En la configuración no hay nada sobre preguntas, listas ni tiempos.

**Transiciones y sonido**

- [ ] Cada cambio de pantalla tiene un fundido corto de color claro (menos de medio segundo).
- [ ] Antes de tocar nada no suena nada. Con el primer clic empieza una música suave de
      estilo medieval, a volumen bajo, que se repite sin cortes.
- [ ] Suenan: un clic al elegir un botón, un sonido muy discreto al pasar la mira por un
      botón o una diana, el disparo, la flecha al pegar, tres notas alegres al acertar, dos
      notas suaves (nunca un sonido de error) al fallar y un soplido en cada cambio de
      pantalla.
- [ ] Al cambiar a otra pestaña el sonido se detiene; al volver, sigue.
- [ ] Debajo de la música se oye agua corriendo, suave, y de vez en cuando (cada 4 a 12 s)
      un pájaro lejos. Suenan también en la pausa y los menús. Al bajar o silenciar "Música"
      el ambiente también baja o se calla. Con `?ambiente=0` no suenan.

**Resultados**

- [ ] Se ve "¡Buen trabajo!" y "Aciertos: N de 10", donde N coincide con las respuestas
      correctas que diste. No se ve ningún tiempo.
- [ ] Con "Mostrar tiempo de la sesión: Sí", debajo de los aciertos dice "Tiempo: m:ss".
      Juega con una pausa de 20 segundos: el tiempo no la cuenta (ni el tutorial).
- [ ] Con `?limite=30`, al acabarse el tiempo los resultados dicen "Aciertos: N", sin
      "de 10"; con la opción encendida, "Tiempo: 0:30".
- [ ] Un clic en "Jugar de nuevo" lleva directo a la dificultad, sin volver a ofrecer el
      tutorial; ese clic no elige ninguna dificultad por sí solo.

**Toda la sesión**

- [ ] Al cambiar el tamaño de la ventana, la escena se ajusta sin deformarse y la mira
      sigue al mouse.
- [ ] Al sacar el mouse del canvas, la mira desaparece; al volver, reaparece.
- [ ] Después de jugar las tres dificultades seguidas, la consola no muestra errores ni avisos 404.

**Escenario (cualquier dispositivo)**

- [ ] El escenario es el mismo en bienvenida, juego y resultados, y no parpadea ni se
      recarga al cambiar de pantalla.
- [ ] Los colores del panel, los botones amarillos, las dianas y la diana verde se ven igual
      que antes del escenario, y los números se leen igual de bien.
- [ ] Ningún árbol, roca ni nube tapa el panel, el contador o las dianas.
- [ ] A la izquierda, un camino de tierra con piedras va del lado del jugador hasta la
      puerta del castillo. Los árboles y las dianas tienen una sombra suave debajo.
- [ ] El pasto cercano se mueve con el viento y las nubes avanzan muy despacio.
- [ ] Las crestas de las lomas se ven más claras que los valles, y las montañas lejanas
      tienen un tono azulado.
- [ ] Al recargar la página, el escenario es idéntico (misma posición de árboles, castillo e
      islas).
- [ ] El jugador está en una terraza plana. Alrededor hay terrazas de pasto a distintas
      alturas con muros de roca; al frente el suelo baja y el pasto detrás de las dianas es
      de un tono seco y suave, no verde intenso. Ninguna loma tapa las dianas.
- [ ] A la derecha, escaleras de piedra suben y bajan las terrazas y terminan en un portal:
      un arco con un brillo azul y dorado que gira despacio.
- [ ] A la izquierda, en diagonal, el castillo grande: torres con techos de colores,
      estandartes azules y dorados (nada rojo), foso, puente levadizo bajado con dos cadenas
      y luz cálida en la puerta. No queda detrás de ninguna diana.
- [ ] Al frente, la terraza termina en un barandal bajo de piedra con flores blancas,
      amarillas y lavanda; desde los ojos se ve por debajo de las dianas y no tapa nada.
- [ ] Detrás del barandal se ve un valle con un lago que refleja el cielo (con un brillo muy
      suave que se mueve lento), con orilla y un bosque de otoño en tonos apagados; ya no se
      ve un acantilado vacío. Asomándose sobre el barandal, la bajada tiene rocas y matorrales.
- [ ] Del otro lado del lago, dos estatuas de lanceros en piedra sobre agujas de roca; desde
      los ojos aparecen junto al panel de la pregunta, encima de las dianas, nunca detrás de
      una diana ni de su brillo. El panel se lee bien.
- [ ] A la derecha, lejos, una torre de mago alta y delgada con techo morado y una ventana
      con luz cálida tenue; no tapa las escaleras ni el portal.
- [ ] En las esquinas del frente, dos islas flotantes altas con una cascada pequeña, a los
      lados del panel y de las dianas.
- [ ] Girando 360°, ningún árbol se encima con otro (por ejemplo atrás, a 180°).
- [ ] Una flecha que falla y pasa el barandal cae al valle; no se queda flotando.
- [ ] Árboles de otoño amarillos y naranjas entre los demás, a los lados y atrás; ninguno
      detrás de las dianas.
- [ ] Atrás a la derecha, una cascada grande cae por un risco de roca a un estanque.
- [ ] A los lados, cuatro chozas con techo de tejas moradas o azules y humo suave en la
      chimenea.
- [ ] Atrás a la izquierda, un puente de piedra une dos terrazas.
- [ ] El dragón nunca atraviesa ninguna de estas piezas.
- [ ] `?ocultar=estatuas,chozas` quita esas dos piezas; con cada nombre se apaga solo su
      pieza.

### Celular (joystick táctil)

**Preparación (en la computadora):**

1. Conecta la computadora y el celular a la **misma red Wi-Fi**.
2. En la carpeta del proyecto, corre `npm run dev -- --host`.
3. La terminal muestra dos direcciones: `Local` y `Network`. Copia la de **Network** (del
   tipo `http://192.168.1.23:5173`). Si aparece más de una, usa la que empieza igual que la
   IP de tu red Wi-Fi.
4. Si macOS pregunta si permite conexiones entrantes para `node`, responde que sí.

**En el celular:**

1. Abre el navegador (Safari en iPhone, Chrome en Android) y escribe la dirección
   **Network** completa, con `http://` y `:5173`.
2. Si no carga: revisa que los dos equipos estén en la misma red, que el servidor siga
   corriendo y que la red no aísle a los dispositivos (algunas redes de escuela u hotel lo
   hacen).

**Checklist:**

- [ ] **Vertical:** con el celular en vertical se ve un panel "Gira tu celular" sobre el
      cielo y no hay controles. Tocar la pantalla no hace nada.
- [ ] **Horizontal:** al girar se ve la bienvenida completa (título, "¡Prepara tu arco!" e
      "Iniciar") con el botón amarillo "Disparar" abajo a la izquierda y el joystick abajo a
      la derecha.
- [ ] La mira empieza en el centro. Al mover el joystick, la mira se mueve en esa
      dirección: más rápido cuanto más se inclina, y se detiene al soltarlo.
- [ ] La mira no sale de la pantalla aunque se empuje el joystick contra un borde.
- [ ] Al pasar la mira sobre un botón, el botón se aclara y crece un poco.
- [ ] Al tocar "Disparar" sobre "Iniciar" aparece la oferta del tutorial; sobre "Omitir",
      la dificultad; sobre un botón de dificultad, la pantalla de sesión; sobre "Sesión 1",
      empieza el juego. Tocar "Disparar" con la mira en
      el cielo no hace nada.
- [ ] El toque que eligió la sesión no contó como respuesta: el contador dice
      "Pregunta 1 de 10".
- [ ] Las cuatro dianas, el panel de la pregunta y el contador se ven completos.
- [ ] Al disparar a la diana correcta: brilla en verde y el panel dice "¡Muy bien!".
- [ ] Al fallar a propósito: la diana correcta brilla en verde, la elegida no cambia y el
      panel dice "¡Casi! a × b = c". Nada rojo ni "incorrecto".
- [ ] Mientras dura la retroalimentación, "Disparar" no cuenta.
- [ ] Al disparar sale la flecha y, al acertar, el confeti; las dianas aparecen una tras
      otra en cada pregunta.
- [ ] "Pausa" se ve completo arriba a la derecha. Con la mira sobre "Pausa", "Disparar" abre
      el menú; "Seguir jugando" sigue en la misma pregunta y "Terminar sesión" con
      "Sí, salir" regresa a la bienvenida.
- [ ] El tutorial dice "Mueve el joystick de la derecha..." y "toca el botón Disparar".
- [ ] En el engrane, "Mira en celular: Lenta" hace que la mira se mueva más despacio y
      "Rápida" más rápido; al recargar se recuerda.
- [ ] Gira el celular de vertical a horizontal y de regreso varias veces durante el juego:
      las dianas y los paneles nunca se ven estirados, sin necesidad de recargar.
- [ ] Con el primer toque empieza la música y suenan los efectos (si el iPhone tiene el
      interruptor de silencio activado, puede que no suene: desactívalo para probar).
- [ ] Se pueden jugar las 10 preguntas y llegar a "¡Buen trabajo!" con los aciertos.
- [ ] "Jugar de nuevo" lleva a la dificultad.
- [ ] Mover el joystick y disparar al mismo tiempo (dos dedos) funciona.
- [ ] En ningún momento la página hace scroll, zoom, selecciona texto ni abre un menú al
      dejar el dedo presionado.
- [ ] Girar a vertical a mitad de una pregunta muestra el aviso; al volver a horizontal el
      juego sigue en la misma pregunta.

### Meta Quest (WebXR)

**Preparación (en la computadora):**

1. Conecta la computadora y el Quest a la **misma red Wi-Fi**.
2. En la carpeta del proyecto, corre `npm run dev:https -- --host`.
3. Copia la dirección **Network** que muestra la terminal (del tipo
   `https://192.168.1.23:5173`).
4. Si macOS pregunta si permite conexiones entrantes para `node`, responde que sí.

**En el Quest:**

1. Abre el navegador del Quest y escribe la dirección completa, con `https://` y `:5173`.
2. La primera vez aparece un aviso de conexión no privada: elige "Avanzado" y luego
   "Continuar al sitio".

**Checklist:**

- [ ] Fuera de la RV el panel dice "Arquería de multiplicaciones", "Ponte los lentes y
      pulsa" y "Entrar a realidad virtual". **No** hay botones de dificultad. Abajo al centro
      está el botón amarillo "Entrar a realidad virtual".
- [ ] Fuera de la RV **no** aparecen el joystick ni el botón "Disparar".
- [ ] Fuera de la RV, apuntar con el control al panel o a donde estaban los botones y jalar
      el gatillo no hace nada: no se puede elegir dificultad ni jugar.
- [ ] Al pulsar "Entrar a realidad virtual" se entra a los lentes sin errores. El botón HTML
      no se ve dentro, y aparece directamente "¿Quieres ver cómo se juega?" bajo el título,
      sin otro botón "Iniciar". En modo inmersivo no se ve el arco en esta pantalla, solo el
      rayo.
- [ ] "Omitir" abre "Elige la dificultad" con "Fácil", "Intermedio" y "Avanzado". "Volver"
      regresa a la oferta del tutorial (no a la bienvenida).
- [ ] Al elegir una dificultad aparece la pantalla de sesión; "Volver" regresa a la
      dificultad y "Sesión 2" abre el juego con la lista de esa sesión (ver la tabla de
      primeras preguntas). Ya no aparece la oferta del tutorial aquí.
- [ ] En la pausa, "Terminar sesión" y "Sí, salir" llevan a la oferta del tutorial, dentro
      de la RV.
- [ ] Dentro de la RV, las dianas quedan a la altura de los ojos y el panel un poco más
      arriba, de frente. Funciona igual de pie y sentado.
- [ ] De cada control sale una línea blanca, y en el punto donde pega el rayo se ve la mira.
- [ ] Al apuntar a un botón o a una diana, se resalta y crece de forma suave.
- [ ] Al entrar a la RV empieza la música; los efectos suenan como en escritorio.
- [ ] Al cambiar de pantalla hay un fundido de color claro sin que la vista se mueva ni se
      maree.
- [ ] Al disparar, la flecha sale del control y llega a la diana; al acertar, sale confeti.
- [ ] El gatillo de cualquiera de los dos controles dispara; el rayo activo es el del
      último gatillo usado.
- [ ] El gatillo que eligió la sesión no contó como respuesta: el contador dice
      "Pregunta 1 de 10".
- [ ] Los textos del panel, el contador y los números de las dianas se leen sin esfuerzo.
- [ ] Al acertar: la diana correcta brilla en verde y el panel dice "¡Muy bien!".
- [ ] Al fallar a propósito: la diana correcta brilla en verde, la elegida no cambia y el
      panel dice "¡Casi! a × b = c". Nada rojo ni "incorrecto".
- [ ] Se juegan las 10 preguntas y se llega a "¡Buen trabajo!" con los aciertos.
- [ ] "Jugar de nuevo" lleva a la dificultad, dentro de la RV, sin volver a ofrecer el
      tutorial.
- [ ] **Pausa:** en una partida, apunta a "Pausa" (arriba a la derecha) y jala el gatillo;
      aparece el menú. "Seguir jugando" sigue en la misma pregunta; "Configuración" abre las
      opciones y "Volver" regresa; "Terminar sesión" y "Sí, salir" regresan a la oferta del
      tutorial dentro de la RV.
- [ ] **Arco inmersivo (con "Tiro en RV: Inmersivo", el valor por defecto):**
  - [ ] Con "Mano en RV: Derecha", al empezar una partida aparece un arco en la mano
        izquierda. Durante las preguntas no hay rayo ni mira; en los menús, sí.
  - [ ] Acerca la mano derecha a la cuerda y mantén el gatillo: aparece una flecha en el arco
        y el control vibra suave. Lleva la mano hacia atrás: la cuerda se dobla, la flecha se
        tensa y la vibración crece.
  - [ ] Mientras tensas se ve una línea blanca tenue con un punto pequeño al final, que
        muestra la curva hacia la diana sin tapar su número.
  - [ ] Se ven las dos manos como guantes cafés con puño dorado: la izquierda sostiene el
        arco por el mango (la flecha pasa por encima) y nunca lo suelta; la derecha sigue al
        control, abierta, se cierra en pinza al tomar la cuerda, la acompaña al tensar y se
        abre al soltar. También en la práctica del tutorial.
  - [ ] Las manos se esconden con el arco al abrir la pausa, la configuración y "¡Tiempo!".
  - [ ] Con "Mano en RV: Izquierda", las manos se invierten: el arco en la derecha y la
        izquierda tensa.
  - [ ] Suelta el gatillo con poco tensado (menos de un cuarto): no sale la flecha y vuelve a
        su lugar.
  - [ ] Apunta al pasto y suelta: la flecha cae al pasto, desaparece y sigue la misma
        pregunta.
  - [ ] Apunta a una diana con el arco bien tensado: la flecha cae un poco por la gravedad y
        pega; hay un pulso de vibración al soltar. Pasar muy cerca del borde también cuenta.
  - [ ] El botón "Pausa" dice debajo "o botón A". Tensa un poco y aprieta B, X y Y: no pasa
        nada. Aprieta A: se abre la pausa, el arco y la flecha desaparecen y aparece el rayo.
        Aprieta A otra vez: se cierra y vuelve el arco en reposo, en la misma pregunta.
  - [ ] Abre "Configuración" o "Terminar sesión" desde la pausa: tampoco se ve el arco; A
        cierra el menú y regresa al juego.
  - [ ] En la configuración de la pausa elige "Tiro en RV: Simple": aparece "Para cambiar de
        modo, la sesión va a terminar.". "Cancelar" deja Inmersivo; "Terminar y cambiar"
        vuelve a la oferta del tutorial (ya en simple) y la siguiente partida es en simple.
  - [ ] Sin controles (con las manos), dispara al botón "Pausa": se abre la pausa con el rayo.
  - [ ] Cambia a "Mano en RV: Izquierda": el arco pasa a la mano derecha y la izquierda
        jala la cuerda.
  - [ ] Con `?debug=session`, al terminar la consola muestra `shootingMode: "immersive"` y,
        en cada respuesta, `missedShots` con los tiros al pasto de esa pregunta.
- [ ] **Modo simple:** elige "Tiro en RV: Simple" y empieza otra partida: no hay arco, se
      apunta con el rayo y se dispara con el gatillo, como antes. La consola muestra
      `shootingMode: "simple"`.
- [ ] El tutorial en modo inmersivo dice "Acerca tu mano derecha a la cuerda del arco y
      aprieta el gatillo (o junta los dedos)." y luego "Jala hacia atrás, mira la línea
      blanca y suelta el gatillo para disparar."; las prácticas se tiran con el arco y en
      "¡Listo!" dice "Para pausar, aprieta A." En
      simple dice "Apunta con el control..." como antes.
- [ ] Al salir de la RV (botón del sistema del Quest), se vuelve a la vista normal del
      navegador, sin errores, y el botón "Entrar a realidad virtual" reaparece. El panel
      vuelve al aviso "Ponte los lentes y pulsa Entrar a realidad virtual", también si se
      salió a mitad de una partida (esa sesión queda incompleta, con sus respuestas y
      `endReason: "leftVr"`).
- [ ] Se puede volver a entrar a la RV y jugar otra vez.
- [ ] Con `?limite=30&debug=session`, en Inmersivo y en Simple: a los 30 segundos de juego
      aparece "¡Tiempo!" frente a ti con el silbato; el arco y el rayo desaparecen y a los 2
      segundos siguen los resultados. Una pausa con A no adelanta el aviso.
- [ ] Desde el engrane de la dificultad, "Mostrar tiempo de la sesión: Sí": el menú se ve
      completo y los resultados dicen "Tiempo: m:ss" (sin contar las pausas); con
      `?limite=30`, "Aciertos: N" sin "de 10". Cambiarla desde la pausa no termina la sesión.
- [ ] Con `?debug=fps` en la URL, el contador se ve dentro de los lentes y marca alrededor
      de 72 FPS durante toda la sesión.
- [ ] Al girar la cabeza en 360° se ve el escenario completo: montañas en todo el horizonte,
      el castillo al frente a la izquierda con su camino, una isla flotante a la derecha con
      su cascada y otra atrás a la izquierda, nubes a los lados y atrás. Al frente solo el
      panel y las dianas.
- [ ] En cualquier pantalla, a los 20 segundos un dragón pequeño da una vuelta completa
      alrededor, más lejos que las montañas y más alto que sus picos (voltea para seguirlo);
      enfrente pasa por encima del panel y las dianas. Luego desaparece casi un minuto y
      vuelve a dar otra vuelta en sentido contrario. Nunca baja a la altura del panel.
- [ ] Las líneas de los controles se ven blancas.
- [ ] Con `?debug=fps`, el contador sigue cerca de 72 FPS en el juego, también cuando pasa
      el dragón y al salir el confeti.
- [ ] Con `?debug=fps`, en la bienvenida, en el juego mirando al frente y girando 360° con
      el escenario 2.0, el contador no baja de 72 FPS. Si baja, repite con
      `?debug=fps&ocultar=<pieza>` (una a la vez) y anota cuál lo sube.
- [ ] Con audífonos o el audio de los lentes, voltea hacia la cascada grande (atrás a la
      derecha): el agua se oye más fuerte de ese lado. Los pájaros se oyen desde distintas
      direcciones. Al bajar "Música" en la configuración, el ambiente también baja.
- [ ] El piso queda bajo los pies y las dianas a la altura de los ojos (el ajuste de altura
      sigue funcionando con el terreno).

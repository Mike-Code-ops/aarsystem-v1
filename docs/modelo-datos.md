# Modelo de datos

Los principios de protección que guían este modelo están en
[proteccion-datos.md](proteccion-datos.md).

## 1. Tablas

Nombres en inglés para coincidir con el código.

### researchers

Quién puede usar el sistema.

| Campo      | Tipo        | Notas                      |
| ---------- | ----------- | -------------------------- |
| user_id    | uuid, PK    | Referencia a `auth.users`. |
| created_at | timestamptz |                            |

### participants

| Campo       | Tipo        | Notas                                                    |
| ----------- | ----------- | -------------------------------------------------------- |
| id          | uuid, PK    |                                                          |
| code        | text, único | Formato `NE01` o `NC01`. Validado con expresión regular. |
| study_group | text        | `experimental` o `control`.                              |
| created_at  | timestamptz |                                                          |

### sessions

Una sesión de juego (solo grupo experimental).

| Campo                 | Tipo        | Notas                                                                                                                                                                                                                                                                                                     |
| --------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| id                    | uuid, PK    | Generado en el dispositivo.                                                                                                                                                                                                                                                                               |
| participant_id        | uuid, FK    |                                                                                                                                                                                                                                                                                                           |
| session_number        | int         | 1, 2, 3… para seguir el progreso.                                                                                                                                                                                                                                                                         |
| factor_set            | text        | `2-5-10`, `3-4` o `6-7-8-9`.                                                                                                                                                                                                                                                                              |
| exercise_list         | text        | Id de la lista fija usada, con formato `<grupo>-<variante>` (por ejemplo `2-5-10-A`; ver sección 2). Es la misma que recibe el grupo de control en esa sesión.                                                                                                                                            |
| device                | text        | `xr`, `mobile` o `desktop`.                                                                                                                                                                                                                                                                               |
| shooting_mode         | text        | `immersive` (arco con las dos manos, solo en RV) o `simple` (rayo y gatillo; siempre en escritorio y celular). Se fija al empezar la sesión y no cambia. Ver [ADR-0025](adr/0025-arco-inmersivo.md).                                                                                                      |
| goal                  | int         | Meta de aciertos configurada (por ejemplo 7).                                                                                                                                                                                                                                                             |
| app_version           | text        | Versión del juego usada.                                                                                                                                                                                                                                                                                  |
| status                | text        | `complete` (respondió las 10 preguntas) o `incomplete` (salió antes con "Pausa" y "Terminar sesión", al salir de la RV, al cambiar de modo de tiro o al acabarse los 10 minutos de juego). Ver [ADR-0023](adr/0023-salir-de-la-sesion.md).                                                                |
| stopped_at_question   | int, nulo   | Solo si es `incomplete`: la pregunta (1 a 10) en la que se quedó. Las respuestas que dio antes se guardan igual en `responses`.                                                                                                                                                                           |
| end_reason            | text, nulo  | Solo si es `incomplete`: por qué terminó antes. `quit` (salió desde la pausa con "Terminar sesión"), `leftVr` (salió de la RV) o `modeChange` (cambió "Tiro en RV" a mitad de la sesión) o `timeUp` (se acabaron los 10 minutos de juego activo; ver [ADR-0026](adr/0026-limite-de-tiempo-invisible.md)). |
| started_at / ended_at | timestamptz |                                                                                                                                                                                                                                                                                                           |

### responses

Una fila por pregunta respondida.

| Campo              | Tipo        | Notas                                                                                                                                                                                                                                                                                                      |
| ------------------ | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| id                 | uuid, PK    | Generado en el dispositivo; evita duplicados al sincronizar.                                                                                                                                                                                                                                               |
| session_id         | uuid, FK    |                                                                                                                                                                                                                                                                                                            |
| question_index     | int         | 1 a 10.                                                                                                                                                                                                                                                                                                    |
| factor_a, factor_b | int         |                                                                                                                                                                                                                                                                                                            |
| correct_answer     | int         |                                                                                                                                                                                                                                                                                                            |
| options            | int[]       | Las cuatro opciones mostradas, en el orden fijo de la lista.                                                                                                                                                                                                                                               |
| chosen             | int         | Opción elegida.                                                                                                                                                                                                                                                                                            |
| is_correct         | boolean     |                                                                                                                                                                                                                                                                                                            |
| response_ms        | int         | Tiempo desde que las cuatro dianas terminaron de aparecer (antes no se puede disparar) hasta el disparo que pega en una diana, sin contar el tiempo con el menú de pausa o la configuración abiertos. Los tiros fallidos anteriores sí cuentan en este tiempo. La práctica del tutorial nunca se registra. |
| missed_shots       | int         | Flechas que no pegaron en ninguna diana antes de esta respuesta (solo en modo `immersive`; en `simple` siempre 0).                                                                                                                                                                                         |
| answered_at        | timestamptz |                                                                                                                                                                                                                                                                                                            |

### assessments

Pretest y postest de ambos grupos (se aplican en papel y se capturan).

| Campo          | Tipo     | Notas                   |
| -------------- | -------- | ----------------------- |
| id             | uuid, PK |                         |
| participant_id | uuid, FK |                         |
| kind           | text     | `pretest` o `posttest`. |
| score          | int      |                         |
| max_score      | int      |                         |
| applied_on     | date     |                         |

### control_sheets

Hoja de ejercicios del grupo de control, por sesión.

| Campo          | Tipo     | Notas                                                     |
| -------------- | -------- | --------------------------------------------------------- |
| id             | uuid, PK |                                                           |
| participant_id | uuid, FK |                                                           |
| session_number | int      |                                                           |
| factor_set     | text     | Mismo conjunto que el grupo experimental.                 |
| exercise_list  | text     | Misma lista fija que el grupo experimental en esa sesión. |
| correct        | int      |                                                           |
| total          | int      |                                                           |
| minutes        | int      | Tiempo dedicado.                                          |
| applied_on     | date     |                                                           |

Lo que no se guarda: promedios, varianzas ni índices. Se calculan en el análisis a partir de
los datos crudos.

## 2. Listas fijas de ejercicios

Las multiplicaciones de cada sesión no se guardan en una tabla: vienen de listas fijas
definidas en el código (`src/core/exerciseLists.ts`), ver
[ADR-0016](adr/0016-grupos-de-factores.md).

- **Id de lista:** `<grupo>-<variante>`. El grupo es el id del conjunto de factores
  (`2-5-10` Fácil, `3-4` Intermedio o `6-7-8-9` Avanzado) y la variante indica la sesión:

  | Sesión | Variante | Fácil      | Intermedio | Avanzado    |
  | ------ | -------- | ---------- | ---------- | ----------- |
  | 1      | `A`      | `2-5-10-A` | `3-4-A`    | `6-7-8-9-A` |
  | 2      | `B`      | `2-5-10-B` | `3-4-B`    | `6-7-8-9-B` |
  | 3      | `C`      | `2-5-10-C` | `3-4-C`    | `6-7-8-9-C` |

- **Misma lista por sesión:** todos los niños de una dificultad juegan la misma lista en la
  misma sesión, y la hoja del grupo de control de esa sesión usa esa misma lista.
- **Contenido fijo:** cada lista tiene 10 ejercicios con sus factores, su resultado y las
  cuatro opciones **en un orden fijo**. Todos los niños que juegan una lista ven exactamente
  las mismas preguntas y las mismas opciones, en el mismo orden.
- Por eso `sessions.exercise_list` basta para saber qué se preguntó, y `responses.options`
  repite las opciones de la lista para que cada respuesta se pueda analizar sola.
- El grupo de control recibe en papel la misma lista (`control_sheets.exercise_list`).

## 3. Relaciones

```
researchers            (controla el acceso)

participants ─┬─< sessions ─< responses
              ├─< assessments
              └─< control_sheets
```

## 4. Reglas de acceso (RLS)

- RLS activado en todas las tablas.
- Política única por tabla: permitido si `auth.uid()` existe en `researchers`.
- Sin políticas para el rol `anon`: sin sesión no se lee ni escribe nada.
- La llave `anon` del frontend es pública por diseño; la protección real son estas reglas.

## 5. Exportación

Una vista o consulta que une `participants`, `sessions` y `responses` y se descarga en CSV
para el análisis. Solo contiene códigos.

## 6. Pendientes

- Confirmar si habrá cuestionario de caritas (Smileyometer) y agregar su tabla.
- Definir cuánto tiempo se conservan los datos y cuándo se borran.
- Verificar la ley de protección de datos aplicable.

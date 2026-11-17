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

| Campo                 | Tipo        | Notas                                                                                                               |
| --------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------- |
| id                    | uuid, PK    | Generado en el dispositivo.                                                                                         |
| participant_id        | uuid, FK    |                                                                                                                     |
| session_number        | int         | 1, 2, 3… para seguir el progreso.                                                                                   |
| factor_set            | text        | `2-5-10`, `3-4` o `6-7-8-9`.                                                                                        |
| exercise_list         | text        | Identificador de la lista fija de multiplicaciones usada. Es la misma que recibe el grupo de control en esa sesión. |
| device                | text        | `xr`, `mobile`, `desktop`, `cardboard`.                                                                             |
| goal                  | int         | Meta de aciertos configurada (por ejemplo 7).                                                                       |
| app_version           | text        | Versión del juego usada.                                                                                            |
| started_at / ended_at | timestamptz |                                                                                                                     |

### responses

Una fila por pregunta respondida.

| Campo              | Tipo        | Notas                                                        |
| ------------------ | ----------- | ------------------------------------------------------------ |
| id                 | uuid, PK    | Generado en el dispositivo; evita duplicados al sincronizar. |
| session_id         | uuid, FK    |                                                              |
| question_index     | int         | 1 a 10.                                                      |
| factor_a, factor_b | int         |                                                              |
| correct_answer     | int         |                                                              |
| options            | int[]       | Las cuatro opciones mostradas.                               |
| chosen             | int         | Opción elegida.                                              |
| is_correct         | boolean     |                                                              |
| response_ms        | int         | Tiempo desde que aparece la pregunta hasta el disparo.       |
| answered_at        | timestamptz |                                                              |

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

## 2. Relaciones

```
researchers            (controla el acceso)

participants ─┬─< sessions ─< responses
              ├─< assessments
              └─< control_sheets
```

## 3. Reglas de acceso (RLS)

- RLS activado en todas las tablas.
- Política única por tabla: permitido si `auth.uid()` existe en `researchers`.
- Sin políticas para el rol `anon`: sin sesión no se lee ni escribe nada.
- La llave `anon` del frontend es pública por diseño; la protección real son estas reglas.

## 4. Exportación

Una vista o consulta que une `participants`, `sessions` y `responses` y se descarga en CSV
para el análisis. Solo contiene códigos.

## 5. Pendientes

- Confirmar si habrá cuestionario de caritas (Smileyometer) y agregar su tabla.
- Definir dónde viven las listas fijas de ejercicios (archivo en el código o tabla propia).
- Definir cuánto tiempo se conservan los datos y cuándo se borran.
- Verificar la ley de protección de datos aplicable.

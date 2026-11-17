# Protección de datos

El sistema registra resultados de niños de tercer grado de primaria. Estos son los principios
que se aplican a todo lo que guarda. Las tablas concretas están en
[modelo-datos.md](modelo-datos.md).

## Principios

1. **Minimización.** Solo se guarda lo que el estudio necesita: códigos, grupo, respuestas,
   tiempos y puntajes. Nada de nombre, edad, fecha de nacimiento, escuela, foto ni texto libre.
2. **Seudonimización.** Cada niño es un código (`NE01` experimental, `NC01` control).
   La lista que une código y nombre se guarda en papel con la docente, fuera del sistema y
   del repositorio.
3. **Acceso restringido.** Solo la cuenta del investigador lee y escribe. No hay acceso anónimo.
4. **Cifrado.** En tránsito con HTTPS/TLS; en reposo, el que aplica Supabase a la base de datos.
   Las contraseñas las guarda Supabase Auth con hash (no las almacena en claro).
5. **Credenciales fuera del código.** Variables de entorno en Vercel y en `.env.local`.
6. **Consentimiento.** Consentimiento informado de padres o tutores, asentimiento del niño y
   autorización de la escuela, antes de cualquier sesión.
7. **Marco legal.** Por verificar qué ley aplica (CIMAT es un centro público de investigación).
   No se cita ninguna norma hasta confirmarla.

## Conservación y borrado

Por definir: cuánto tiempo se conservan los datos y cuándo se borran sigue pendiente.

# aarsystem-v1

Prototipo de entorno de realidad virtual para practicar multiplicación con alumnos de tercer
grado de primaria. Es parte de una tesis de maestría.

El juego es de tiro con arco: el niño ve una multiplicación en un panel flotante y dispara a
la diana que tiene el resultado correcto. Funciona en Meta Quest (WebXR), en celular
(joystick táctil) y en escritorio (teclado y mouse).

Estado: en desarrollo. Por ahora el proyecto muestra una escena mínima con cielo y piso.

## Stack

- TypeScript y Three.js, con WebXR para el modo inmersivo
- Vite para desarrollo y compilación
- nipplejs para el joystick táctil
- Supabase como backend (base de datos y autenticación)
- Vercel como hosting y GitHub Actions como CI

## Cómo correrlo

Requiere Node.js 22.12 o superior.

```bash
npm install
npm run dev
```

Abre la URL que muestra la terminal (por defecto `http://localhost:5173`).

Otros comandos:

```bash
npm run build     # compila a dist/
npm run preview   # sirve la versión compilada
```

## Estructura

```
src/
├─ scenes/   presentación: escenas de Three.js
├─ input/    entrada: mouse, táctil y controles de XR
├─ core/     dominio: ejercicios y sesión, sin Three.js ni Supabase
├─ data/     cola local, cliente de Supabase y sincronización
└─ main.ts   punto de entrada
docs/        documentación del proyecto
```

## Documentación

- [Arquitectura](docs/arquitectura.md)
- [Modelo de datos](docs/modelo-datos.md)
- [Protección de datos](docs/proteccion-datos.md)
- [Pruebas](docs/pruebas.md)
- [Despliegue](docs/despliegue.md)
- [Decisiones de arquitectura (ADR)](docs/adr/README.md)

Para reportar un problema de seguridad, consulta [SECURITY.md](SECURITY.md).

## Licencia

Copyright (c) 2026 José Manuel De Ávila Herrera. Todos los derechos reservados. El código se
publica solo como referencia académica; ver [LICENSE](LICENSE).

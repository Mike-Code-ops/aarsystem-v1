# Pruebas

## 1. Qué se prueba

Solo lo que importa para el estudio:

- Generador de ejercicios: productos correctos, cuatro opciones distintas, la correcta
  siempre incluida, factores del conjunto elegido.
- Sesión: diez preguntas, conteo de aciertos, registro del tiempo.
- Cola local: no pierde registros y no duplica al sincronizar.

Las escenas 3D se prueban a mano en los tres dispositivos, con el checklist de la sección 4.

## 2. Pruebas unitarias

Vitest sobre la capa `src/core/`. Por definir en D1.

## 3. Pruebas de integración

Capa `src/data/` contra Supabase local. Por definir en D7.

## 4. Checklist manual por dispositivo

### Escritorio (teclado y mouse)

Por definir en D3.

### Celular (joystick táctil)

Por definir en D5.

### Meta Quest (WebXR)

Por definir en D6.

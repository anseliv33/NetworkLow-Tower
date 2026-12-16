# Evidencias por sesión

Capturas y archivos que respaldan cada actividad del cronograma.

| Sesión | Actividad | Responsable | Carpeta |
| --- | --- | --- | --- |
| 8 | Página web | Ivan Anselmi | `sesion-08-pagina-web/` |
| 9 | Three.js | Ivan Anselmi | `sesion-09-threejs/` |
| — | Modelos 3D en Blender (capas 1–3) | Modelado | `modelos-blender/` |
| — | Cinemáticas de fallo en el sitio (capas 1–7) | Ivan Anselmi | `cinematicas-fallo/` |

Los demás integrantes pueden crear su carpeta con el mismo formato (`sesion-NN-actividad/`).

## `cinematicas-fallo/`

Animaciones de fallo de `blender/fallos/` reproducidas en el sitio al pulsar "Simular fallo".
Todas las capturas son del mismo momento (60 % de cada animación).

| Archivo | Qué muestra |
| --- | --- |
| `desk-capaN-fallo.png` | El reproductor del sitio (Chromium, 1280 × 800) |
| `blender-capaN-fallo.png` | El mismo cuadro renderizado con EEVEE en Blender, como referencia |
| `comparacion-blender-vs-web.png` | Las siete capas lado a lado: Blender a la izquierda, sitio a la derecha |
| `panel-capaN-resultado.png` | El panel de la capa tras cerrar la animación ("Fallo detectado") |

Las capturas del sitio se generan con `SMOKE_SHOTS=carpeta npm run smoke:fallos`.

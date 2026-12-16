# Archivos fuente de Blender

| Archivo | Exportado a |
| --- | --- |
| `Torre_OSI.blend` | `public/assets/models/tower/torre.glb` |
| `Capa_1_Nivel_Fisico.blend` … `Capa_7_Aplicacion.blend` | `public/assets/models/floors/capa-1.glb` … `capa-7.glb` |
| `fallos/Capa_1_Fallo.blend` … `fallos/Capa_7_Fallo.blend` | `public/assets/models/fallos/capa-1-fallo.glb` … `capa-7-fallo.glb` (con `export_fallos.py`, ver abajo) |

Las copias de seguridad `*.blend1` están en `.gitignore`. Los nombres se copiaron sin tildes
(`Capa_5_Sesión.blend` → `Capa_5_Sesion.blend`, etc.). Las capturas del proceso están en
`docs/evidence/modelos-blender/`.

El sitio **no** lee estos archivos: usa los `.glb` exportados en `public/assets/models/`
(ver "Cómo integrar modelos de Blender" en el README principal y `public/assets/models/floors/README.md`).

`Capa_7_Aplicacion.blend` se ajustó para que el piso 7 quepa en la torre: su sala estaba estirada
(escala X 1,9 → 8,6 m de ancho) y ahora tiene el mismo tamaño que las demás (4,5 × 4,5 m). Los cuatro grupos
de contenido (`Piso7_Obj1` … `Piso7_Obj4`) se movieron juntos, como un bloque: girados 42° sobre el eje Z y
escalados a 0,68 desde el suelo, así el flujo terminales → gateway → servicios conserva su forma y sus
animaciones, y queda de frente a la cámara del sitio. La versión original está en el historial de git.

Para re-exportar: **Archivo → Exportar → glTF 2.0**, formato *glTF Binary (.glb)*, con las opciones por
defecto (sin aplicar modificadores). Con esas opciones, `Capa_1_Nivel_Fisico.blend` da un `.glb` idéntico al
que está en `public/assets/models/floors/capa-1.glb` (comprobado con Blender 5.3).

## Cinemáticas de fallo (`fallos/`)

Una animación de fallo por capa, que el sitio reproduce al pulsar "Simular fallo". **No** se exportan desde el
menú de Blender: hay que usar `export_fallos.py` (desde la raíz del repositorio, `npm run export:fallos`), que
trabaja en memoria sin modificar el `.blend` y:

- hornea la restricción *Track To* de las cámaras (capas 1–3) y los textos HUD hijos de la cámara (capas 2–3);
- guarda por cuadro la lente / escala ortográfica y la visibilidad animada (`hide_render`, capas 4–7), que glTF
  no anima: el sitio las aplica desde los `extras` del GLB;
- convierte el cable de la capa 1 (curva con modificador *Hook*) en una malla con shape keys animadas;
- exporta las luces sin el factor fotométrico (si no, las luces puntuales salen ~700× más fuertes);
- comprime las mallas con Draco.

Las luces de área de Blender no existen en glTF; el sitio pone en su lugar una luz frontal y un entorno de estudio.

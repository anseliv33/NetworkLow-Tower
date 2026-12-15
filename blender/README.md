# Archivos fuente de Blender

| Archivo | Exportado a |
| --- | --- |
| `Torre_OSI.blend` | `public/assets/models/tower/torre.glb` |
| `Capa_1_Nivel_Fisico.blend` … `Capa_7_Aplicacion.blend` | `public/assets/models/floors/capa-1.glb` … `capa-7.glb` |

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

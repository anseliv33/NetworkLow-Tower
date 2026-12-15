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

> `Capa_1_Nivel_Fisico.blend` se guardó 18 minutos después de exportar su `.glb` (el recorrido de la
> fibra óptica cambió un poco). El sitio usa el `.glb` tal como se entregó; re-exportarlo para incluir ese cambio.

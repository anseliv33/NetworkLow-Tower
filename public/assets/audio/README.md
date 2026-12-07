# Audio

| Carpeta | Contenido sugerido |
| --- | --- |
| `ui/` | Tonos de confirmación (éxito) y alarmas breves (fallo) |
| `sfx/` | Ruido eléctrico de la Capa Física, sonidos mecánicos de la cápsula |
| `ambient/` | Ambiente de sala de servidores (en bucle) |

Formatos recomendados: `.mp3` o `.ogg`, 44.1 kHz. Los navegadores solo permiten reproducir audio
después de la primera interacción: usar el evento `app:start` (botón "Comenzar") para crear el
`AudioListener` / `AudioContext`. Los eventos para sincronizar sonidos están en el README principal.

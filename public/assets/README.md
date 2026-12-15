# public/assets — carpetas de integración

Todo lo que se copie aquí se sirve tal cual desde la raíz del sitio
(`public/assets/models/tower/torre.glb` → `/assets/models/tower/torre.glb`). No hace falta tocar código
para reemplazar un modelo: basta con usar el nombre de archivo que indica `src/data/assetManifest.js`.

| Carpeta | Contenido | Responsable |
| --- | --- | --- |
| `models/tower/` | Torre modular de siete pisos | Modelado |
| `models/floors/` | Un piso completo por capa (`capa-1.glb` … `capa-7.glb`): sala + dispositivos + animaciones | Modelado |
| `models/devices/` | Cápsula; firewall (provisional). Los demás dispositivos vienen dentro de `models/floors/capa-N.glb` | Modelado / Rigging |
| `models/characters/` | Usuario emisor, administrador de red, manos articuladas | Rigging |
| `models/external/` | Rack, estación de trabajo, cables, monitor, silla (modelos externos optimizados) | Modelado |
| `audio/` | Efectos y ambiente sonoro | Interactividad |
| `textures/` | Texturas o HDRI que no estén incrustadas en los GLB | Materiales |
| `images/` | Imágenes de la galería y del storyboard | Todos |

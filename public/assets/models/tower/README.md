# Torre

| Archivo | Modelo |
| --- | --- |
| `torre.glb` | Torre modular de siete pisos (exportada de `blender/Torre_OSI.blend`) |

- Origen en el centro de la base. Plataforma de 6 × 6 × 0,2 m; el suelo del piso 1 en y = 0,19.
- Cada piso es una sala de 4,5 × 4,5 × 3 m, separadas 2,99 m (piso N empieza en y = 0,19 + (N − 1) × 2,99).
  Estas medidas están en `FLOOR_HEIGHT` / `TOWER_BASE_Y` de `src/data/assetManifest.js`.
- Dejar libre la columna central (x = 0, z = 0, radio ≈ 1 m): por ahí viaja la cápsula.
- Sin dispositivos dentro: esos se exportan por separado en `../devices/`.

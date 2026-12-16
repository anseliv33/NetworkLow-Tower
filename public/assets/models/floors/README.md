# Pisos completos (uno por capa)

| Archivo | Fuente (`blender/`) | Contenido |
| --- | --- | --- |
| `capa-1.glb` | `Capa_1_Nivel_Fisico.blend` | Emisor, receptor, fibra óptica con bits animados |
| `capa-2.glb` | `Capa_2_Nivel_Enlace_Datos.blend` | Switch de 24 puertos, cajas de parcheo, trama animada |
| `capa-3.glb` | `Capa_3_Nivel_Red.blend` | Router/switch, toma de pared, paquetes IP animados |
| `capa-4.glb` | `Capa_4_Transporte.blend` | Aparato central, segmentación, canales TCP/UDP |
| `capa-5.glb` | `Capa_5_Sesion.blend` | Terminales de sesión, canal, indicador de estado |
| `capa-6.glb` | `Capa_6_Presentacion.blend` | Datos en bruto, arco de cifrado, procesador, datos cifrados |
| `capa-7.glb` | `Capa_7_Aplicacion.blend` | Terminales, flujo solicitud/respuesta, gateway API, servicios (ajustado a 4,5 m, ver `blender/README.md`) |

Cada archivo trae su propia sala (nodo `Piso_1_Fisica`, 4,5 × 4,5 × 3 m). El sitio:

- **alinea** el suelo de esa sala con el piso que le toca (`alignTo` en el manifiesto), así no importa a qué
  altura se exportó en Blender (la mayoría está en z = 4,74; la capa 2 en z = 3,17);
- **oculta** la sala equivalente de `tower/torre.glb` y los dispositivos provisionales de ese piso;
- **reproduce en bucle** todas las acciones del archivo juntas, como un solo clip (`loopAll`).

Todas las salas miden 4,5 × 4,5 m, como las de `Torre_OSI.blend`; `npm run smoke:models` falla si algún
piso se sale de esa planta.

La galería lista cada dispositivo por separado: en `src/data/assetManifest.js` cada uno es una entrada
con `partOf: 'capa-N'` y `nodes` (los nombres de los objetos raíz en Blender, p. ej. `Piso2_Obj1_Switch24`).
No tienen archivo propio. **Si se renombra un objeto en Blender, hay que cambiar también su `nodes`**;
`npm run smoke:models` avisa si falta alguno.

Al re-exportar: **glTF Binary (.glb)**, +Y Up, con animaciones. Mantener el nodo `Piso_1_Fisica`
(o cambiar `alignTo` en `src/data/assetManifest.js`).

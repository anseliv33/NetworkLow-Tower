/**
 * Re-exporta las siete cinemáticas de fallo (npm run export:fallos).
 *
 * blender/fallos/Capa_N_Fallo.blend → public/assets/models/fallos/capa-N-fallo.glb
 * con blender/export_fallos.py. Usa la variable BLENDER si está definida; si no, `blender`
 * del PATH o la instalación por defecto de Windows.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const candidates = [
  process.env.BLENDER,
  'blender',
  'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe',
  '/Applications/Blender.app/Contents/MacOS/Blender',
].filter(Boolean);
const blender = candidates.find((b) => b === 'blender' ? tryRun(b) : existsSync(b));
if (!blender) {
  console.error('No se encontró Blender. Define BLENDER=/ruta/a/blender');
  process.exit(1);
}

function tryRun(b) {
  try {
    execFileSync(b, ['--version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

for (let n = 1; n <= 7; n++) {
  const src = `blender/fallos/Capa_${n}_Fallo.blend`;
  const out = `public/assets/models/fallos/capa-${n}-fallo.glb`;
  console.log(`${src} → ${out}`);
  execFileSync(blender, ['-b', src, '--python', 'blender/export_fallos.py', '--', out], { stdio: ['ignore', 'ignore', 'inherit'] });
}

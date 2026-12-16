/**
 * Smoke test de los modelos de Blender (npm run smoke:models).
 *
 * Arranca Vite en local, abre el sitio en Chromium y comprueba con la escena real:
 *  - torre.glb y los 7 pisos (floors/capa-N.glb) cargan como GLB, no como placeholder;
 *  - cada piso queda alineado sobre su suelo, cabe en la planta de 4,5 m y su animación avanza;
 *  - las salas duplicadas de torre.glb y los placeholders de dispositivos se ocultan;
 *  - cada dispositivo de la galería (entradas `partOf`) apunta a objetos reales de su piso,
 *    y "Ver" lleva la cámara a ese objeto sin subirla por encima del piso;
 *  - los personajes y modelos externos sin .glb no muestran nada (escena, galería, créditos);
 *  - "Simular éxito" en la Capa 1 termina y muestra el resultado;
 *  - no hay errores en la consola.
 * Imprime PASS/FAIL por comprobación y sale con código 1 si alguna falla.
 */
import { chromium } from 'playwright';
import { createServer } from 'vite';

const PORT = 5199;
const URL = `http://localhost:${PORT}/`;
let failures = 0;
const check = (ok, label, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};

let server;
let serverLog = '';
const logger = { info: (m) => (serverLog += m + '\n'), warn: (m) => (serverLog += m + '\n'), warnOnce: () => {}, error: (m) => (serverLog += m + '\n'), clearScreen: () => {}, hasWarned: false, hasErrorLogged: () => false };

let browser;
try {
  server = await createServer({ server: { port: PORT, strictPort: true }, customLogger: logger, logLevel: 'info' });
  await server.listen();
  browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto(URL);
  await page.getByRole('button', { name: 'Comenzar' }).waitFor({ timeout: 60000 });
  await page.waitForFunction(() => window.networkLow?.assets, null, { timeout: 60000 });
  // La escena está en pausa detrás de la pantalla de carga: se arranca antes de medir animaciones.
  await page.getByRole('button', { name: 'Comenzar' }).click();

  const state = await page.evaluate(async () => {
    const { assets } = window.networkLow;
    const floors = [];
    for (let n = 1; n <= 7; n++) {
      const a = assets.get(`capa-${n}`);
      const b = window.networkLow.boxOf(a.object, true); // precisa: la caja rápida exagera piezas giradas
      const halfWidth = Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z);
      floors.push({ n, glb: !a.isPlaceholder, clips: a.animations.length, y: a.object.position.y, halfWidth, t0: a.actions.ciclo?.time ?? -1 });
    }
    await new Promise((r) => setTimeout(r, 1500));
    floors.forEach((f) => (f.t1 = assets.get(`capa-${f.n}`).actions.ciclo?.time ?? -1));
    // Cápsula: su caja (con el vaivén de ±0,08 m) en cada piso no debe tocar ningún
    // dispositivo de ese piso (se excluye la sala: el nodo Piso_1_Fisica y sus mallas).
    const { capsule } = window.networkLow;
    const capBox = window.networkLow.boxOf(capsule.object);
    const capFloorOffset = capBox.min.y - capsule.object.position.y;
    const capHeight = capBox.max.y - capBox.min.y;
    const clashes = [];
    for (let n = 1; n <= 7; n++) {
      const a = assets.get(`capa-${n}`);
      const shell = a.object.getObjectByName('Piso_1_Fisica');
      const floorY = 0.19 + (n - 1) * 2.99;
      const min = { x: capBox.min.x, y: floorY + capsule.offsetY + capFloorOffset - 0.08, z: capBox.min.z };
      const max = { x: capBox.max.x, y: min.y + capHeight + 0.16, z: capBox.max.z };
      const inShell = (o) => { for (let p = o; p; p = p.parent) if (p === shell) return true; return false; };
      a.object.traverse((o) => {
        if (!o.isMesh || inShell(o)) return;
        const b = window.networkLow.boxOf(o, false);
        if (b.min.x < max.x && b.max.x > min.x && b.min.y < max.y && b.max.y > min.y && b.min.z < max.z && b.max.z > min.z)
          clashes.push(`capa-${n}:${o.name}`);
      });
    }
    // Dispositivos enlazados: todos sus nodos existen y son parte del GLB de su piso.
    const devices = [...assets.values()].filter((a) => a.entry.partOf).map((a) => {
      const host = assets.get(a.entry.partOf).object;
      const inHost = (o) => { for (let p = o; p; p = p.parent) if (p === host) return true; return false; };
      return { id: a.entry.id, ok: !!a.linked && a.parts.length === a.entry.nodes.length && a.parts.every(inHost) };
    });
    const tower = assets.get('torre');
    // Lo único provisional que puede verse es la cápsula (aún sin capsula.glb).
    const visibleStandIns = [...assets.values()]
      .filter((a) => a.isPlaceholder && a.entry.id !== 'capsula' && a.object.visible && !a.superseded)
      .map((a) => a.entry.id);
    return {
      devices,
      visibleStandIns,
      clashes,
      towerGlb: !tower.isPlaceholder,
      hiddenShells: tower.object.children.filter((o) => !o.visible).length,
      superseded: [...assets.values()].filter((a) => a.superseded && a.object.visible).length,
      floors,
    };
  });

  check(state.towerGlb, 'torre.glb carga como GLB');
  check(state.clashes.length === 0, 'la cápsula no choca con dispositivos en ningún piso', state.clashes.slice(0, 5).join(', '));
  check(state.hiddenShells === 7, 'salas duplicadas de torre.glb ocultas', `${state.hiddenShells}/7`);
  check(state.superseded === 0, 'placeholders de dispositivos reemplazados ocultos');
  for (const f of state.floors) {
    const expectedY = 0.19 + (f.n - 1) * 2.99;
    check(f.glb, `capa-${f.n}.glb carga como GLB`, `${f.clips} clips`);
    check(Math.abs(f.y - expectedY) < 0.01, `capa-${f.n} alineada a su piso`, `y=${f.y.toFixed(2)}`);
    // Las salas de Torre_OSI.blend miden 4,5 × 4,5 m: nada del piso debe salir de ±2,25 m.
    check(f.halfWidth <= 2.26, `capa-${f.n} cabe en la planta de la torre`, `±${f.halfWidth.toFixed(2)} m`);
    check(f.t1 !== f.t0 && f.t1 >= 0, `capa-${f.n} animación en bucle avanza`, `${f.t0.toFixed(2)}→${f.t1.toFixed(2)}`);
  }

  const badDevices = state.devices.filter((d) => !d.ok).map((d) => d.id);
  check(state.devices.length > 0 && badDevices.length === 0, 'dispositivos de la galería enlazados a su piso', badDevices.length ? badDevices.join(', ') : `${state.devices.length} dispositivos`);

  check(state.visibleStandIns.length === 0, 'sin figuras provisionales fuera de la torre', state.visibleStandIns.join(', '));

  await page.goto(`${URL}#/galeria`);
  await page.locator('[data-view]').first().waitFor();
  const reserved = await page.locator('.badge--personaje, .badge--externo').count();
  check(reserved === 0, 'Galería: sin tarjetas de personajes ni externos sin modelo', `${reserved} tarjetas`);
  // Sondeo con temporizador: el predeterminado (por cuadro) se queda sin cuadros en Chromium sin GPU.
  const settled = () => page.waitForFunction(() => window.networkLow.cameraRig.flight === null, null, { timeout: 60000, polling: 250 });
  await settled(); // primero termina el vuelo a la vista general de la galería
  await page.locator('[data-view="switch"]').click();
  await page.waitForFunction(() => window.networkLow.cameraRig.flight !== null, null, { timeout: 5000 }).catch(() => {});
  await settled();
  const view = await page.evaluate(() => {
    const { assets, cameraRig, sm } = window.networkLow;
    const box = window.networkLow.boxOf(assets.get('switch').object);
    const c = box.getCenter(box.min.clone());
    return { dist: cameraRig.controls.target.distanceTo(c), camY: sm.camera.position.y, listed: document.querySelectorAll('[data-view]').length };
  });
  check(view.dist < 0.05, 'Galería: "Ver" encuadra el switch del piso 2', `objetivo a ${view.dist.toFixed(2)} m`);
  // Debajo de la losa del piso 3 (y ≈ 6,17): si no, el techo taparía el dispositivo.
  check(view.camY < 0.19 + 2 * 2.99, 'Galería: la cámara queda dentro de la altura del piso 2', `y=${view.camY.toFixed(2)}`);

  await page.goto(`${URL}#/creditos`);
  await page.getByRole('heading', { name: 'Créditos' }).waitFor();
  const licences = await page.getByRole('heading', { name: 'Modelos externos y licencias' }).count();
  check(licences === 0, 'Créditos: sin tabla de licencias vacía');

  await page.goto(`${URL}#/capa/1`);
  await page.getByRole('button', { name: /Simular éxito/ }).click();
  const result = page.getByText(/Transmisión exitosa/);
  await result.waitFor({ timeout: 30000 }).catch(() => {});
  check(await result.isVisible(), 'Capa 1: "Simular éxito" muestra el resultado');

  check(errors.length === 0, 'sin errores en consola', errors.slice(0, 3).join(' | '));
} catch (err) {
  check(false, 'el smoke test se ejecutó', err.message);
  console.log('--- salida de Vite ---\n' + serverLog);
} finally {
  await browser?.close();
  await server?.close();
}

console.log(failures ? `\n${failures} comprobación(es) fallaron` : '\nTodo OK');
process.exit(failures ? 1 : 0);

/**
 * Smoke test de las cinemáticas de fallo (npm run smoke:fallos).
 *
 * Arranca Vite en local, abre el sitio en Chromium y, para cada capa 1-7, pulsa
 * "Simular fallo" como lo haría un usuario y comprueba con la escena real:
 *  - se abre el reproductor (diálogo) con la cinemática de ESA capa, cargada del .glb;
 *  - la animación avanza sola, la cámara de Blender se mueve, y la imagen no está vacía;
 *  - la visibilidad animada (capas 4-7) oculta y muestra objetos;
 *  - la torre de fondo se pausa mientras tanto y vuelve a dibujarse al cerrar;
 *  - "Cerrar" (o Esc) cierra el diálogo y el panel muestra "Fallo detectado";
 *  - cambiar de piso con la cinemática abierta la cierra sin mostrar el resultado en otra capa.
 * Además, en la capa 1: llegar al final deja el último cuadro en pausa sin cerrar, y
 * "Repetir" vuelve a empezar.
 *
 * Con SMOKE_SHOTS=carpeta guarda una captura por capa (a mitad de la animación).
 * Imprime PASS/FAIL por comprobación y sale con código 1 si alguna falla.
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const PORT = 5198;
const URL = `http://localhost:${PORT}/`;
const SHOTS = process.env.SMOKE_SHOTS;
let failures = 0;
const check = (ok, label, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};

let server;
let serverLog = '';
const logger = { info: (m) => (serverLog += m + '\n'), warn: (m) => (serverLog += m + '\n'), warnOnce: () => {}, error: (m) => (serverLog += m + '\n'), clearScreen: () => {}, hasWarned: false, hasErrorLogged: () => false };

/** Pausa en el cuadro `f`, dibuja y devuelve datos de la cámara y de la imagen. */
const probe = (page, f) =>
  page.evaluate(async (frame) => {
    const ci = window.networkLow.cinematic;
    ci.pauseAt(frame);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const { c, renderer } = ci;
    renderer.render(c.scene, c.camera); // readPixels en la misma tarea que el dibujo
    const gl = renderer.getContext();
    const w = gl.drawingBufferWidth;
    const h = gl.drawingBufferHeight;
    const px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const colors = new Set();
    for (let i = 0; i < px.length; i += 4 * 97) colors.add((px[i] >> 4) * 256 + (px[i + 1] >> 4) * 16 + (px[i + 2] >> 4));
    c.camera.updateMatrixWorld(true);
    const e = c.camera.matrixWorld.elements;
    let hidden = 0;
    for (const t of c.toggles) if (!t.object.visible) hidden++;
    return { colors: colors.size, cam: [e[12], e[13], e[14], e[8], e[9], e[10]], hidden, toggles: c.toggles.length };
  }, f);

let browser;
try {
  server = await createServer({ server: { port: PORT, strictPort: true }, customLogger: logger, logLevel: 'info' });
  await server.listen();
  browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });

  await page.goto(URL);
  await page.getByRole('button', { name: 'Comenzar' }).waitFor({ timeout: 60000 });
  await page.waitForFunction(() => window.networkLow?.assets, null, { timeout: 60000 });
  await page.getByRole('button', { name: 'Comenzar' }).click();

  const dialog = page.getByRole('dialog', { name: /./ }).filter({ has: page.locator('.cinematic__stage') });

  for (let n = 1; n <= 7; n++) {
    const tag = `Capa ${n}`;
    await page.goto(`${URL}#/capa/${n}`);
    await page.evaluate(() => (window.networkLow.cinematic = null));
    await page.getByRole('button', { name: /Simular fallo/ }).click();
    await dialog.waitFor({ state: 'visible', timeout: 10000 });
    check(true, `${tag}: "Simular fallo" abre el reproductor`);
    const opened = await page
      .waitForFunction((l) => window.networkLow.cinematic?.layer === l, n, { timeout: 60000 })
      .then(() => true, () => false);
    check(opened, `${tag}: carga capa-${n}-fallo.glb`);
    if (!opened) continue;

    check(await page.evaluate(() => window.networkLow.sm.paused), `${tag}: la torre se pausa detrás del reproductor`);

    // SwiftShader (GPU por software) dibuja estas escenas a pocos cuadros por segundo y el
    // primer cuadro puede tardar: se espera a que avance, sin exigir tiempo real.
    const f0 = await page.evaluate(() => window.networkLow.cinematic.frame);
    await page
      .waitForFunction((f) => window.networkLow.cinematic.frame > f + 2, f0, { timeout: 20000 })
      .catch(() => {});
    const f1 = await page.evaluate(() => window.networkLow.cinematic.frame);
    check(f1 > f0 + 2, `${tag}: la animación avanza`, `cuadro ${f0.toFixed(1)} → ${f1.toFixed(1)}`);

    const meta = await page.evaluate(() => {
      const { meta } = window.networkLow.cinematic.c;
      return { start: meta.start, end: meta.end };
    });
    const samples = [];
    for (const f of [meta.start, Math.round((meta.start + meta.end) / 2), meta.end]) samples.push(await probe(page, f));
    const moved = samples.some((s) => s.cam.some((v, i) => Math.abs(v - samples[0].cam[i]) > 0.02));
    check(moved, `${tag}: la cámara de Blender se mueve`);
    check(samples.every((s) => s.colors > 12), `${tag}: la imagen no está vacía`, `colores: ${samples.map((s) => s.colors).join('/')}`);
    if (samples[0].toggles) {
      const counts = [];
      for (let f = meta.start; f <= meta.end; f += 12) counts.push((await probe(page, f)).hidden);
      check(new Set(counts).size > 1, `${tag}: la visibilidad animada cambia`, `${samples[0].toggles} objetos, ocultos: ${Math.min(...counts)}–${Math.max(...counts)}`);
    }

    if (SHOTS) {
      await probe(page, Math.round(meta.start + (meta.end - meta.start) * 0.6));
      await page.locator('.cinematic__frame').screenshot({ path: join(SHOTS, `capa-${n}-fallo.png`) });
    }

    if (n === 1) {
      await page.evaluate((end) => window.networkLow.cinematic.pauseAt(end - 6), meta.end);
      await page.getByRole('button', { name: 'Reproducir' }).click();
      await page.waitForTimeout(1200);
      const atEnd = await page.evaluate(() => ({ f: window.networkLow.cinematic.frame, playing: window.networkLow.cinematic.playing }));
      check(atEnd.f === meta.end && !atEnd.playing && (await dialog.isVisible()), `${tag}: al terminar queda en el último cuadro, sin cerrar`);
      const endTime = await page.evaluate(() => window.networkLow.cinematic.c.mixer._actions[0].time);
      check(endTime > (meta.end - 2) / 24, `${tag}: el último cuadro no vuelve al inicio de la animación`, `t = ${endTime.toFixed(3)} s`);
      await page.getByRole('button', { name: /Repetir/ }).click();
      await page.waitForTimeout(300);
      const again = await page.evaluate(() => ({ f: window.networkLow.cinematic.frame, playing: window.networkLow.cinematic.playing }));
      check(again.playing && again.f < meta.start + 24, `${tag}: "Repetir" vuelve a empezar`, `cuadro ${again.f.toFixed(1)}`);
    }

    if (n === 3) {
      // Salir a otro piso con la cinemática abierta: se cierra y el resultado de la capa 3
      // no aparece en el panel de la capa 4.
      await page.goto(`${URL}#/capa/4`);
      await dialog.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
      check(!(await dialog.isVisible()), `${tag}: cambiar de piso cierra el reproductor`);
      await page.waitForTimeout(3000);
      check(!(await page.getByText(/Fallo detectado/).isVisible()), `${tag}: el resultado no aparece en otra capa`);
      check(!(await page.evaluate(() => window.networkLow.sm.paused)), `${tag}: la torre vuelve a dibujarse`);
      continue;
    }
    // En pausa el reproductor deja de redibujar: Playwright ve el botón estable enseguida.
    await page.evaluate(() => window.networkLow.cinematic.pauseAt(window.networkLow.cinematic.frame));
    if (n === 2) await page.keyboard.press('Escape');
    else await page.getByRole('button', { name: 'Cerrar animación' }).click();
    await dialog.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    check(!(await dialog.isVisible()), `${tag}: ${n === 2 ? 'Esc' : '"Cerrar"'} cierra el reproductor`);
    const result = page.getByText(/Fallo detectado/);
    await result.waitFor({ timeout: 30000 }).catch(() => {});
    check(await result.isVisible(), `${tag}: el panel muestra "Fallo detectado"`);
    check(!(await page.evaluate(() => window.networkLow.sm.paused)), `${tag}: la torre vuelve a dibujarse`);
  }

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

// Prueba de humo de DORA: abre la app construida en modo local (sin Claude),
// recorre el flujo principal y falla si hay errores de consola.
//
// Uso (desde la raíz del repo):
//   npm run probar                      → prueba app/dist/dora.html
//   node pruebas/prueba-humo.mjs <html> → prueba otro archivo
//
// Las capturas quedan en pruebas/capturas/ (no se suben a git).
// Nunca toca la base real: corre en modo local con localStorage.
import { chromium } from 'playwright';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';

const html = resolve(process.argv[2] || 'app/dist/dora.html');
const capturas = resolve('pruebas/capturas');
mkdirSync(capturas, { recursive: true });
if (!existsSync(html)) { console.error('✗ No existe ' + html + '. Corré primero: npm run construir'); process.exit(1); }

// Chromium: usa el de /opt/pw-browsers si existe; si no, el que trae Playwright.
function buscarChromium() {
  const base = '/opt/pw-browsers';
  if (!existsSync(base)) return undefined;
  const dir = readdirSync(base).filter(d => /^chromium-\d+$/.test(d)).sort().pop();
  const exe = dir && join(base, dir, 'chrome-linux', 'chrome');
  return exe && existsSync(exe) ? exe : undefined;
}

const navegador = await chromium.launch({ executablePath: buscarChromium(), args: ['--headless=new'] });
const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'America/Guatemala', locale: 'es-GT' });
// Prueba determinista: misma hora y mismo "azar" en cada corrida, así dos capturas
// de la misma versión salen idénticas y cualquier diferencia es un cambio real.
await contexto.clock.setFixedTime(new Date('2026-10-19T12:00:00-06:00'));
await contexto.addInitScript(() => {
  let s = 20261019;
  Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
});
const pagina = await contexto.newPage();
const errores = [];
pagina.on('pageerror', e => errores.push(e.message));
pagina.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });

const espera = t => pagina.waitForTimeout(t || 200);
const captura = n => pagina.screenshot({ path: join(capturas, n + '.png'), animations: 'disabled' });
const pasos = [];
const paso = async (nombre, fn) => { await fn(); pasos.push('✓ ' + nombre); };

try {
  await pagina.goto('file://' + html);
  await espera(400);

  await paso('bienvenida: sin la casilla de 18+ no deja entrar', async () => {
    await pagina.fill('#o-nombre', 'Ana López');
    await pagina.selectOption('#o-area', 'matematica');
    await pagina.fill('#cq-onb', 'javier'); await espera(80);
    await pagina.click('.citem[data-id=liceo-javier]');
    await pagina.click('#fOnb button[type=submit]'); await espera();
    if (!(await pagina.$('#fOnb'))) throw new Error('entró sin confirmar mayoría de edad');
  });

  await paso('bienvenida: con la casilla sí entra', async () => {
    await pagina.check('#fOnb input[type=checkbox]');
    await pagina.click('#fOnb button[type=submit]'); await espera(300);
    if (await pagina.$('#fOnb')) throw new Error('no avanzó de la bienvenida');
    await captura('1-para-vos');
  });

  await paso('crear una comunidad', async () => {
    await pagina.click('[data-a=tab][data-id=explorar]'); await espera();
    await pagina.click('main [data-a=compose][data-id=comunidad] >> nth=0'); await espera();
    await pagina.fill('#c-nombre', 'Matemáticos de Xela');
    await pagina.selectOption('#c-area', 'matematica');
    await pagina.fill('#c-desc', 'Retos y olimpiadas cada sábado.');
    await pagina.click('#fCompose button[type=submit]'); await espera(300);
    await captura('2-comunidad-creada');
  });

  await paso('publicar dentro de la comunidad', async () => {
    await pagina.click('#layer [data-a=publicar-en]'); await espera();
    await pagina.click('#layer [data-a=compose][data-id=post]'); await espera();
    await pagina.fill('#c-texto', 'Primer reto: ¿cuántos triángulos hay en una estrella de 5 puntas?');
    await pagina.click('#fCompose button[type=submit]'); await espera(300);
    await pagina.keyboard.press('Escape'); await espera();
  });

  await paso('crear un evento', async () => {
    await pagina.click('.fab');
    await pagina.click('#layer [data-a=compose][data-id=evento]'); await espera();
    await pagina.fill('#c-titulo', 'Taller de olimpiadas');
    await pagina.selectOption('#c-com', { index: 1 }); await espera();
    await pagina.click('#fCompose button[type=submit]'); await espera(300);
    await pagina.keyboard.press('Escape'); await espera();
  });

  await paso('una comunidad nace al llegar a 5 miembros', async () => {
    await pagina.evaluate(() => {
      const k = 'dora-local-v3', o = JSON.parse(localStorage.getItem(k)), ahora = new Date().toISOString();
      o.comunidades['c-baile-x'] = { nombre: 'Baile folklórico GT', tipo: 'abierta', cat: 'baile', descripcion: 'Ensayos abiertos.', color: '#F28FB0', creador: { uid: 'u2', nombre: 'Luis' }, creado: ahora };
      ['u2', 'u3', 'u4', 'u5'].forEach((u, i) => { o.miembros['c-baile-x__' + u] = { comId: 'c-baile-x', uid: u, nombre: ['Luis', 'Sofía', 'Marta', 'Juan'][i], creado: ahora }; });
      localStorage.setItem(k, JSON.stringify(o));
    });
    await pagina.reload(); await espera(400);
    await pagina.click('[data-a=tab][data-id=inicio]'); await espera();
    await pagina.click('main .fcom [data-a=unirme]'); await espera(300);
    const n = await pagina.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('dora-local-v3')).miembros).filter(k => k.startsWith('c-baile-x__')).length);
    if (n !== 5) throw new Error('esperaba 5 miembros, hay ' + n);
    await captura('3-comunidad-nacio');
  });
} catch (e) {
  errores.push('Paso fallido: ' + e.message);
}

await navegador.close();
pasos.forEach(p => console.log(p));
if (errores.length) { console.error('✗ ' + errores.length + ' error(es):\n  ' + errores.join('\n  ')); process.exit(1); }
console.log('✓ Prueba de humo OK · capturas en pruebas/capturas/');

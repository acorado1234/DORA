/**
 * GALERÍA DE CAPTURAS: arma el README.md de la rama `capturas`, la página que
 * Adrián abre en el teléfono para ver la última versión de la beta (recorrido 37,
 * a 390 px). La corre `.github/workflows/capturas.yml` después de cada fusión.
 *
 * Uso: node scripts/galeria-capturas.mjs <carpeta> <commit> [repo]
 *   Lee los .png de <carpeta>/pantallas y escribe <carpeta>/README.md.
 */
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** "03-ensayo-se-armo.png" → "Se armo": sin número de orden, sin "ensayo-" y con mayúscula. */
export function nombreDePantalla(archivo) {
  const texto = archivo.replace(/\.png$/, '').replace(/^\d+-/, '').replace(/^ensayo-/, '').replaceAll('-', ' ');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** La fecha como se lee en Guatemala: "21 nov 2026, 20:59". */
export function fechaEnGuatemala(fecha) {
  const partes = new Intl.DateTimeFormat('es-GT', {
    timeZone: 'America/Guatemala', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(fecha);
  const parte = (tipo) => partes.find((p) => p.type === tipo)?.value ?? '';
  return `${parte('day')} ${parte('month').replace('.', '')} ${parte('year')}, ${parte('hour')}:${parte('minute')}`;
}

/** Por el número de orden, no como texto: la 99 va antes que la 100. */
export function enOrdenDeCaptura(a, b) {
  return a.localeCompare(b, 'es', { numeric: true });
}

/** El README: título, de cuándo y de qué versión es, y las pantallas en orden. */
export function armarGaleria({ archivos, commit, repo, fecha }) {
  const corto = commit.slice(0, 7);
  const pantallas = [...archivos].filter((a) => a.endsWith('.png')).sort(enOrdenDeCaptura)
    .map((a, i) => `### ${i + 1}. ${nombreDePantalla(a)}\n\n<img src="pantallas/${a}" width="390" alt="${nombreDePantalla(a)}">`);
  return [
    '# DORA · así se ve la beta hoy',
    '',
    `Versión de \`main\` [${corto}](https://github.com/${repo}/commit/${commit}), capturada el ${fecha} (hora de Guatemala).`,
    'Es el ensayo de la beta (recorrido 37) en un teléfono de 390 px, con personas de prueba. Se actualiza sola después de cada fusión.',
    '',
    ...pantallas.flatMap((p) => [p, '']),
    `<!-- commit:${commit} -->`,
    '',
  ].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [carpeta, commit, repo = 'acorado1234/DORA'] = process.argv.slice(2);
  const archivos = readdirSync(join(carpeta, 'pantallas'));
  writeFileSync(join(carpeta, 'README.md'), armarGaleria({ archivos, commit, repo, fecha: fechaEnGuatemala(new Date()) }));
}

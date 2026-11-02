/**
 * SQL QUE BORRA: revisa una migración y dice si, al correrla, puede borrar o
 * cambiar datos reales. La fusión automática la usa para frenarse y esperar a
 * Adrián (docs/FUSION.md); nunca para rechazar un cambio.
 *
 * Solo mira lo que corre al aplicar la migración: lo de adentro de una función
 * ($$ … $$) corre después, cuando alguien la usa, y ahí sí pasan sus pruebas.
 * Un bloque `do $$ … $$` corre en el momento, así que siempre frena.
 *
 * Uso: node scripts/sql-que-borra.mjs archivo.sql [más.sql…]
 *   Sale con 1 y escribe el motivo si alguno borra; con 0 si ninguno.
 */
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Lo que frena, con el motivo que se le muestra a Adrián. */
const FRENOS = [
  [/\bdrop\s+(table|schema|column|type|domain|sequence|materialized\s+view|extension|database)\b/, 'borra una tabla, columna o tipo'],
  [/\bdrop\b[^;]*\bcascade\b/, 'borra con CASCADE (puede llevarse otras cosas detrás)'],
  [/\btruncate\b/, 'vacía una tabla (TRUNCATE)'],
  [/\bdelete\s+from\b/, 'borra filas (DELETE)'],
  [/\bupdate\s+[\w."]+\s+(as\s+\w+\s+)?set\b/, 'cambia filas que ya existen (UPDATE)'],
  [/\balter\s+column\s+[\w"]+\s+(set\s+data\s+)?type\b/, 'cambia el tipo de una columna'],
  [/\bdo\s*(\$|'|language\b)/, 'trae un bloque DO que corre código en el momento'],
];

/**
 * Deja solo el SQL que corre al aplicar la migración: quita comentarios, textos
 * entre comillas y cuerpos $$ … $$. Un `do` queda marcado aunque se quite su cuerpo.
 */
export function sqlQueCorre(sql) {
  let fuera = '';
  let i = 0;
  while (i < sql.length) {
    const resto = sql.slice(i);
    if (resto.startsWith('--')) {
      const fin = sql.indexOf('\n', i);
      i = fin === -1 ? sql.length : fin;
      continue;
    }
    if (resto.startsWith('/*')) {
      const fin = sql.indexOf('*/', i + 2);
      i = fin === -1 ? sql.length : fin + 2;
      fuera += ' ';
      continue;
    }
    if (sql[i] === "'") {
      let j = i + 1;
      while (j < sql.length && !(sql[j] === "'" && sql[j + 1] !== "'")) j += sql[j] === "'" ? 2 : 1;
      i = j + 1;
      fuera += "''";
      continue;
    }
    const dolar = /^\$([A-Za-z_]\w*)?\$/.exec(resto);
    if (dolar) {
      const fin = sql.indexOf(dolar[0], i + dolar[0].length);
      i = fin === -1 ? sql.length : fin + dolar[0].length;
      fuera += '$$';
      continue;
    }
    fuera += sql[i];
    i += 1;
  }
  return fuera.toLowerCase();
}

/** Los motivos por los que esta migración podría borrar o cambiar datos reales (vacío si ninguno). */
export function loQueBorra(sql) {
  const corre = sqlQueCorre(sql);
  return FRENOS.filter(([patron]) => patron.test(corre)).map(([, motivo]) => motivo);
}

function revisarArchivos(rutas) {
  let frena = false;
  for (const ruta of rutas) {
    const motivos = loQueBorra(readFileSync(ruta, 'utf8'));
    if (motivos.length === 0) continue;
    frena = true;
    console.log(`${basename(ruta)}: ${motivos.join('; ')}`);
  }
  return frena;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exit(revisarArchivos(process.argv.slice(2)) ? 1 : 0);
}

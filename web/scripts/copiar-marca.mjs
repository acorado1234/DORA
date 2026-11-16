// Copia los logos oficiales desde marca/ (raíz del repo, la única fuente de verdad)
// a web/public/marca/ antes de dev y build. No edites los archivos copiados.
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const web = join(dirname(fileURLToPath(import.meta.url)), '..');
const origen = join(web, '..', 'marca');
const destino = join(web, 'public', 'marca');
// app/: los íconos de DORA instalada en el teléfono (los arma marca/scripts/iconos-app.py).
const ARCHIVOS = [
  'isotipo-original.png', 'dora-palabra-actual.svg',
  'app/icono-192.png', 'app/icono-512.png', 'app/icono-512-maskable.png', 'app/apple-180.png',
];

for (const archivo of ARCHIVOS) {
  mkdirSync(dirname(join(destino, archivo)), { recursive: true });
  copyFileSync(join(origen, archivo), join(destino, archivo));
}
console.log(`✓ marca copiada: ${ARCHIVOS.join(', ')}`);

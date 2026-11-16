/**
 * MANIFEST: lo que el teléfono necesita para instalar DORA como una app
 * (nombre, ícono, pantalla completa y el color de la pantalla de carga). Next lo sirve en /manifest.webmanifest.
 */
import type { MetadataRoute } from 'next';
import { COLOR_FONDO, ICONOS_APP } from '@/estilos/tema';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'DORA',
    short_name: 'DORA',
    description: 'Las comunidades que aprenden, enseñan y crean en Guatemala, en un solo lugar.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    lang: 'es-GT',
    theme_color: COLOR_FONDO,
    background_color: COLOR_FONDO,
    icons: [
      { src: ICONOS_APP.chico, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: ICONOS_APP.grande, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: ICONOS_APP.recortable, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}

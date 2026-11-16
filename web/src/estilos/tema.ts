/**
 * TEMA PARA FUERA DE LA PÁGINA: el color y los íconos que usan el teléfono y el navegador
 * (barra de estado, pantalla de carga, ícono en la pantalla de inicio), donde el CSS no llega.
 * Es el mismo --bg de tokens.css: una prueba en dominio.test.ts vigila que no se separen.
 */
export const COLOR_FONDO = '#05060b';

export const ICONOS_APP = {
  chico: '/marca/app/icono-192.png',
  grande: '/marca/app/icono-512.png',
  recortable: '/marca/app/icono-512-maskable.png',
} as const;

export const ICONO_APPLE = '/marca/app/apple-180.png';

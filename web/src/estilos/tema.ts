/**
 * TEMA PARA FUERA DE LA PÁGINA: el color y los íconos que usan el teléfono y el navegador
 * (barra de estado, pantalla de carga, ícono en la pantalla de inicio), donde el CSS no llega,
 * y los colores de la imagen que sale al compartir un enlace.
 * Son los mismos de tokens.css: una prueba en dominio.test.ts vigila que no se separen.
 */
export const COLOR_FONDO = '#05060b';

/** Los colores de la imagen de un enlace compartido (componentes/compartir/ImagenDeGanas.tsx): los mismos --tinta, --tenue, --acento y --linea. */
export const COLORES_IMAGEN = { tinta: '#f1f0fa', tenue: '#aeb0c2', acento: '#f1eeff', linea: '#ffffff1c' } as const;

export const ICONOS_APP = {
  chico: '/marca/app/icono-192.png',
  grande: '/marca/app/icono-512.png',
  recortable: '/marca/app/icono-512-maskable.png',
} as const;

export const ICONO_APPLE = '/marca/app/apple-180.png';

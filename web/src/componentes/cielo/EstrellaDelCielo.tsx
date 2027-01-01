/**
 * ESTRELLA DEL CIELO (s18-1 y s18-2b): un punto de luz con su halo, dentro de un SVG de 0 a 100.
 * La usan "Tu cielo" (tus comunidades) y "El cielo de Guatemala" (departamentos). Colores solo de tokens.css.
 */
import type { Brillo } from '@/dominio/cielo';
import estilos from './cielo.module.css';

export function EstrellaDelCielo({ x, y, brillo }: { x: number; y: number; brillo: Brillo }) {
  return (
    <g className={estilos[brillo]}>
      <circle className={estilos.halo} cx={x} cy={y} r={brillo === 'viva' ? 6 : 4} />
      <circle className={estilos.punto} cx={x} cy={y} r={brillo === 'tenue' ? 1.4 : 2} />
    </g>
  );
}

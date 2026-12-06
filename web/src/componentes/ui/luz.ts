/**
 * LUZ DEL INTERÉS ("Noche viva"): lo que una tarjeta necesita para encenderse con el color de su interés.
 * Se usa junto a la clase ui.encendida (ui.module.css). El color sale del catálogo de dominio; aquí no se escribe ninguno.
 */
import type { CSSProperties } from 'react';
import { colorDeInteres } from '@/dominio/catalogos';

/** El estilo con la variable --c que lee ui.encendida. */
export function luzDeInteres(area: string | null | undefined): CSSProperties {
  return { '--c': colorDeInteres(area) } as CSSProperties;
}

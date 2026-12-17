/**
 * ME GUSTARÍA (s55-2), en Cerca junto a "Ideas para esta semana": lee tu zona, lo que marcaste y cuántas personas
 * quieren lo mismo ahí, y se lo pasa a los botones. Solo 18+. Nunca dice quién más lo quiere.
 */
import { cuantosQuierenEn, misMarcas } from '@/datos/me-gustaria';
import { ideasParaPersona } from '@/dominio/ideas';
import { opcionesParaMarcar, OPCIONES_A_LA_VISTA } from '@/dominio/me-gustaria';
import { BotonesMeGustaria } from './BotonesMeGustaria';

export async function MeGustaria({ perfilId, intereses, zona, ahora }: { perfilId: string; intereses: string[]; zona: string | null; ahora: Date }) {
  const [marcas, conteos] = await Promise.all([misMarcas(perfilId), zona ? cuantosQuierenEn(zona) : []]);
  const sugeridas = ideasParaPersona(intereses, ahora, true, OPCIONES_A_LA_VISTA);
  return <BotonesMeGustaria zona={zona} opciones={opcionesParaMarcar(sugeridas, marcas, conteos, zona, ahora)} />;
}

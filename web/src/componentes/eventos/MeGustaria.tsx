/**
 * ME GUSTARÍA (s55-2), en Cerca junto a "Ideas para esta semana": lee tu zona, lo que marcaste y cuántas personas
 * quieren lo mismo ahí, y se lo pasa a los botones. Solo 18+. Nunca dice quién más lo quiere.
 * `arriba` son las ideas que Cerca ya muestra en ese carrusel: aquí no se vuelven a sugerir.
 */
import { cuantosQuierenEn, misMarcas } from '@/datos/me-gustaria';
import type { Idea } from '@/dominio/ideas';
import { opcionesParaMarcar, sugeridasSinRepetir } from '@/dominio/me-gustaria';
import { BotonesMeGustaria } from './BotonesMeGustaria';

type Props = { perfilId: string; intereses: string[]; arriba: readonly Idea[]; zona: string | null; ahora: Date };

export async function MeGustaria({ perfilId, intereses, arriba, zona, ahora }: Props) {
  const [marcas, conteos] = await Promise.all([misMarcas(perfilId), zona ? cuantosQuierenEn(zona) : []]);
  const sugeridas = sugeridasSinRepetir(intereses, arriba, conteos);
  return <BotonesMeGustaria zona={zona} opciones={opcionesParaMarcar(sugeridas, marcas, conteos, zona, ahora)} />;
}

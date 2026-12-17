/**
 * "ME GUSTARÍA" (reglas): un toque para decir qué querrías hacer en tu zona, antes de que alguien lo arme.
 * La base (migración 20261217180000_me_gustaria.sql) solo dice cuántas personas 18+ quieren lo mismo, y solo
 * desde 3: nunca quiénes. No arma nada ni cambia los mínimos; "Armarlas" pasa por el formulario de siempre.
 */
import { buscarIdea, type Idea } from './ideas';

/** Desde cuántas personas se dice el número. La base usa el mismo. */
export const MINIMO_PARA_JUNTAR = 3;
/** Cuántas puede tener marcadas una persona. La base usa el mismo. */
export const MAXIMO_DE_QUERERES = 10;
/** Cuántos días vale una marca. La base usa el mismo. */
export const DIAS_QUE_VALE = 30;

export type ConteoDeIdea = { idea: string; cuantos: number };

/** ¿La marca todavía vale? Después de 30 días deja de contar y se puede volver a tocar. */
export function sigueVigente(creado: string, ahora: Date = new Date()): boolean {
  return ahora.getTime() - new Date(creado).getTime() < DIAS_QUE_VALE * 86_400_000;
}

/** ¿Ya somos suficientes para decir cuántos y ofrecer "Armarlas"? */
export function listaParaJuntar(cuantos: number): boolean {
  return cuantos >= MINIMO_PARA_JUNTAR;
}

/** Los conteos de ideas que existen en el catálogo; un id desconocido no se muestra nunca. */
export function conteosDelCatalogo(conteos: readonly ConteoDeIdea[]): { idea: Idea; cuantos: number }[] {
  return conteos.flatMap(({ idea: id, cuantos }) => {
    const idea = buscarIdea(id);
    return idea && listaParaJuntar(cuantos) ? [{ idea, cuantos }] : [];
  });
}

/** "Somos 4 con ganas de jugar ajedrez en un café en Zona 10"; con menos de 3 nunca dice un número de personas. */
export function textoDeCuantos(idea: Pick<Idea, 'titulo'>, zona: string, cuantos: number, laMarque: boolean): string {
  if (!listaParaJuntar(cuantos)) return laMarque ? 'Sos de los primeros' : 'Sé de los primeros';
  const que = idea.titulo.charAt(0).toLowerCase() + idea.titulo.slice(1);
  return `${laMarque ? `Somos ${cuantos}` : `Hay ${cuantos} personas`} con ganas de ${que} en ${zona}`;
}

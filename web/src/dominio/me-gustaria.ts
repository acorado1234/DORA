/**
 * "ME GUSTARÍA" (reglas): un toque para decir qué querrías hacer en tu zona, antes de que alguien lo arme.
 * La base (migración 20261217180000_me_gustaria.sql) solo dice cuántas personas 18+ quieren lo mismo, y solo
 * desde 3: nunca quiénes. No arma nada ni cambia los mínimos; "Armarlas" pasa por el formulario de siempre.
 */
import { buscarIdea, IDEAS, ordenarPorIntereses, type Idea } from './ideas';

/** Desde cuántas personas se dice el número. La base usa el mismo. */
export const MINIMO_PARA_JUNTAR = 3;
/** Cuántas puede tener marcadas una persona. La base usa el mismo. */
export const MAXIMO_DE_QUERERES = 10;
/** Cuántos días vale una marca. La base usa el mismo. */
export const DIAS_QUE_VALE = 30;

/** Cuántas opciones se ofrecen, y cuántas más entran porque en tu zona ya las quieren varias personas. */
export const OPCIONES_A_LA_VISTA = 6;
const MAXIMO_DE_LA_ZONA = 3;
/** De tus intereses, como mucho una menos: siempre se mezcla algo distinto. */
const MAXIMO_DE_TUS_INTERESES = OPCIONES_A_LA_VISTA - 1;

export type ConteoDeIdea = { idea: string; cuantos: number };
/** Lo que una persona marcó: qué idea, en qué zona y cuándo. */
export type Marca = { idea: string; zona: string; creado: string };
/** Una opción para tocar. `zona` es null mientras la persona no eligió la suya; `cuantos` es 0 si son menos de 3. */
export type Opcion = { idea: string; titulo: string; zona: string | null; marcada: boolean; cuantos: number };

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

/** Lo que se dice mientras son menos de 3: nunca un número. */
export const textoDePocos = (laMarque: boolean): string => (laMarque ? 'Sos de los primeros' : 'Sé de los primeros');

/** "Somos 4 con ganas de jugar ajedrez en un café en Zona 10"; con menos de 3 nunca dice un número de personas. */
export function textoDeCuantos(idea: Pick<Idea, 'titulo'>, zona: string, cuantos: number, laMarque: boolean): string {
  if (!listaParaJuntar(cuantos)) return textoDePocos(laMarque);
  const que = idea.titulo.charAt(0).toLowerCase() + idea.titulo.slice(1);
  return `${laMarque ? `Somos ${cuantos}` : `Hay ${cuantos} personas`} con ganas de ${que} en ${zona}`;
}

/**
 * Las que se sugieren: 6 de siempre, según tus intereses, sin las que la pantalla ya muestra arriba ("Ideas para esta
 * semana"). Una de arriba solo se repite si ya junta gente en tu zona, para no esconder el "Somos 3".
 */
export function sugeridasSinRepetir(intereses: readonly string[], arriba: readonly Idea[], conteos: readonly ConteoDeIdea[]): Idea[] {
  const yaSalen = new Set(arriba.map((i) => i.id));
  const juntanGente = new Set(conteosDelCatalogo(conteos).map((c) => c.idea.id));
  const nuevas = ordenarPorIntereses(IDEAS.filter((i) => !yaSalen.has(i.id)), intereses, MAXIMO_DE_TUS_INTERESES);
  return [...nuevas.slice(0, OPCIONES_A_LA_VISTA), ...arriba.filter((i) => juntanGente.has(i.id))];
}

/**
 * Las opciones de "Me gustaría", en un orden que no salta al tocarlas: las sugeridas, las que más se quieren en tu
 * zona y, al final, lo que ya marcaste y no estaba (también en otra zona, si cambiaste la tuya: así siempre se puede quitar).
 */
export function opcionesParaMarcar(
  sugeridas: readonly Idea[], marcas: readonly Marca[], conteos: readonly ConteoDeIdea[], zona: string | null, ahora: Date = new Date(),
): Opcion[] {
  const vigentes = marcas.filter((m) => sigueVigente(m.creado, ahora));
  const enLaZona = conteosDelCatalogo(conteos);
  const aqui = new Map<string, Idea>();
  for (const idea of [...sugeridas, ...enLaZona.slice(0, MAXIMO_DE_LA_ZONA).map((c) => c.idea)]) aqui.set(idea.id, idea);
  const deOtraZona: Opcion[] = [];
  for (const marca of vigentes) {
    const idea = buscarIdea(marca.idea);
    if (!idea) continue;
    if (marca.zona === zona) aqui.set(idea.id, idea);
    else deOtraZona.push({ idea: idea.id, titulo: idea.titulo, zona: marca.zona, marcada: true, cuantos: 0 });
  }
  const deAqui = [...aqui.values()].map((idea) => ({
    idea: idea.id, titulo: idea.titulo, zona,
    marcada: vigentes.some((m) => m.idea === idea.id && m.zona === zona),
    cuantos: enLaZona.find((c) => c.idea.id === idea.id)?.cuantos ?? 0,
  }));
  return [...deAqui, ...deOtraZona];
}

const esLaMisma = (a: Opcion, b: Pick<Opcion, 'idea' | 'zona'>) => a.idea === b.idea && a.zona === b.zona;

/** Cómo quedan las opciones apenas se toca una, antes de que responda la base. Si no se sabía cuántos eran, sigue sin saberse. */
export function alTocar(opciones: readonly Opcion[], tocada: Pick<Opcion, 'idea' | 'zona'>): Opcion[] {
  return opciones.map((o) => {
    if (!esLaMisma(o, tocada)) return o;
    const cuantos = o.cuantos === 0 ? 0 : o.cuantos + (o.marcada ? -1 : 1);
    return { ...o, marcada: !o.marcada, cuantos };
  });
}

/** Las que ya juntan gente en tu zona y llevan "Armarlas": primero las que marcaste. */
export function lasQueSePuedenArmar(opciones: readonly Opcion[]): Opcion[] {
  const listas = opciones.filter((o) => listaParaJuntar(o.cuantos));
  return [...listas.filter((o) => o.marcada), ...listas.filter((o) => !o.marcada)];
}

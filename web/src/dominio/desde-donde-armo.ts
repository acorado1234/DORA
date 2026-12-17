/**
 * DESDE DÓNDE ARMO (reglas): lo que viaja hasta "Tengo ganas de…" para que el formulario arranque lleno:
 * una mesa guardada (?hueco), unas ganas de otro lugar (?inspirada) o una idea de DORA (?idea).
 * Solo viajan ids revisados, nunca una dirección: las rutas se arman aquí.
 */
import { buscarIdea } from './ideas';
import { esIdValido } from './ids';

export type LoQueViaja = { idea: string | null; hueco: string | null; inspirada: string | null };

const idLimpio = (valor: unknown) => (typeof valor === 'string' && esIdValido(valor) ? valor : null);

/** Se queda con lo que entiende de la dirección o de un formulario; lo demás, null. */
export function leerLoQueViaja(d: { idea?: unknown; hueco?: unknown; inspirada?: unknown }): LoQueViaja {
  return {
    idea: typeof d.idea === 'string' ? buscarIdea(d.idea)?.id ?? null : null,
    hueco: idLimpio(d.hueco),
    inspirada: idLimpio(d.inspirada),
  };
}

/** Viaja una sola cosa: la mesa manda, después las ganas de otro lugar y después la idea. */
function comoBusqueda({ idea, hueco, inspirada }: LoQueViaja): string {
  if (hueco) return `?hueco=${hueco}`;
  if (inspirada) return `?inspirada=${inspirada}`;
  return idea ? `?idea=${idea}` : '';
}

/** El formulario de unas ganas nuevas en esta comunidad. */
export function rutaParaArmarEn(slug: string, viaja: LoQueViaja): string {
  return `/comunidades/${slug}/eventos/nuevo${comoBusqueda(viaja)}`;
}

/** La página "+", donde se elige la comunidad. */
export function rutaParaElegirComunidad(viaja: LoQueViaja): string {
  return `/ganas/nueva${comoBusqueda(viaja)}`;
}

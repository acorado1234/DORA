/**
 * TU SEGUNDA VEZ (dominio, s78-1): qué dice la tarjeta que invita a quien ya fue una vez a unas ganas
 * donde van personas con las que coincidió. Solo cifras, nunca quiénes; con menos de 2 conocidos no se
 * dice nada de ellos (la misma regla que la migración 20270110030000_tu_segunda_vez). Sin React ni Supabase.
 */

/** Desde cuántos conocidos la tarjeta los menciona (con 1 se sabría quién es). */
export const CONOCIDOS_MINIMOS = 2;
/** Cuántas ganas entran, como máximo, en la tarjeta. */
export const GANAS_MAXIMAS = 3;

export type GanaParaSegundaVez = {
  eventoId: string;
  titulo: string;
  iniciaEn: Date;
  lugar: string | null;
  apuntados: number;
  /** Apuntados que coincidieron con la persona en su primer encuentro; null si son menos de 2. */
  conocidos: number | null;
};

/** "Van 4 · 2 ya estuvieron contigo". Sin conocidos (o con menos de 2), solo "Van 4". */
export function textoDeSegundaVez(gana: Pick<GanaParaSegundaVez, 'apuntados' | 'conocidos'>): string {
  const van = `Van ${gana.apuntados}`;
  return gana.conocidos !== null && gana.conocidos >= CONOCIDOS_MINIMOS
    ? `${van} · ${gana.conocidos} ya estuvieron contigo`
    : van;
}

/** Hay tarjeta solo si viene al menos unas ganas; si no, Mi semana queda como siempre. */
export function debeMostrarSegundaVez(lista: readonly GanaParaSegundaVez[]): boolean {
  return lista.length > 0;
}

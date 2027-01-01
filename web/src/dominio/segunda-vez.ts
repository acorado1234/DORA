/**
 * TU SEGUNDA VEZ (dominio, s78-1): qué dice la tarjeta que invita a quien ya fue una vez a unas ganas
 * donde van personas con las que coincidió. Solo cifras, nunca quiénes; con menos de 2 conocidos no se
 * dice nada de ellos (la misma regla que la migración 20270110030000_tu_segunda_vez). La X la cierra para esa
 * primera llegada (tarjetas_cerradas, tipo 'segunda_vez'). Sin React ni Supabase.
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

/** La clave de la tarjeta: el encuentro de la única llegada verificada. Con 0 o con 2 o más, null (no hay tarjeta). */
export function claveDeSegundaVez(llegadasVerificadas: readonly string[]): string | null {
  return llegadasVerificadas.length === 1 ? llegadasVerificadas[0] : null;
}

/** Hay tarjeta si viene al menos unas ganas, hay clave y no la cerró con la X; si no, Mi semana queda como siempre. */
export function debeMostrarSegundaVez(lista: readonly GanaParaSegundaVez[], clave: string | null, cerradas: ReadonlySet<string>): boolean {
  return lista.length > 0 && clave !== null && !cerradas.has(clave);
}

/** Lo que entra en la tarjeta: las primeras GANAS_MAXIMAS, en el orden que ya trae la base. */
export function ganasDeLaTarjeta(lista: readonly GanaParaSegundaVez[]): GanaParaSegundaVez[] {
  return lista.slice(0, GANAS_MAXIMAS);
}

/** Desde cuántas primeras llegadas el Cuaderno saca un porcentaje (con menos, es ruido). */
export const PRIMERAS_PARA_PORCENTAJE = 20;

/**
 * "Del 1.º al 2.º" (s79-1): qué parte de quienes fueron por primera vez volvió en 21 días, entero de 0 a 100.
 * null si todavía son menos de 20 primeras llegadas o si alguna cifra vino escondida (null) desde la base.
 */
export function porcentajeDelSegundo(primeras: number | null, conSegunda: number | null): number | null {
  if (primeras === null || conSegunda === null || primeras < PRIMERAS_PARA_PORCENTAJE) return null;
  return Math.min(100, Math.max(0, Math.round((conSegunda / primeras) * 100)));
}

/** Cómo se ve una cifra de "Del 1.º al 2.º" en el Cuaderno: la escondida (null) dice "Pocos todavía", nunca 0 ni vacío. */
export function cifraDelSegundo(n: number | null): string {
  return n === null ? 'Pocos todavía' : String(n);
}

/** La línea del porcentaje: "35% volvió" o, si todavía no hay porcentaje, que son pocos para sacarlo. */
export function textoDelPorcentajeDelSegundo(porcentaje: number | null): string {
  return porcentaje === null ? 'Todavía pocos para sacar un porcentaje' : `${porcentaje}% volvió`;
}

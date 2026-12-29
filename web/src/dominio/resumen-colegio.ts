/**
 * LO QUE MOVIÓ TU COLEGIO (reglas, s74-1): las cifras del mes que ve quien administra una comunidad oficial
 * verificada. La base (migración 20270106030000_resumen_colegio.sql, función resumen_colegio) ya esconde toda
 * cifra con menos de 5 personas: aquí solo se decide qué se dice. Nunca nombres, ni rankings, ni filas por persona.
 */

/** Debajo de este número de personas, la base devuelve null. */
export const MINIMO_DE_PERSONAS_PARA_MOSTRAR = 5;

export const TEXTO_TODAVIA_POCOS = 'Todavía pocos para mostrar: aquí va lo que se arme';

export type TipoDelMes = { area: string; encuentros: number };

export type ResumenColegio = {
  encuentros: number | null;
  llegaron: number | null;
  volvieron: number | null;
  porTipo: TipoDelMes[] | null;
};

export type CifraDelMes = { numero: number; texto: string };

const cantidad = (n: number, una: string, varias: string) => (n === 1 ? una : varias);

/** ¿Hay al menos una cifra que la base dejó mostrar? Si no, va TEXTO_TODAVIA_POCOS y no hay tarjeta. */
export function hayAlgoQueCelebrar(resumen: ResumenColegio): boolean {
  return [resumen.encuentros, resumen.llegaron, resumen.volvieron].some((n) => n !== null);
}

/** Las cifras que sí se muestran, cada una con su texto corto. Las null se quedan fuera. */
export function cifrasDelMes(resumen: ResumenColegio): CifraDelMes[] {
  const cifras: CifraDelMes[] = [];
  if (resumen.encuentros !== null)
    cifras.push({ numero: resumen.encuentros, texto: cantidad(resumen.encuentros, 'encuentro armado', 'encuentros armados') });
  if (resumen.llegaron !== null)
    cifras.push({ numero: resumen.llegaron, texto: cantidad(resumen.llegaron, 'persona llegó', 'personas llegaron') });
  if (resumen.volvieron !== null)
    cifras.push({ numero: resumen.volvieron, texto: cantidad(resumen.volvieron, 'volvió a otro encuentro', 'volvieron a otro encuentro') });
  return cifras;
}

/** Lee lo que devuelve la base (por_tipo llega como jsonb) y descarta lo que no tenga forma. */
export function leerResumenColegio(fila: Record<string, unknown> | null | undefined): ResumenColegio {
  const numero = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const tipos = Array.isArray(fila?.por_tipo)
    ? (fila.por_tipo as unknown[]).flatMap((t) => {
        const { area, encuentros } = (t ?? {}) as Record<string, unknown>;
        return typeof area === 'string' && numero(encuentros) !== null ? [{ area, encuentros: encuentros as number }] : [];
      })
    : null;
  return { encuentros: numero(fila?.encuentros), llegaron: numero(fila?.llegaron), volvieron: numero(fila?.volvieron), porTipo: tipos };
}

/** El primer día del mes (AAAA-MM-01) en hora de Guatemala, para pedirle el mes a la base. */
export function primerDiaDelMes(fecha: Date): string {
  const [anio, mes] = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guatemala', year: 'numeric', month: '2-digit' })
    .format(fecha)
    .split('-');
  return `${anio}-${mes}-01`;
}

/**
 * "SI ALGO NO ESTUVO BIEN" (s67-1): cuándo el próximo presencial de quien organiza vuelve a pasar por una
 * persona de DORA. Basta un "Algo no estuvo bien" de alguien que llegó, posterior a su último presencial
 * aprobado. Sin sanción ni etiqueta: un reporte = revisión. La base hace lo mismo en revisar_evento()
 * (migración 20261228030000_algo_no_estuvo_bien_revision.sql).
 */

/** Un "¿Todo bien?" sobre un presencial de quien organiza. */
export type ReporteDespuesDelEncuentro = {
  bien: boolean;
  /** Tenía "Ya llegué" en ese presencial. */
  llego: boolean;
  /** Lo contestó quien organiza (no cuenta contra sí). */
  esQuienOrganiza: boolean;
  creado: Date;
};

/** ¿Este reporte pide que una persona mire el próximo presencial? */
function pideRevision(r: ReporteDespuesDelEncuentro, ultimaAprobadaEn: Date | null): boolean {
  if (r.bien || !r.llego || r.esQuienOrganiza) return false;
  return ultimaAprobadaEn === null || r.creado.getTime() > ultimaAprobadaEn.getTime();
}

/**
 * ¿El próximo presencial de quien organiza nace en revisión por un reporte?
 * `ultimaAprobadaEn` = cuándo se creó su último presencial aprobado (null si ninguno). Lo virtual nunca.
 */
export function necesitaRevisionPorReporte(
  modalidad: string,
  reportes: ReporteDespuesDelEncuentro[],
  ultimaAprobadaEn: Date | null,
): boolean {
  return modalidad === 'presencial' && reportes.some((r) => pideRevision(r, ultimaAprobadaEn));
}

// ===== Lo que se ve (s67-2) =====

/** En /admin/cuidado y /admin/revisar, sobre el presencial que espera por un reporte. Nunca se le dice a quien organiza quién fue. */
export const TEXTO_ESPERA_POR_REPORTE = 'Su próximo presencial espera tu revisión';

/** Para /familias: la revisión no es solo la puerta de entrada. */
export const LINEA_PARA_FAMILIAS = 'Si algo falla, una persona lo mira antes del próximo encuentro.';

export type PorQueEspera = 'lugar_nuevo' | 'primer_presencial' | 'otra_mirada';

/**
 * Por qué quien organiza ve sus ganas en revisión. Si el lugar es nuevo, por eso; si nunca le aprobaron un
 * presencial, es el primero; si ya tenía uno aprobado, la única razón que queda es un reporte: se le dice como
 * "otra mirada", sin decir quién ni qué.
 */
export function porQueEspera(lugarNuevo: boolean, yaTeniaAprobado: boolean): PorQueEspera {
  if (lugarNuevo) return 'lugar_nuevo';
  return yaTeniaAprobado ? 'otra_mirada' : 'primer_presencial';
}

/** Lo que lee quien organiza mientras espera: siempre con un camino, nunca un "no" pelado. */
export const TEXTOS_MIENTRAS_ESPERA: Record<PorQueEspera, string> = {
  lugar_nuevo: 'El lugar es nuevo en DORA: una persona de DORA lo está revisando junto con tus ganas. Cuando se apruebe, se publica y se puede sumar gente.',
  primer_presencial: 'Es tu primer encuentro en persona: una persona de DORA lo está revisando. Cuando se apruebe, se publica y se puede sumar gente.',
  otra_mirada: 'Tu próximo encuentro en persona lo mira una persona de DORA primero (≈1 día). Mientras tanto podés armar unas ganas virtuales.',
};

/** De lo que espera revisión, lo que es de alguien con un "Algo no estuvo bien" en /admin/cuidado. */
export function esperanPorReporte<T extends { organizadorId: string }>(pendientes: T[], organizadoresReportados: Iterable<string>): T[] {
  const reportados = new Set(organizadoresReportados);
  return pendientes.filter((p) => reportados.has(p.organizadorId));
}

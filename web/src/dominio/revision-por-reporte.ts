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

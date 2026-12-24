import { describe, expect, it } from 'vitest';
import { necesitaRevisionPorReporte, type ReporteDespuesDelEncuentro } from './revision-por-reporte';

const APROBADA = new Date('2026-12-01T10:00:00Z');
const DESPUES = new Date('2026-12-10T10:00:00Z');
const ANTES = new Date('2026-11-20T10:00:00Z');

const reporte = (cambios: Partial<ReporteDespuesDelEncuentro> = {}): ReporteDespuesDelEncuentro => ({
  bien: false, llego: true, esQuienOrganiza: false, creado: DESPUES, ...cambios,
});

describe('necesitaRevisionPorReporte', () => {
  it('un "Algo no estuvo bien" de quien llegó, después de la última aprobada, pide revisión', () => {
    expect(necesitaRevisionPorReporte('presencial', [reporte()], APROBADA)).toBe(true);
    expect(necesitaRevisionPorReporte('presencial', [reporte()], null)).toBe(true);
  });

  it('"Todo bien", quien no llegó o quien organiza no cuentan', () => {
    expect(necesitaRevisionPorReporte('presencial', [reporte({ bien: true })], APROBADA)).toBe(false);
    expect(necesitaRevisionPorReporte('presencial', [reporte({ llego: false })], APROBADA)).toBe(false);
    expect(necesitaRevisionPorReporte('presencial', [reporte({ esQuienOrganiza: true })], APROBADA)).toBe(false);
  });

  it('una aprobación posterior al reporte lo resuelve', () => {
    expect(necesitaRevisionPorReporte('presencial', [reporte({ creado: ANTES })], APROBADA)).toBe(false);
  });

  it('lo virtual nunca se frena por esto, y sin reportes tampoco', () => {
    expect(necesitaRevisionPorReporte('virtual', [reporte()], APROBADA)).toBe(false);
    expect(necesitaRevisionPorReporte('presencial', [], APROBADA)).toBe(false);
  });
});

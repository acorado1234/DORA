import { describe, expect, it } from 'vitest';
import {
  esperanPorReporte, necesitaRevisionPorReporte, porQueEspera, TEXTOS_MIENTRAS_ESPERA, type ReporteDespuesDelEncuentro,
} from './revision-por-reporte';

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

describe('Si algo no estuvo bien (2/2): lo que se ve', () => {
  it('quien organiza con lugar nuevo o sin aprobado ve lo de siempre; con aprobado, "otra mirada" con camino virtual', () => {
    expect(porQueEspera(true, true)).toBe('lugar_nuevo');
    expect(porQueEspera(false, false)).toBe('primer_presencial');
    expect(porQueEspera(false, true)).toBe('otra_mirada');
    expect(TEXTOS_MIENTRAS_ESPERA.otra_mirada).toContain('virtuales');
  });

  it('el texto de la otra mirada no culpa ni nombra a nadie', () => {
    for (const texto of Object.values(TEXTOS_MIENTRAS_ESPERA)) expect(texto).not.toMatch(/report|alguien dijo|no estuvo bien|\bno podés\b/i);
  });

  it('en cuidado solo aparecen las ganas por revisar de quien tiene un reporte', () => {
    const pendientes = [{ id: 'a', organizadorId: 'ana' }, { id: 'b', organizadorId: 'beto' }, { id: 'c', organizadorId: 'ana' }];
    expect(esperanPorReporte(pendientes, ['ana', 'zoe']).map((p) => p.id)).toEqual(['a', 'c']);
    expect(esperanPorReporte(pendientes, [])).toEqual([]);
  });
});

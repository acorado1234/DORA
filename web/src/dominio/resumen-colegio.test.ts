import { describe, expect, it } from 'vitest';
import {
  cifrasDelMes,
  hayAlgoQueCelebrar,
  leerResumenColegio,
  primerDiaDelMes,
  TEXTO_TODAVIA_POCOS,
  type ResumenColegio,
} from './resumen-colegio';

const vacio: ResumenColegio = { encuentros: null, llegaron: null, volvieron: null, porTipo: null };

describe('Lo que movió tu colegio (s74-1)', () => {
  it('con todo null no hay nada que celebrar y el texto lo dice sin un "no" pelado', () => {
    expect(hayAlgoQueCelebrar(vacio)).toBe(false);
    expect(cifrasDelMes(vacio)).toEqual([]);
    expect(TEXTO_TODAVIA_POCOS).toMatch(/^Todavía pocos/);
  });

  it('muestra solo las cifras que la base dejó pasar, en singular o plural', () => {
    const resumen = { ...vacio, encuentros: 1, llegaron: 12 };
    expect(hayAlgoQueCelebrar(resumen)).toBe(true);
    expect(cifrasDelMes(resumen)).toEqual([
      { numero: 1, texto: 'encuentro armado' },
      { numero: 12, texto: 'personas llegaron' },
    ]);
    expect(cifrasDelMes({ ...resumen, volvieron: 6 })[2]).toEqual({ numero: 6, texto: 'volvieron a otro encuentro' });
  });

  it('lee la fila de la base y descarta tipos sin forma', () => {
    expect(leerResumenColegio(null)).toEqual(vacio);
    expect(
      leerResumenColegio({ encuentros: 3, llegaron: 8, volvieron: null, por_tipo: [{ area: 'arte', encuentros: 2 }, { area: 7 }, null] }),
    ).toEqual({ encuentros: 3, llegaron: 8, volvieron: null, porTipo: [{ area: 'arte', encuentros: 2 }] });
  });

  it('pide el mes en hora de Guatemala (el 1 de enero a las 3 a. m. UTC todavía es diciembre)', () => {
    expect(primerDiaDelMes(new Date('2027-01-01T03:00:00Z'))).toBe('2026-12-01');
    expect(primerDiaDelMes(new Date('2027-01-15T18:00:00Z'))).toBe('2027-01-01');
  });
});

import { describe, expect, it } from 'vitest';
import {
  cifrasDelMes,
  hayAlgoQueCelebrar,
  leerResumenColegio,
  loQueViene,
  nombreDelMes,
  primerDiaDelMes,
  textoParaCompartirElMes,
  tiposConNombre,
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

describe('Lo que movió tu colegio · pantalla (s74-2)', () => {
  it('nombra el mes en hora de Guatemala', () => {
    expect(nombreDelMes(new Date('2027-01-01T03:00:00Z'))).toBe('diciembre');
    expect(nombreDelMes(new Date('2027-01-01T12:00:00Z'))).toBe('enero');
  });

  it('pone el nombre del área y "Otro" si no está en el catálogo', () => {
    const nombres: Record<string, string> = { deporte: 'Deporte' };
    expect(tiposConNombre([{ area: 'deporte', encuentros: 3 }, { area: 'otro', encuentros: 1 }], (id) => nombres[id]))
      .toEqual([{ area: 'Deporte', encuentros: 3 }, { area: 'Otro', encuentros: 1 }]);
    expect(tiposConNombre(null, () => undefined)).toEqual([]);
  });

  it('el mensaje para compartir lleva solo las cifras que se muestran, con DORA y sin lema', () => {
    const texto = textoParaCompartirElMes('Colegio Prueba', 'diciembre', cifrasDelMes({ ...vacio, encuentros: 4, llegaron: 12 }));
    expect(texto).toBe('Lo que movió Colegio Prueba en diciembre con DORA: 4 encuentros armados · 12 personas llegaron.');
    expect(texto).not.toMatch(/volvi|potencial/i);
  });

  it('lo que viene: a futuro, sin cancelar ni armadas, las 3 más cercanas', () => {
    const ahora = new Date('2026-12-28T12:00:00Z');
    const en = (h: number) => new Date(ahora.getTime() + h * 3_600_000);
    const e = (id: string, h: number, otros: { cancelado?: boolean; seArmo?: boolean } = {}) =>
      ({ id, titulo: id, iniciaEn: en(h), cancelado: false, seArmo: false, ...otros });
    const lista = [e('pasada', -2), e('cancelada', 5, { cancelado: true }), e('armada', 6, { seArmo: true }), e('d', 40), e('a', 3), e('b', 10), e('c', 20)];
    expect(loQueViene(lista, ahora).map((x) => x.id)).toEqual(['a', 'b', 'c']);
  });
});

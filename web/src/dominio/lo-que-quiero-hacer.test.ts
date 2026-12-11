import { describe, expect, it } from 'vitest';
import { cuantasGanasMostrar, ganasDelPerfil, tandaDeGanas, tituloLoQueQuiere, type GanasDelPerfil, type QuienMira } from './lo-que-quiero-hacer';

const AHORA = new Date('2026-12-10T18:00:00Z');
const DIA = 86_400_000;

function ganas(id: string, extra: Partial<GanasDelPerfil> = {}): GanasDelPerfil & { id: string } {
  const iniciaEn = new Date(AHORA.getTime() + 3 * DIA);
  return {
    id, modalidad: 'presencial', iniciaEn, duracionMin: 120, cierraEn: new Date(iniciaEn.getTime() - DIA),
    minimo: 5, maximo: null, inscritos: 1, cancelado: false, seArmo: false, comunidadId: 'abierta-1', revision: 'no_requiere', ...extra,
  };
}

const tipoDe = new Map([['abierta-1', 'abierta' as const], ['colegio-1', 'institucion' as const]]);
const afuera = (cambios: Partial<Extract<QuienMira, { esLaMismaPersona: false }>> = {}): QuienMira => ({
  esLaMismaPersona: false, duenaEsAdulta: true, miraAdulta: true, misComunidades: new Set(), tipoDe, ...cambios,
});
const ids = (lista: { id: string }[]) => lista.map((g) => g.id);

describe('ganasDelPerfil · tu perfil', () => {
  it('muestra las que no empiezan, también en revisión, y no las canceladas ni las pasadas', () => {
    const lista = [
      ganas('abierta'), ganas('en-revision', { revision: 'pendiente' }), ganas('cancelada', { cancelado: true }),
      ganas('pasada', { iniciaEn: new Date(AHORA.getTime() - DIA) }),
    ];
    expect(ids(ganasDelPerfil(lista, { esLaMismaPersona: true }, AHORA))).toEqual(['abierta', 'en-revision']);
  });

  it('ordena de la más cercana a la más lejana', () => {
    const lejos = ganas('lejos', { iniciaEn: new Date(AHORA.getTime() + 9 * DIA), cierraEn: new Date(AHORA.getTime() + 8 * DIA) });
    expect(ids(ganasDelPerfil([lejos, ganas('cerca')], { esLaMismaPersona: true }, AHORA))).toEqual(['cerca', 'lejos']);
  });
});

describe('ganasDelPerfil · perfil de otra persona', () => {
  it('entre 18+, muestra las publicadas de comunidades abiertas que aceptan gente', () => {
    expect(ids(ganasDelPerfil([ganas('a')], afuera(), AHORA))).toEqual(['a']);
  });

  it('no muestra las que esperan revisión, las que ya cerraron sin armarse ni las llenas', () => {
    const lista = [
      ganas('revision', { revision: 'pendiente' }),
      ganas('cerro', { cierraEn: new Date(AHORA.getTime() - 1000) }),
      ganas('llena', { inscritos: 6, maximo: 6, minimo: 5 }),
    ];
    expect(ganasDelPerfil(lista, afuera(), AHORA)).toEqual([]);
  });

  it('las de una institución solo se ven siendo miembro', () => {
    const delColegio = ganas('colegio', { comunidadId: 'colegio-1' });
    expect(ganasDelPerfil([delColegio], afuera(), AHORA)).toEqual([]);
    expect(ids(ganasDelPerfil([delColegio], afuera({ misComunidades: new Set(['colegio-1']) }), AHORA))).toEqual(['colegio']);
  });

  it('estudiantes: lo abierto no se ve si una de las dos personas no confirmó 18+', () => {
    expect(ganasDelPerfil([ganas('a')], afuera({ duenaEsAdulta: false }), AHORA)).toEqual([]);
    expect(ganasDelPerfil([ganas('a')], afuera({ miraAdulta: false }), AHORA)).toEqual([]);
  });

  it('una comunidad que no se puede leer (privada) o sin comunidad: nada', () => {
    const lista = [ganas('privada', { comunidadId: 'no-la-veo' }), ganas('suelta', { comunidadId: null })];
    expect(ganasDelPerfil(lista, afuera(), AHORA)).toEqual([]);
  });
});

describe('tanda y textos', () => {
  it('5 de entrada y hasta 30 con "todas"', () => {
    expect(cuantasGanasMostrar(undefined)).toBe(5);
    expect(cuantasGanasMostrar('99')).toBe(5);
    expect(cuantasGanasMostrar('todas')).toBe(30);
  });

  it('dice si quedó algo afuera', () => {
    const siete = Array.from({ length: 7 }, (_, i) => i);
    expect(tandaDeGanas(siete, 5)).toEqual({ ganas: [0, 1, 2, 3, 4], hayMas: true });
    expect(tandaDeGanas(siete, 30)).toEqual({ ganas: siete, hayMas: false });
  });

  it('primera persona en el tuyo, tercera en el de otra persona', () => {
    expect(tituloLoQueQuiere(true)).toBe('Lo que quiero hacer');
    expect(tituloLoQueQuiere(false)).toBe('Lo que quiere hacer');
  });
});

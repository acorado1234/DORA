import { describe, expect, it } from 'vitest';
import { cifraVisible, cifrasParaMostrar, contarNumeros, semanaDeGuatemala, semanasConSalida, type LlegadaParaNumeros } from './numeros-perfil';

function llegada(eventoId: string, fecha: string, extra: Partial<LlegadaParaNumeros> = {}): LlegadaParaNumeros {
  return { eventoId, comunidadId: null, iniciaEn: new Date(fecha), verificada: true, coincidieron: [], ...extra };
}

describe('Números del perfil: cifra visible', () => {
  it('con menos de 3 no hay cifra; desde 3 sí', () => {
    expect(cifraVisible(0)).toBeNull();
    expect(cifraVisible(2)).toBeNull();
    expect(cifraVisible(3)).toBe(3);
    expect(cifraVisible(15)).toBe(15);
  });
});

describe('Números del perfil: semana de Guatemala', () => {
  it('el domingo 23:30 de Guatemala es de la misma semana aunque en UTC ya sea lunes', () => {
    const domingoNoche = new Date('2026-11-23T05:30:00Z'); // dom 22 nov 23:30 en Guatemala
    const lunesTemprano = new Date('2026-11-23T06:00:00Z'); // lun 23 nov 00:00 en Guatemala
    const sabado = new Date('2026-11-21T18:00:00Z');
    expect(semanaDeGuatemala(domingoNoche)).toBe(semanaDeGuatemala(sabado));
    expect(semanaDeGuatemala(lunesTemprano)).toBe(semanaDeGuatemala(domingoNoche) + 1);
  });
});

describe('Números del perfil: semanas en que saliste (nunca racha)', () => {
  it('cuenta cada semana con al menos una llegada', () => {
    const fechas = ['2026-11-23T15:00:00Z', '2026-11-18T23:00:00Z', '2026-11-12T23:00:00Z'].map((f) => new Date(f));
    expect(semanasConSalida(fechas)).toBe(3);
  });

  it('una semana sin llegadas no resta: los huecos no castigan', () => {
    const fechas = ['2026-11-18T23:00:00Z', '2026-11-04T23:00:00Z', '2026-10-28T23:00:00Z'].map((f) => new Date(f));
    expect(semanasConSalida(fechas)).toBe(3);
    expect(semanasConSalida([new Date('2026-09-02T23:00:00Z')])).toBe(1);
  });

  it('dos encuentros la misma semana cuentan una sola semana', () => {
    const fechas = ['2026-11-17T23:00:00Z', '2026-11-20T23:00:00Z'].map((f) => new Date(f));
    expect(semanasConSalida(fechas)).toBe(1);
    expect(semanasConSalida([])).toBe(0);
  });
});

describe('Números del perfil: contar', () => {
  it('solo suman las llegadas verificadas', () => {
    const numeros = contarNumeros(
      [
        llegada('a', '2026-11-18T23:00:00Z', { comunidadId: 'c1', coincidieron: ['p1', 'p2'] }),
        llegada('b', '2026-11-12T23:00:00Z', { comunidadId: 'c1', coincidieron: ['p2', 'p3'] }),
        llegada('c', '2026-11-05T23:00:00Z', { comunidadId: 'c2', coincidieron: ['p4'], verificada: false }),
      ],
    );
    expect(numeros).toEqual({ encuentros: 2, comunidades: 1, personas: 3, semanasConSalida: 2 });
  });

  it('un mismo encuentro repetido suma una vez', () => {
    const numeros = contarNumeros([llegada('a', '2026-11-18T23:00:00Z'), llegada('a', '2026-11-18T23:00:00Z')]);
    expect(numeros.encuentros).toBe(1);
  });
});

describe('Números del perfil: qué se muestra', () => {
  const numeros = { encuentros: 15, comunidades: 2, personas: 9, semanasConSalida: 3 };

  it('solo las cifras de 3 o más, en orden fijo', () => {
    expect(cifrasParaMostrar(numeros, { esLaMismaPersona: false, perfilEsEstudiante: false })).toEqual([
      { etiqueta: 'Encuentros', valor: 15 },
      { etiqueta: 'Gente conocida en persona', valor: 9 },
      { etiqueta: 'Semanas en que saliste', valor: 3 },
    ]);
  });

  it('de un estudiante, nadie más ve sus números; la misma persona sí', () => {
    expect(cifrasParaMostrar(numeros, { esLaMismaPersona: false, perfilEsEstudiante: true })).toEqual([]);
    expect(cifrasParaMostrar(numeros, { esLaMismaPersona: true, perfilEsEstudiante: true })).toHaveLength(3);
  });
});

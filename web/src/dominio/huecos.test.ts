import { describe, expect, it } from 'vitest';
import {
  CUPO_HUECO_MAX, NOTA_HUECO_DE_SIEMPRE, huecoDelFormulario, huecoValido, leerHuecoDelFormulario, notaDelHueco, problemaDelHueco, queHacerConElHueco,
  type HuecoParaRevisar, llenarDesdeHueco, MESAS_EN_IDEAS, mesasParaIdeas } from './huecos';
import { MINIMO_DESCONOCIDOS } from './minimos';

const ahora = new Date('2026-11-28T18:00:00Z');

function hueco(cambios: Partial<HuecoParaRevisar> = {}): HuecoParaRevisar {
  return { estadoLugar: 'aprobado', iniciaEn: new Date('2026-12-03T00:00:00Z'), cupo: 6, nota: '', ...cambios };
}

describe('Hay mesa: huecoValido', () => {
  it('acepta un hueco futuro, en lugar aprobado y con cupo para el mínimo', () => {
    expect(huecoValido(hueco(), ahora)).toBe(true);
    expect(problemaDelHueco(hueco(), ahora)).toBeNull();
  });

  it('no acepta lugares en revisión ni rechazados (regla de fuego 2)', () => {
    expect(huecoValido(hueco({ estadoLugar: 'en_revision' }), ahora)).toBe(false);
    expect(huecoValido(hueco({ estadoLugar: 'rechazado' }), ahora)).toBe(false);
    expect(problemaDelHueco(hueco({ estadoLugar: 'en_revision' }), ahora)).toContain('catálogo');
  });

  it('no acepta huecos que ya pasaron, ni justo ahora, ni fechas rotas', () => {
    expect(huecoValido(hueco({ iniciaEn: new Date('2026-11-27T18:00:00Z') }), ahora)).toBe(false);
    expect(huecoValido(hueco({ iniciaEn: ahora }), ahora)).toBe(false);
    expect(huecoValido(hueco({ iniciaEn: new Date('no es fecha') }), ahora)).toBe(false);
  });

  it('el cupo va del mínimo entre desconocidos a 20, en números enteros', () => {
    expect(huecoValido(hueco({ cupo: MINIMO_DESCONOCIDOS }), ahora)).toBe(true);
    expect(huecoValido(hueco({ cupo: CUPO_HUECO_MAX }), ahora)).toBe(true);
    expect(huecoValido(hueco({ cupo: MINIMO_DESCONOCIDOS - 1 }), ahora)).toBe(false);
    expect(huecoValido(hueco({ cupo: CUPO_HUECO_MAX + 1 }), ahora)).toBe(false);
    expect(huecoValido(hueco({ cupo: 5.5 }), ahora)).toBe(false);
    expect(problemaDelHueco(hueco({ cupo: 3 }), ahora)).toBe('El cupo va de 5 a 20 personas.');
  });

  it('la nota es corta', () => {
    expect(huecoValido(hueco({ nota: 'x'.repeat(80) }), ahora)).toBe(true);
    expect(huecoValido(hueco({ nota: 'x'.repeat(81) }), ahora)).toBe(false);
  });
});

describe('Hay mesa: notaDelHueco', () => {
  it('usa la nota de siempre si viene vacía y limpia espacios', () => {
    expect(notaDelHueco('')).toBe(NOTA_HUECO_DE_SIEMPRE);
    expect(notaDelHueco(null)).toBe(NOTA_HUECO_DE_SIEMPRE);
    expect(notaDelHueco('  Mesa del fondo  ')).toBe('Mesa del fondo');
  });
});

describe('Hay mesa: del formulario de /admin/lugares al hueco', () => {
  function formulario(campos: Record<string, string>): FormData {
    const f = new FormData();
    for (const [campo, valor] of Object.entries(campos)) f.set(campo, valor);
    return f;
  }

  it('lee los campos tal cual y lo que falta queda vacío', () => {
    expect(leerHuecoDelFormulario(formulario({ lugarId: 'abc', fecha: '2026-12-05', cupo: '6' }))).toEqual({
      lugarId: 'abc', fecha: '2026-12-05', hora: '', cupo: '6', nota: '',
    });
  });

  it('el día y la hora son de Guatemala (UTC-6) y la nota va sin espacios de más', () => {
    const h = huecoDelFormulario({ lugarId: 'abc', fecha: '2026-12-05', hora: '18:30', cupo: '8', nota: '  Mesa   del fondo ' }, 'aprobado');
    expect(h.iniciaEn.toISOString()).toBe('2026-12-06T00:30:00.000Z');
    expect(h.cupo).toBe(8);
    expect(h.nota).toBe('Mesa del fondo');
    expect(huecoValido(h, ahora)).toBe(true);
  });

  it('sin hora, con cupo escrito raro o en un lugar en revisión, dice qué falta', () => {
    const base = { lugarId: 'abc', fecha: '2026-12-05', hora: '18:30', cupo: '8', nota: '' };
    expect(problemaDelHueco(huecoDelFormulario({ ...base, hora: '' }, 'aprobado'), ahora)).toMatch(/día y una hora/);
    expect(problemaDelHueco(huecoDelFormulario({ ...base, cupo: 'seis' }, 'aprobado'), ahora)).toMatch(/cupo/);
    expect(problemaDelHueco(huecoDelFormulario(base, 'en_revision'), ahora)).toMatch(/catálogo/);
  });
});

describe('Hay mesa: queHacerConElHueco (s36-2)', () => {
  it('un hueco libre se arma con un toque', () => {
    expect(queHacerConElHueco({ eventoId: null, eventoCancelado: false })).toEqual({ tipo: 'armar' });
  });

  it('un hueco ya tomado lleva a sumarse a esas ganas, no a duplicarlas', () => {
    expect(queHacerConElHueco({ eventoId: 'ganas-de-ana', eventoCancelado: false })).toEqual({ tipo: 'sumarse', eventoId: 'ganas-de-ana' });
  });

  it('si las ganas que lo tomaron se cancelaron, vuelve a estar libre', () => {
    expect(queHacerConElHueco({ eventoId: 'ganas-de-ana', eventoCancelado: true })).toEqual({ tipo: 'armar' });
  });
});

describe('Hay mesa en Ideas: mesasParaIdeas y llenarDesdeHueco (s36-2)', () => {
  const dia = (h: number) => new Date(Date.UTC(2026, 11, 10, h));

  it('las mesas de tu zona salen primero y nunca más de MESAS_EN_IDEAS', () => {
    const mesas = [
      { id: 'a', zona: 'Zona 4', iniciaEn: dia(1) }, { id: 'b', zona: 'Zona 10', iniciaEn: dia(5) },
      { id: 'c', zona: 'Zona 1', iniciaEn: dia(2) }, { id: 'd', zona: 'Zona 10', iniciaEn: dia(3) },
    ];
    expect(mesasParaIdeas(mesas, 'Zona 10').map((m) => m.id)).toEqual(['d', 'b', 'a']);
    expect(mesasParaIdeas(mesas, null)).toHaveLength(MESAS_EN_IDEAS);
    expect(mesasParaIdeas(mesas, null)[0].id).toBe('a');
  });

  it('"Lo armo" llena lugar, día y hora de Guatemala, duración y el cupo de la mesa como máximo', () => {
    const datos = llenarDesdeHueco({ lugarId: 'biblio', iniciaEn: new Date('2026-12-11T00:30:00Z'), duracionMin: 90, cupo: 8 });
    expect(datos).toEqual({ modalidad: 'presencial', lugarId: 'biblio', fecha: '2026-12-10', hora: '18:30', duracionMin: '90', maximo: '8' });
  });

  it('una duración que el formulario no ofrece arranca en la más corta', () => {
    expect(llenarDesdeHueco({ lugarId: 'x', iniciaEn: dia(20), duracionMin: 45, cupo: 5 }).duracionMin).toBe('60');
  });
});

/** PRUEBAS DE "ME GUSTARÍA": desde cuántos se dice el número, qué se muestra y cuánto vale una marca. */
import { describe, expect, it } from 'vitest';
import { buscarIdea, ideasParaPersona } from './ideas';
import {
  alTocar, conteosDelCatalogo, lasQueSePuedenArmar, listaParaJuntar, opcionesParaMarcar, OPCIONES_A_LA_VISTA, sigueVigente, textoDeCuantos,
} from './me-gustaria';

const AJEDREZ = { titulo: 'Jugar ajedrez en un café' };

describe('me gustaría', () => {
  it('está lista desde 3 personas', () => {
    expect([0, 2, 3, 12].map(listaParaJuntar)).toEqual([false, false, true, true]);
  });

  it('con menos de 3 no dice cuántos', () => {
    for (const cuantos of [0, 1, 2]) {
      expect(textoDeCuantos(AJEDREZ, 'Zona 10', cuantos, false)).toBe('Sé de los primeros');
      expect(textoDeCuantos(AJEDREZ, 'Zona 10', cuantos, true)).toBe('Sos de los primeros');
    }
  });

  it('con 3 o más dice cuántos, qué y en qué zona; "Somos" solo si la marcaste', () => {
    expect(textoDeCuantos(AJEDREZ, 'Zona 10', 4, true)).toBe('Somos 4 con ganas de jugar ajedrez en un café en Zona 10');
    expect(textoDeCuantos(AJEDREZ, 'Mixco', 3, false)).toBe('Hay 3 personas con ganas de jugar ajedrez en un café en Mixco');
  });

  it('muestra solo ideas del catálogo, y nunca con menos de 3', () => {
    const conteos = [{ idea: 'ajedrez', cuantos: 5 }, { idea: 'algo-inventado', cuantos: 9 }, { idea: 'caminata', cuantos: 2 }];
    expect(conteosDelCatalogo(conteos).map((c) => [c.idea.id, c.cuantos])).toEqual([['ajedrez', 5]]);
  });

  it('una marca vale 30 días', () => {
    const ahora = new Date('2026-12-31T12:00:00Z');
    expect(sigueVigente('2026-12-02T12:00:00Z', ahora)).toBe(true);
    expect(sigueVigente('2026-12-01T12:00:00Z', ahora)).toBe(false);
  });
});

describe('las opciones de me gustaría', () => {
  const ahora = new Date('2026-12-17T18:00:00Z');
  const creado = '2026-12-16T18:00:00Z';
  const sugeridas = [buscarIdea('ajedrez')!, buscarIdea('caminata')!];

  it('a cada persona le salen 6, aunque tenga todos los intereses', () => {
    expect(ideasParaPersona([], ahora, true, OPCIONES_A_LA_VISTA)).toHaveLength(6);
    expect(new Set(ideasParaPersona(['deporte', 'arte', 'musica', 'baile', 'lectura'], ahora, true, OPCIONES_A_LA_VISTA).map((i) => i.id)).size).toBe(6);
  });

  it('sin zona se ven igual, sin marcar y sin número', () => {
    expect(opcionesParaMarcar(sugeridas, [], [], null, ahora)).toEqual([
      { idea: 'ajedrez', titulo: 'Jugar ajedrez en un café', zona: null, marcada: false, cuantos: 0 },
      { idea: 'caminata', titulo: 'Caminata por la mañana', zona: null, marcada: false, cuantos: 0 },
    ]);
  });

  it('marcar no cambia el orden', () => {
    const opciones = opcionesParaMarcar(sugeridas, [{ idea: 'caminata', zona: 'Zona 10', creado }], [], 'Zona 10', ahora);
    expect(opciones.map((o) => [o.idea, o.marcada])).toEqual([['ajedrez', false], ['caminata', true]]);
  });

  it('suma hasta 3 que ya juntan gente en la zona, sin repetir', () => {
    const conteos = ['ajedrez', 'salsa', 'dibujar', 'aves', 'guitarra'].map((idea, i) => ({ idea, cuantos: 9 - i }));
    expect(opcionesParaMarcar(sugeridas, [], conteos, 'Zona 10', ahora).map((o) => [o.idea, o.cuantos]))
      .toEqual([['ajedrez', 9], ['caminata', 0], ['salsa', 8], ['dibujar', 7]]);
  });

  it('lo que marcaste siempre se puede quitar, también en otra zona; lo vencido no sale', () => {
    const marcas = [
      { idea: 'salsa', zona: 'Zona 10', creado }, { idea: 'ajedrez', zona: 'Mixco', creado }, { idea: 'aves', zona: 'Zona 10', creado: '2026-11-01T00:00:00Z' },
    ];
    expect(opcionesParaMarcar(sugeridas, marcas, [], 'Zona 10', ahora).map((o) => [o.idea, o.zona, o.marcada])).toEqual([
      ['ajedrez', 'Zona 10', false], ['caminata', 'Zona 10', false], ['salsa', 'Zona 10', true], ['ajedrez', 'Mixco', true],
    ]);
  });

  it('al tocar cambia solo esa, y el número solo si ya se sabía', () => {
    const opciones = opcionesParaMarcar(sugeridas, [], [{ idea: 'ajedrez', cuantos: 3 }], 'Zona 10', ahora);
    const conAjedrez = alTocar(opciones, opciones[0]);
    expect(conAjedrez.map((o) => [o.marcada, o.cuantos])).toEqual([[true, 4], [false, 0]]);
    expect(alTocar(conAjedrez, conAjedrez[0])).toEqual(opciones);
    expect(alTocar(opciones, opciones[1])[1]).toMatchObject({ marcada: true, cuantos: 0 });
  });

  it('"Armarlas" sale desde 3, primero lo tuyo', () => {
    const opciones = opcionesParaMarcar(sugeridas, [{ idea: 'caminata', zona: 'Zona 10', creado }],
      [{ idea: 'ajedrez', cuantos: 7 }, { idea: 'caminata', cuantos: 3 }], 'Zona 10', ahora);
    expect(lasQueSePuedenArmar(opciones).map((o) => o.idea)).toEqual(['caminata', 'ajedrez']);
    expect(lasQueSePuedenArmar(alTocar(opciones, opciones[1])).map((o) => o.idea)).toEqual(['ajedrez']);
  });
});

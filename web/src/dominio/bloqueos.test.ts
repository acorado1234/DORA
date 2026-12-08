import { describe, expect, it } from 'vitest';
import { correoParaReportar, sinBloqueadas, vaAlguienQueBloqueaste } from './bloqueos';

type Ganas = { id: string; organizador: string };
const deQuien = (g: Ganas) => g.organizador;
const ganas: Ganas[] = [
  { id: 'g1', organizador: 'ana' },
  { id: 'g2', organizador: 'beto' },
  { id: 'g3', organizador: 'carla' },
  { id: 'g4', organizador: 'beto' },
];

describe('sinBloqueadas', () => {
  it('quita todo lo de las personas con bloqueo y deja el orden', () => {
    expect(sinBloqueadas(ganas, ['beto'], deQuien).map((g) => g.id)).toEqual(['g1', 'g3']);
  });

  it('sin bloqueos, la lista queda igual (y es una copia)', () => {
    const resultado = sinBloqueadas(ganas, [], deQuien);
    expect(resultado).toEqual(ganas);
    expect(resultado).not.toBe(ganas);
  });

  it('acepta un Set y nombres que no están en la lista', () => {
    expect(sinBloqueadas(ganas, new Set(['carla', 'dani']), deQuien).map((g) => g.id)).toEqual(['g1', 'g2', 'g4']);
  });

  it('con una lista vacía devuelve vacía', () => {
    expect(sinBloqueadas([], ['ana'], deQuien)).toEqual([]);
  });
});

describe('vaAlguienQueBloqueaste', () => {
  const inscritas = ['uno', 'dos', 'tres'];
  it('sale en persona si voy y alguien de las inscritas es una que bloqueé', () => {
    expect(vaAlguienQueBloqueaste({ modalidad: 'presencial', voy: true }, inscritas, ['dos'])).toBe(true);
  });
  it('no sale si no bloqueé a nadie de las que van', () => {
    expect(vaAlguienQueBloqueaste({ modalidad: 'presencial', voy: true }, inscritas, ['cuatro'])).toBe(false);
    expect(vaAlguienQueBloqueaste({ modalidad: 'presencial', voy: true }, inscritas, [])).toBe(false);
  });
  it('no sale en virtual ni si no voy', () => {
    expect(vaAlguienQueBloqueaste({ modalidad: 'virtual', voy: true }, inscritas, ['dos'])).toBe(false);
    expect(vaAlguienQueBloqueaste({ modalidad: 'presencial', voy: false }, inscritas, ['dos'])).toBe(false);
  });
});

describe('correoParaReportar', () => {
  it('lleva el enlace del encuentro y un asunto claro', () => {
    const correo = correoParaReportar('equipo@dora.gt', 'https://dora.gt/eventos/abc');
    expect(correo.startsWith('mailto:equipo@dora.gt?subject=Reportar%20algo%20en%20un%20encuentro')).toBe(true);
    expect(decodeURIComponent(correo)).toContain('Encuentro: https://dora.gt/eventos/abc');
  });
});

import { describe, expect, it } from 'vitest';
import {
  DURACIONES_DE_RATO, DURACION_DE_SIEMPRE, claveDeRato, conDuracion, duracionPorDefecto, nombreDeChip, nombreCortoDeDuracion, textoDeDuracion,
} from './duracion';

// Guatemala es UTC-6 todo el año: jueves 3 dic 2026, 7 p. m. = viernes 4 dic, 01:00 UTC.
const JUEVES_7PM = new Date('2026-12-04T01:00:00Z');

describe('duracionPorDefecto', () => {
  it('presencial entre desconocidos nace de una hora', () => {
    expect(duracionPorDefecto('presencial', true)).toBe(60);
  });
  it('lo demás queda como siempre', () => {
    expect(duracionPorDefecto('presencial', false)).toBe(DURACION_DE_SIEMPRE);
    expect(duracionPorDefecto('virtual', true)).toBe(DURACION_DE_SIEMPRE);
    expect(duracionPorDefecto('virtual', false)).toBe(DURACION_DE_SIEMPRE);
  });
});

describe('las 3 opciones', () => {
  it('son un rato, un buen rato y la tarde, en ese orden', () => {
    expect(DURACIONES_DE_RATO.map((d) => [d.minutos, d.nombre])).toEqual([
      [60, 'Un rato (1 h)'], [120, 'Un buen rato (2 h)'], [240, 'La tarde'],
    ]);
  });
  it('en el chip, "(1 h)" no se parte en dos líneas', () => {
    expect(nombreDeChip('Un rato (1 h)')).toBe('Un rato (1\u00a0h)');
    expect(nombreDeChip('La tarde')).toBe('La tarde');
  });
  it('caben en lo que acepta la base (15 a 1440 min)', () => {
    for (const d of DURACIONES_DE_RATO) expect(d.minutos >= 15 && d.minutos <= 1440).toBe(true);
  });
  it('se marca el chip que corresponde, o ninguno', () => {
    expect(claveDeRato(60)).toBe('un_rato');
    expect(claveDeRato(120)).toBe('buen_rato');
    expect(claveDeRato(240)).toBe('tarde');
    expect(claveDeRato(90)).toBeNull();
  });
});

describe('textoDeDuracion', () => {
  it('dice cuánto dura y cuándo, en hora de Guatemala', () => {
    expect(textoDeDuracion(60, JUEVES_7PM)).toBe('Una hora · jueves 7 p. m.');
    expect(textoDeDuracion(120, JUEVES_7PM)).toBe('Dos horas · jueves 7 p. m.');
    expect(textoDeDuracion(240, JUEVES_7PM)).toBe('La tarde · jueves 7 p. m.');
  });
  it('otra duración se redondea a horas', () => {
    expect(nombreCortoDeDuracion(90)).toBe('1,5 h');
    expect(nombreCortoDeDuracion(180)).toBe('3 h');
    expect(nombreCortoDeDuracion(15)).toBe('0,5 h');
    expect(textoDeDuracion(180, JUEVES_7PM)).toBe('3 h · jueves 7 p. m.');
  });
  it('mañana, mediodía y con minutos', () => {
    expect(textoDeDuracion(60, new Date('2026-12-05T15:30:00Z'))).toBe('Una hora · sábado 9:30 a. m.');
    expect(textoDeDuracion(60, new Date('2026-12-06T18:00:00Z'))).toBe('Una hora · domingo 12 m.');
    expect(textoDeDuracion(60, new Date('2026-12-07T06:00:00Z'))).toBe('Una hora · lunes 12 a. m.');
  });
});

describe('conDuracion', () => {
  it('pone cuánto dura antes de cuándo (para "Hoy a las…" y "Mañana a las…")', () => {
    expect(conDuracion(60, 'Hoy a las 19:00')).toBe('Una hora · Hoy a las 19:00');
    expect(conDuracion(120, 'sáb 5 dic · 11:00')).toBe('Dos horas · sáb 5 dic · 11:00');
    expect(conDuracion(90, 'Mañana a las 10:00')).toBe('1,5 h · Mañana a las 10:00');
  });
});

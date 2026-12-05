import { describe, expect, it } from 'vitest';
import { ACCION_DEL_MOMENTO, candidatosParaAhora, encuentroDeAhora, textoYaVan, momentoDelEncuentro, type EncuentroParaAhora } from './ahora';

// Sábado 28 nov, 10:00 en Guatemala (UTC-6).
const inicia = new Date('2026-11-28T10:00:00-06:00');
const encuentro = (extra: Partial<EncuentroParaAhora> = {}): EncuentroParaAhora =>
  ({ iniciaEn: inicia, duracionMin: 120, modalidad: 'presencial', cancelado: false, ...extra });
const aLos = (min: number) => new Date(inicia.getTime() + min * 60_000);

describe('Ahora: el momento del encuentro', () => {
  it('2 h antes exacto ya es "antes"; un minuto más temprano, nada', () => {
    expect(momentoDelEncuentro(aLos(-120), encuentro())).toBe('antes');
    expect(momentoDelEncuentro(aLos(-121), encuentro())).toBeNull();
  });

  it('de 1 h a 30 min antes es "en camino"', () => {
    expect(momentoDelEncuentro(aLos(-61), encuentro())).toBe('antes');
    expect(momentoDelEncuentro(aLos(-60), encuentro())).toBe('en camino');
    expect(momentoDelEncuentro(aLos(-31), encuentro())).toBe('en camino');
  });

  it('la ventana es la misma de "Ya llegué": de 30 min antes a 1 h después', () => {
    expect(momentoDelEncuentro(aLos(-30), encuentro())).toBe('en la ventana');
    expect(momentoDelEncuentro(aLos(0), encuentro())).toBe('en la ventana');
    expect(momentoDelEncuentro(aLos(60), encuentro())).toBe('en la ventana');
  });

  it('mientras pasa el encuentro no hay tarjeta: el teléfono se guarda', () => {
    expect(momentoDelEncuentro(aLos(61), encuentro())).toBeNull();
    expect(momentoDelEncuentro(aLos(109), encuentro())).toBeNull();
  });

  it('"por cerrar" va de 10 min antes del fin hasta que toca "¿Ya estás en casa?"', () => {
    expect(momentoDelEncuentro(aLos(110), encuentro())).toBe('por cerrar');
    expect(momentoDelEncuentro(aLos(120 + 29), encuentro())).toBe('por cerrar');
  });

  it('en un encuentro de 1 h, a los 55 min ya es "por cerrar" (gana a la ventana de "Ya llegué")', () => {
    expect(momentoDelEncuentro(aLos(20), encuentro({ duracionMin: 60 }))).toBe('en la ventana');
    expect(momentoDelEncuentro(aLos(55), encuentro({ duracionMin: 60 }))).toBe('por cerrar');
  });

  it('"después" dura 1 h desde que toca "¿Ya estás en casa?" (30 min tras el fin)', () => {
    expect(momentoDelEncuentro(aLos(120 + 30), encuentro())).toBe('después');
    expect(momentoDelEncuentro(aLos(120 + 90), encuentro())).toBe('después');
    expect(momentoDelEncuentro(aLos(120 + 91), encuentro())).toBeNull();
  });

  it('en línea o cancelado: nunca', () => {
    expect(momentoDelEncuentro(aLos(0), encuentro({ modalidad: 'virtual' }))).toBeNull();
    expect(momentoDelEncuentro(aLos(0), encuentro({ cancelado: true }))).toBeNull();
  });

  it('cada momento tiene una sola acción', () => {
    expect(ACCION_DEL_MOMENTO['en la ventana']).toBe('Ya llegué');
    expect(ACCION_DEL_MOMENTO['por cerrar']).toBe('Me quiero ir');
    expect(Object.values(ACCION_DEL_MOMENTO)).toHaveLength(5);
  });
});

describe('Ahora: con dos encuentros el mismo día', () => {
  const manana = encuentro({ iniciaEn: inicia, duracionMin: 60 });
  const tarde = encuentro({ iniciaEn: aLos(150), duracionMin: 60 });

  it('gana el que empieza más cerca de ahora', () => {
    // 10:40: el de la mañana sigue en su ventana (40 min) y el de las 12:30 está "antes" (110 min).
    expect(encuentroDeAhora(aLos(40), [tarde, manana])).toEqual({ encuentro: manana, momento: 'en la ventana' });
    // 11:59: el de la mañana está en "¿Ya estás en casa?" (119 min) y el de las 12:30 "en camino" (31 min).
    expect(encuentroDeAhora(aLos(119), [manana, tarde])?.encuentro).toBe(tarde);
  });

  it('si solo uno tiene momento, ese; si ninguno, nada', () => {
    expect(encuentroDeAhora(aLos(-90), [manana, tarde])).toEqual({ encuentro: manana, momento: 'antes' });
    expect(encuentroDeAhora(aLos(-300), [manana, tarde])).toBeNull();
    expect(encuentroDeAhora(aLos(0), [])).toBeNull();
  });

  it('si empatan, el que empieza primero', () => {
    const otro = encuentro({ iniciaEn: aLos(0) });
    expect(encuentroDeAhora(aLos(0), [otro, manana])?.encuentro).toBe(otro);
    const a = encuentro({ iniciaEn: aLos(-40) });
    const b = encuentro({ iniciaEn: aLos(40) });
    expect(encuentroDeAhora(aLos(0), [b, a])?.encuentro).toBe(a);
  });
});

describe('textoYaVan', () => {
  it('con y sin tope', () => {
    expect(textoYaVan(5, 8)).toBe('Ya van 5 de 8');
    expect(textoYaVan(5, null)).toBe('Ya van 5');
  });
});

describe('candidatosParaAhora', () => {
  const ganas = (extra: Record<string, unknown> = {}) => ({
    ...encuentro(), cierraEn: aLos(-24 * 60), minimo: 5, maximo: null, inscritos: 5, revision: 'no_requiere', ...extra,
  });
  it('entran las armadas por pasar y las que acaban de terminar (para "¿Ya estás en casa?")', () => {
    const porPasar = ganas();
    expect(candidatosParaAhora([porPasar], aLos(-90))).toEqual([porPasar]);
    expect(candidatosParaAhora([porPasar], aLos(120 + 45))).toEqual([porPasar]);
    expect(momentoDelEncuentro(aLos(120 + 45), porPasar)).toBe('después');
  });
  it('nunca las que no se armaron, las canceladas ni las que esperan revisión', () => {
    expect(candidatosParaAhora([ganas({ inscritos: 3 })], aLos(120 + 45))).toEqual([]);
    expect(candidatosParaAhora([ganas({ cancelado: true })], aLos(-90))).toEqual([]);
    expect(candidatosParaAhora([ganas({ revision: 'pendiente' })], aLos(-90))).toEqual([]);
  });
});

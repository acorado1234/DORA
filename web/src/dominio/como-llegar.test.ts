import { describe, expect, it } from 'vitest';
import { enlacesParaLlegar, puedeVerComoLlegar, type LugarParaLlegar } from './como-llegar';
import type { EventoParaReglas } from './eventos';

const ahora = new Date('2026-11-20T12:00:00Z');
const inicia = new Date('2026-11-22T00:30:00Z');

const encuentro = (extra: Partial<EventoParaReglas> = {}): EventoParaReglas => ({
  modalidad: 'presencial', iniciaEn: inicia, duracionMin: 120, cancelado: false,
  cierraEn: new Date(inicia.getTime() - 24 * 3_600_000), minimo: 5, maximo: null, inscritos: 5, ...extra,
});
const lugar = (extra: Partial<LugarParaLlegar> = {}): LugarParaLlegar =>
  ({ nombre: 'Café Zona 4', direccion: '4a Avenida 1-23, Zona 4', estado: 'aprobado', latitud: 14.6201, longitud: -90.5101, ...extra });

describe('Cómo llegar: quién ve los botones', () => {
  it('apuntada a un presencial en un lugar del catálogo: sí', () => {
    expect(puedeVerComoLlegar(encuentro(), lugar(), true, ahora)).toBe(true);
  });

  it('no apuntada, virtual o sin lugar: no', () => {
    expect(puedeVerComoLlegar(encuentro(), lugar(), false, ahora)).toBe(false);
    expect(puedeVerComoLlegar(encuentro({ modalidad: 'virtual' }), lugar(), true, ahora)).toBe(false);
    expect(puedeVerComoLlegar(encuentro(), null, true, ahora)).toBe(false);
  });

  it('lugar en revisión o rechazado, ganas canceladas o ya terminadas: no', () => {
    expect(puedeVerComoLlegar(encuentro(), lugar({ estado: 'en_revision' }), true, ahora)).toBe(false);
    expect(puedeVerComoLlegar(encuentro(), lugar({ estado: 'rechazado' }), true, ahora)).toBe(false);
    expect(puedeVerComoLlegar(encuentro({ cancelado: true }), lugar(), true, ahora)).toBe(false);
    expect(puedeVerComoLlegar(encuentro(), lugar(), true, new Date('2026-11-23T00:00:00Z'))).toBe(false);
  });

  it('si se liberó un lugar (ya armada, falta 1 tras la decisión), todavía no: no es seguro que se haga', () => {
    const despuesDeLaDecision = new Date(inicia.getTime() - 5 * 3_600_000);
    expect(puedeVerComoLlegar(encuentro({ inscritos: 4, seArmo: true }), lugar(), true, despuesDeLaDecision)).toBe(false);
    expect(puedeVerComoLlegar(encuentro({ inscritos: 5, seArmo: true }), lugar(), true, despuesDeLaDecision)).toBe(true);
  });
});

describe('Cómo llegar: enlaces', () => {
  it('con coordenadas arma Maps y Waze con lat,lon', () => {
    const { maps, waze } = enlacesParaLlegar(lugar());
    expect(maps).toBe('https://www.google.com/maps/search/?api=1&query=14.6201%2C-90.5101');
    expect(waze).toBe('https://waze.com/ul?ll=14.6201%2C-90.5101&navigate=yes');
  });

  it('sin coordenadas, solo Maps con nombre y dirección codificados', () => {
    const { maps, waze } = enlacesParaLlegar(lugar({ latitud: null, longitud: null }));
    expect(maps).toBe(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Café Zona 4, 4a Avenida 1-23, Zona 4')}`);
    expect(waze).toBeNull();
  });

  it('nunca lleva nada que no sea el lugar público', () => {
    const { maps, waze } = enlacesParaLlegar(lugar());
    for (const enlace of [maps, waze ?? '']) {
      expect(enlace).not.toMatch(/nombre=|perfil|sena|punto/i);
    }
  });
});

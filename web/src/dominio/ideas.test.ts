import { describe, expect, it } from 'vitest';
import { AREAS } from './catalogos';
import { DURACIONES_DE_RATO } from './duracion';
import { TITULO_EVENTO_MAX } from './eventos';
import { buscarIdea, fechaSugerida, IDEAS, IDEAS_DE_PROPOSITO, IDEAS_EN_CARRUSEL, ideasDeProposito, ideasParaPersona, llenarDesdeIdea } from './ideas';

// Viernes 20 nov 2026, 9:00 p. m. en Guatemala (UTC-6).
const VIERNES_NOCHE = new Date('2026-11-21T03:00:00Z');

describe('Ideas para esta semana', () => {
  it('cada área tiene su idea, los ids no se repiten y todo cabe en el formulario', () => {
    for (const area of AREAS) expect(IDEAS.some((i) => i.area === area.id), area.id).toBe(true);
    expect(new Set(IDEAS.map((i) => i.id)).size).toBe(IDEAS.length);
    for (const i of IDEAS) {
      expect(i.titulo.length).toBeLessThanOrEqual(TITULO_EVENTO_MAX);
    }
  });

  it('toda idea se arma en persona, así que dura lo de un chip de "¿Cuánto rato?" (si no, Publicar falla)', () => {
    for (const i of [...IDEAS, ...IDEAS_DE_PROPOSITO]) {
      expect(DURACIONES_DE_RATO.some((d) => d.minutos === i.duracionMin), i.id).toBe(true);
    }
  });

  it('pone primero las de tus intereses, en tu orden, y siempre mezcla algo distinto', () => {
    const ideas = ideasParaPersona(['musica', 'deporte'], VIERNES_NOCHE);
    expect(ideas.slice(0, 2).map((i) => i.area)).toEqual(['musica', 'deporte']);
    const muchas = ideasParaPersona(['arte', 'lectura', 'baile', 'deporte', 'musica', 'tecnologia'], VIERNES_NOCHE);
    expect(muchas.filter((i) => i.area === null)).toHaveLength(1);
  });

  it('devuelve entre 4 y 6, sin repetir, aunque no haya intereses, sean desconocidos o vengan repetidos', () => {
    for (const intereses of [[], ['magia'], ['arte', 'arte', 'arte']]) {
      const ideas = ideasParaPersona(intereses, VIERNES_NOCHE);
      expect(ideas.length).toBeGreaterThanOrEqual(4);
      expect(ideas.length).toBeLessThanOrEqual(6);
      expect(ideas).toHaveLength(IDEAS_EN_CARRUSEL);
      expect(new Set(ideas.map((i) => i.id)).size).toBe(ideas.length);
    }
  });

  it('sugiere el próximo sábado o domingo en Guatemala con tiempo para decidir (24 h)', () => {
    // Viernes en la noche: el sábado a las 4 p. m. ya no da 24 h → el siguiente sábado; el domingo sí da.
    expect(fechaSugerida({ dia: 'sabado', hora: '16:00' }, VIERNES_NOCHE)).toBe('2026-11-28');
    expect(fechaSugerida({ dia: 'domingo', hora: '09:00' }, VIERNES_NOCHE)).toBe('2026-11-22');
    // Lunes en la mañana: el sábado de esa misma semana.
    expect(fechaSugerida({ dia: 'sabado', hora: '07:00' }, new Date('2026-11-23T15:00:00Z'))).toBe('2026-11-28');
    // A las 11 p. m. del miércoles en Guatemala ya es jueves en UTC: igual cuenta el día de Guatemala.
    expect(fechaSugerida({ dia: 'sabado', hora: '07:00' }, new Date('2026-11-26T05:00:00Z'))).toBe('2026-11-28');
    for (const i of ideasParaPersona([], VIERNES_NOCHE)) expect([0, 6]).toContain(new Date(`${i.fecha}T12:00:00Z`).getUTCDay());
  });

  it('llena el formulario con título, día y hora; sin lugar, comunidad ni personas', () => {
    const idea = buscarIdea('ajedrez')!;
    expect(llenarDesdeIdea(idea, VIERNES_NOCHE)).toEqual({
      titulo: 'Jugar ajedrez en un café', modalidad: 'presencial', fecha: '2026-11-28', hora: '16:00', duracionMin: '120',
    });
    expect(buscarIdea('no-existe')).toBeUndefined();
  });

  describe('ideas de propósito (26 dic al 20 ene, hora de Guatemala)', () => {
    const NAVIDAD_ULTIMO_MINUTO = new Date('2026-12-26T05:59:00Z');  // 25 dic 23:59 en Guatemala
    const ARRANCA = new Date('2026-12-26T06:00:00Z');                // 26 dic 00:00 en Guatemala
    const ULTIMO_MINUTO = new Date('2027-01-21T05:59:00Z');          // 20 ene 23:59 en Guatemala
    const TERMINO = new Date('2027-01-21T06:00:00Z');                // 21 ene 00:00 en Guatemala

    it('salen de 6 a 8 solo dentro de las fechas, con el año nuevo al que apuntan', () => {
      expect(IDEAS_DE_PROPOSITO.length).toBeGreaterThanOrEqual(6);
      expect(IDEAS_DE_PROPOSITO.length).toBeLessThanOrEqual(8);
      expect(ideasDeProposito(NAVIDAD_ULTIMO_MINUTO)).toEqual([]);
      expect(ideasDeProposito(TERMINO)).toEqual([]);
      expect(ideasDeProposito(new Date('2027-02-15T15:00:00Z'))).toEqual([]);
      for (const ahora of [ARRANCA, ULTIMO_MINUTO]) {
        const ideas = ideasDeProposito(ahora);
        expect(ideas).toHaveLength(IDEAS_DE_PROPOSITO.length);
        expect(new Set(ideas.map((i) => i.proposito))).toEqual(new Set([2027]));
      }
    });

    it('van primero en el carrusel sin quitar tus intereses ni la mezcla, y no repiten ids con las de siempre', () => {
      const ideas = ideasParaPersona(['musica'], new Date('2026-12-28T15:00:00Z'));
      expect(ideas).toHaveLength(IDEAS_EN_CARRUSEL);
      expect(ideas.slice(0, 3).every((i) => i.proposito === 2027)).toBe(true);
      expect(ideas[3].area).toBe('musica');
      expect(ideas.slice(3).every((i) => i.proposito === undefined)).toBe(true);
      expect(ideasParaPersona(['musica'], VIERNES_NOCHE).some((i) => i.proposito)).toBe(false);
      const ids = [...IDEAS, ...IDEAS_DE_PROPOSITO].map((i) => i.id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it('nada de peso, cuerpo, salud ni rachas; "Armarlas" llena el formulario con el próximo fin de semana', () => {
      for (const i of IDEAS_DE_PROPOSITO) {
        expect(i.titulo).not.toMatch(/peso|kilo|adelgaz|dieta|cuerpo|salud|racha|bajar/i);
      }
      const correr = buscarIdea('proposito-correr')!;
      expect(llenarDesdeIdea(correr, new Date('2026-12-28T15:00:00Z'))).toEqual({
        titulo: 'Correr 5 km los sábados', modalidad: 'presencial', fecha: '2027-01-02', hora: '07:00', duracionMin: '60',
      });
    });
  });
});

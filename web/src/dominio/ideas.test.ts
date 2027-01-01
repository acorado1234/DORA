import { describe, expect, it } from 'vitest';
import { AREAS } from './catalogos';
import { DURACIONES_DE_RATO } from './duracion';
import { TITULO_EVENTO_MAX } from './eventos';
import { buscarIdea, fechaSugerida, ordenarPorIntereses, type Idea, IDEAS, IDEAS_EN_CARRUSEL, ideasDelMomento, ideasParaPersona, llenarDesdeIdea } from './ideas';
import { IDEAS_DE_MOMENTOS } from './momentos';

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
    for (const i of [...IDEAS, ...IDEAS_DE_MOMENTOS]) {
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

  describe('ideas de propósito: un momento más (26 dic al 20 ene, hora de Guatemala)', () => {
    const NAVIDAD_ULTIMO_MINUTO = new Date('2026-12-26T05:59:00Z');  // 25 dic 23:59 en Guatemala
    const ARRANCA = new Date('2026-12-26T06:00:00Z');                // 26 dic 00:00 en Guatemala
    const ULTIMO_MINUTO = new Date('2027-01-21T05:59:00Z');          // 20 ene 23:59 en Guatemala
    const TERMINO = new Date('2027-01-21T06:00:00Z');                // 21 ene 00:00 en Guatemala
    const deProposito = (ahora: Date) => ideasDelMomento(ahora, true).filter((i) => i.id.startsWith('proposito-'));

    it('salen solo dentro de las fechas, con el año nuevo al que apuntan', () => {
      expect(deProposito(NAVIDAD_ULTIMO_MINUTO)).toEqual([]);
      expect(deProposito(TERMINO)).toEqual([]);
      expect(deProposito(new Date('2027-02-15T15:00:00Z'))).toEqual([]);
      for (const ahora of [ARRANCA, ULTIMO_MINUTO]) {
        expect(deProposito(ahora).length).toBeGreaterThan(0);
        expect(new Set(deProposito(ahora).map((i) => i.momento))).toEqual(new Set(['Tu propósito 2027, con 4 más']));
      }
    });

    it('el 28 dic da lo mismo que antes: tres de propósito primero, después tus intereses, y no repiten ids', () => {
      const ideas = ideasParaPersona(['musica'], new Date('2026-12-28T15:00:00Z'));
      expect(ideas).toHaveLength(IDEAS_EN_CARRUSEL);
      expect(ideas.slice(0, 3).map((i) => i.id)).toEqual(['proposito-correr', 'proposito-ingles', 'proposito-caminar']);
      expect(ideas[3].area).toBe('musica');
      expect(ideas.slice(3).every((i) => i.momento === undefined)).toBe(true);
      expect(ideasParaPersona(['musica'], VIERNES_NOCHE).some((i) => i.momento)).toBe(false);
      const ids = [...IDEAS, ...IDEAS_DE_MOMENTOS].map((i) => i.id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it('"Armarlas" llena el formulario con el próximo fin de semana', () => {
      const correr = buscarIdea('proposito-correr')!;
      expect(llenarDesdeIdea(correr, new Date('2026-12-28T15:00:00Z'))).toEqual({
        titulo: 'Correr 5 km los sábados', modalidad: 'presencial', fecha: '2027-01-02', hora: '07:00', duracionMin: '60',
      });
    });
  });
});

describe('ordenarPorIntereses', () => {
  const idea = (id: string, area: string | null): Idea => ({ id, area, titulo: id, dia: 'sabado', hora: '10:00', duracionMin: 60 });
  const lista = [idea('cafe', 'cafe'), idea('siempre', null), idea('futbol', 'deporte'), idea('ajedrez', 'juegos')];
  const ids = (ideas: Idea[]) => ideas.map((i) => i.id);

  it('primero las tuyas en tu orden, después las de cualquiera y luego las demás', () => {
    expect(ids(ordenarPorIntereses(lista, ['juegos', 'cafe'], 3))).toEqual(['ajedrez', 'cafe', 'siempre', 'futbol']);
  });

  it('respeta el máximo de tuyas y no repite intereses ni ideas', () => {
    expect(ids(ordenarPorIntereses(lista, ['juegos', 'juegos', 'cafe'], 1))).toEqual(['ajedrez', 'siempre', 'cafe', 'futbol']);
  });

  it('sin intereses: las de cualquiera primero y no se pierde ninguna', () => {
    expect(ids(ordenarPorIntereses(lista, [], 3))).toEqual(['siempre', 'cafe', 'futbol', 'ajedrez']);
  });
});

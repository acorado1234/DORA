import { describe, expect, it } from 'vitest';
import { AREAS } from './catalogos';
import { DURACIONES, TITULO_EVENTO_MAX } from './eventos';
import { buscarIdea, fechaSugerida, IDEAS, IDEAS_EN_CARRUSEL, ideasParaPersona, llenarDesdeIdea } from './ideas';

// Viernes 20 nov 2026, 9:00 p. m. en Guatemala (UTC-6).
const VIERNES_NOCHE = new Date('2026-11-21T03:00:00Z');

describe('Ideas para esta semana', () => {
  it('cada área tiene su idea, los ids no se repiten y todo cabe en el formulario', () => {
    for (const area of AREAS) expect(IDEAS.some((i) => i.area === area.id), area.id).toBe(true);
    expect(new Set(IDEAS.map((i) => i.id)).size).toBe(IDEAS.length);
    for (const i of IDEAS) {
      expect(i.titulo.length).toBeLessThanOrEqual(TITULO_EVENTO_MAX);
      expect(DURACIONES.some((d) => d.minutos === i.duracionMin), i.id).toBe(true);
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
});

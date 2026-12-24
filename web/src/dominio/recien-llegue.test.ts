/** PRUEBA · RECIÉN LLEGUÉ: pocas ganas, solo presenciales, las de tu zona primero y las más próximas. */
import { describe, expect, it } from 'vitest';
import { ganasParaRecienLlegado, GANAS_PARA_RECIEN_LLEGADOS } from './recien-llegue';

const g = (id: string, dia: string, zona: string | null, modalidad: 'presencial' | 'virtual' = 'presencial') => ({ id, dia, zona, modalidad });

describe('ganas para quien recién llegó', () => {
  it('deja fuera las virtuales: es para conocer gente en persona', () => {
    expect(ganasParaRecienLlegado([g('v', '2027-01-10', null, 'virtual'), g('p', '2027-01-12', 'Zona 1')], null).map((x) => x.id)).toEqual(['p']);
  });

  it('muestra como mucho 3, las más próximas', () => {
    const ganas = [g('d', '2027-01-14', 'Zona 4'), g('a', '2027-01-10', 'Zona 1'), g('c', '2027-01-13', 'Zona 9'), g('b', '2027-01-11', 'Zona 10')];
    expect(ganasParaRecienLlegado(ganas, null).map((x) => x.id)).toEqual(['a', 'b', 'c']);
    expect(GANAS_PARA_RECIEN_LLEGADOS).toBe(3);
  });

  it('con ?zona=, las de esa zona van primero aunque sean más tarde', () => {
    const ganas = [g('a', '2027-01-10', 'Zona 1'), g('b', '2027-01-11', 'Zona 10'), g('c', '2027-01-15', 'zona 10')];
    expect(ganasParaRecienLlegado(ganas, 'Zona 10').map((x) => x.id)).toEqual(['b', 'c', 'a']);
  });

  it('sin ganas presenciales, no inventa ninguna', () => {
    expect(ganasParaRecienLlegado([g('v', '2027-01-10', null, 'virtual')], 'Zona 10')).toEqual([]);
  });
});

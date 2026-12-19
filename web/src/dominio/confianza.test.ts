import { describe, expect, it } from 'vitest';
import { lineasDeConfianza } from './confianza';

const LUGAR = 'Es en un lugar público del catálogo de DORA.';
const REVISADO = 'Una persona de DORA revisó este encuentro antes de abrirlo.';
const sinHistoria = { encuentros: null, llegaron: null };

describe('Quién arma esto', () => {
  it('el primer presencial, revisado, dice el lugar público y la revisión, sin números', () => {
    expect(lineasDeConfianza({ modalidad: 'presencial', revisadoEste: true, ...sinHistoria })).toEqual([LUGAR, REVISADO]);
  });

  it('un presencial con historia suma cuánta gente llegó', () => {
    expect(lineasDeConfianza({ modalidad: 'presencial', revisadoEste: false, encuentros: 4, llegaron: 21 }))
      .toEqual([LUGAR, 'Quien lo arma ya juntó gente 4 veces: llegaron 21 personas.']);
  });

  it('una sola vez se dice en singular', () => {
    expect(lineasDeConfianza({ modalidad: 'virtual', revisadoEste: false, encuentros: 1, llegaron: 3 }))
      .toEqual(['Quien lo arma ya juntó gente 1 vez: llegaron 3 personas.']);
  });

  it('un virtual sin historia no dice nada', () => {
    expect(lineasDeConfianza({ modalidad: 'virtual', revisadoEste: false, ...sinHistoria })).toEqual([]);
  });

  it('nunca promete que es seguro', () => {
    const todas = lineasDeConfianza({ modalidad: 'presencial', revisadoEste: true, encuentros: 2, llegaron: 8 });
    expect(todas).toHaveLength(3);
    expect(todas.join(' ')).not.toMatch(/segur|garanti/i);
  });
});

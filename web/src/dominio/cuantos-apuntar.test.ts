import { describe, expect, it } from 'vitest';
import {
  ENCUENTROS_PARA_MEDIR,
  TASA_MAXIMA,
  TASA_MINIMA,
  TASA_PRUDENTE,
  NOTA_TASA_PRUDENTE,
  cuantosApuntar,
  faltanParaLaCuenta,
  lineaCuantosApuntar,
  puedeVerCuantosApuntar,
  tasaDeLlegada,
  textoCuantosApuntar,
} from './cuantos-apuntar';
import { MINIMO_DESCONOCIDOS, MINIMO_VIRTUAL_ADULTOS, MINIMO_YA_COINCIDIERON } from './minimos';

describe('Con 8 llegan 5: a cuántas apuntar', () => {
  it('con la tasa prudente (6 de cada 10): 5 → 9, 3 → 5, 2 → 4', () => {
    expect(cuantosApuntar(MINIMO_DESCONOCIDOS)).toBe(9);
    expect(cuantosApuntar(MINIMO_YA_COINCIDIERON)).toBe(5);
    expect(cuantosApuntar(MINIMO_VIRTUAL_ADULTOS)).toBe(4);
  });

  it('redondea hacia arriba y nunca da menos que el mínimo', () => {
    expect(cuantosApuntar(6, 0.6)).toBe(10);
    expect(cuantosApuntar(5, 1)).toBe(5);
    expect(cuantosApuntar(5, 2)).toBe(5);
  });

  it('cuenta lo que falta y no baja de 0', () => {
    expect(faltanParaLaCuenta(5, 2)).toBe(7);
    expect(faltanParaLaCuenta(5, 9)).toBe(0);
    expect(faltanParaLaCuenta(5, 12)).toBe(0);
  });
});

describe('Con 8 llegan 5: qué tasa se usa', () => {
  it('sin historia o con menos de 10 encuentros del tipo: la prudente, y lo dice', () => {
    expect(tasaDeLlegada()).toEqual({ tasa: TASA_PRUDENTE, esPrudente: true });
    expect(tasaDeLlegada(null)).toEqual({ tasa: TASA_PRUDENTE, esPrudente: true });
    expect(tasaDeLlegada({ encuentros: ENCUENTROS_PARA_MEDIR - 1, apuntados: 90, llegadasVerificadas: 90 }))
      .toEqual({ tasa: TASA_PRUDENTE, esPrudente: true });
  });

  it('con historia suficiente: la medida (llegadas verificadas entre apuntados)', () => {
    expect(tasaDeLlegada({ encuentros: 10, apuntados: 80, llegadasVerificadas: 56 })).toEqual({ tasa: 0.7, esPrudente: false });
  });

  it('siempre deja margen y nunca pide más del triple', () => {
    expect(tasaDeLlegada({ encuentros: 12, apuntados: 60, llegadasVerificadas: 60 }).tasa).toBe(TASA_MAXIMA);
    expect(tasaDeLlegada({ encuentros: 12, apuntados: 60, llegadasVerificadas: 0 }).tasa).toBe(TASA_MINIMA);
    expect(cuantosApuntar(5, TASA_MINIMA)).toBe(15);
  });

  it('historia sin apuntados no divide entre cero: usa la prudente', () => {
    expect(tasaDeLlegada({ encuentros: 20, apuntados: 0, llegadasVerificadas: 0 })).toEqual({ tasa: TASA_PRUDENTE, esPrudente: true });
  });
});

describe('Con 8 llegan 5: la frase para quien organiza', () => {
  it('con 2 apuntados entre desconocidos', () => {
    expect(textoCuantosApuntar(5, 2)).toBe('Con 9 apuntados es muy probable que lleguen 5. Faltan 7.');
  });

  it('singular cuando falta 1 y sin exigir cuando ya están', () => {
    expect(textoCuantosApuntar(5, 8)).toBe('Con 9 apuntados es muy probable que lleguen 5. Falta 1.');
    expect(textoCuantosApuntar(5, 10)).toBe('Con 9 apuntados es muy probable que lleguen 5. Ya los tenés.');
  });
});

describe('Con 8 llegan 5: quién lo ve', () => {
  const ahora = new Date('2026-11-26T12:00:00Z');
  const ganas = { iniciaEn: new Date('2026-11-28T16:00:00Z'), cancelado: false };

  it('solo quien organiza, antes de que empiece', () => {
    expect(puedeVerCuantosApuntar(ganas, true, ahora)).toBe(true);
    expect(puedeVerCuantosApuntar(ganas, false, ahora)).toBe(false);
  });

  it('canceladas o ya empezadas: no', () => {
    expect(puedeVerCuantosApuntar({ ...ganas, cancelado: true }, true, ahora)).toBe(false);
    expect(puedeVerCuantosApuntar(ganas, true, new Date('2026-11-28T16:00:00Z'))).toBe(false);
  });
});

describe('Con 8 llegan 5: la línea en las ganas de quien organiza', () => {
  const ahora = new Date('2026-11-26T12:00:00Z');
  const ganas = { iniciaEn: new Date('2026-11-28T16:00:00Z'), cancelado: false, minimo: 5, inscritos: 1 };

  it('sin historia: la frase con la tasa prudente y la nota que lo dice', () => {
    expect(lineaCuantosApuntar(ganas, true, null, ahora)).toEqual({
      texto: 'Con 9 apuntados es muy probable que lleguen 5. Faltan 8.',
      nota: NOTA_TASA_PRUDENTE,
    });
  });

  it('con historia suficiente: la tasa medida y sin nota', () => {
    const historia = { encuentros: ENCUENTROS_PARA_MEDIR, apuntados: 100, llegadasVerificadas: 80 };
    expect(lineaCuantosApuntar({ ...ganas, inscritos: 7 }, true, historia, ahora)).toEqual({
      texto: 'Con 7 apuntados es muy probable que lleguen 5. Ya los tenés.',
      nota: null,
    });
  });

  it('nunca pide menos que el mínimo (virtual con 2)', () => {
    expect(lineaCuantosApuntar({ ...ganas, minimo: 2, inscritos: 2 }, true, null, ahora)?.texto)
      .toBe('Con 4 apuntados es muy probable que lleguen 2. Faltan 2.');
  });

  it('quien no organiza, canceladas o ya empezadas: nada', () => {
    expect(lineaCuantosApuntar(ganas, false, null, ahora)).toBeNull();
    expect(lineaCuantosApuntar({ ...ganas, cancelado: true }, true, null, ahora)).toBeNull();
    expect(lineaCuantosApuntar(ganas, true, null, new Date('2026-11-28T17:00:00Z'))).toBeNull();
  });
});

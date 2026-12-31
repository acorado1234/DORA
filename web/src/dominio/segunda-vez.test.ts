import { describe, expect, it } from 'vitest';
import { CONOCIDOS_MINIMOS, debeMostrarSegundaVez, textoDeSegundaVez, type GanaParaSegundaVez } from './segunda-vez';

const gana = (conocidos: number | null, apuntados = 4): GanaParaSegundaVez => ({
  eventoId: 'e1', titulo: 'Ajedrez', iniciaEn: new Date('2027-01-05T22:00:00Z'), lugar: 'Café Luna', apuntados, conocidos,
});

describe('tu segunda vez · texto', () => {
  it('con 2 conocidos o más los menciona, en voseo cercano y sin lema', () => {
    const texto = textoDeSegundaVez(gana(2));
    expect(texto).toBe('Van 4 · 2 ya estuvieron contigo');
    expect(texto).not.toMatch(/Libera tu potencial/i);
  });

  it(`bajo ${CONOCIDOS_MINIMOS} (o null) solo dice cuántos van`, () => {
    expect(textoDeSegundaVez(gana(null))).toBe('Van 4');
    expect(textoDeSegundaVez(gana(1))).toBe('Van 4');
  });
});

describe('tu segunda vez · cuándo hay tarjeta', () => {
  it('con 0 ganas no hay tarjeta', () => {
    expect(debeMostrarSegundaVez([])).toBe(false);
  });

  it('con 1 sola ganas sí, aunque nadie conocido vaya', () => {
    expect(debeMostrarSegundaVez([gana(null, 1)])).toBe(true);
  });
});

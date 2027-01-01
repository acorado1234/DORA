import { describe, expect, it } from 'vitest';
import { cifraDelSegundo, claveDeSegundaVez, CONOCIDOS_MINIMOS, debeMostrarSegundaVez, GANAS_MAXIMAS, ganasDeLaTarjeta, porcentajeDelSegundo, PRIMERAS_PARA_PORCENTAJE, textoDelPorcentajeDelSegundo, textoDeSegundaVez, type GanaParaSegundaVez } from './segunda-vez';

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

const NADA = new Set<string>();

describe('tu segunda vez · cuándo hay tarjeta', () => {
  it('con 0 ganas no hay tarjeta', () => {
    expect(debeMostrarSegundaVez([], 'l1', NADA)).toBe(false);
  });

  it('con 1 sola ganas sí, aunque nadie conocido vaya', () => {
    expect(debeMostrarSegundaVez([gana(null, 1)], 'l1', NADA)).toBe(true);
  });

  it('si la cerró con la X para esa llegada, no vuelve', () => {
    expect(debeMostrarSegundaVez([gana(2)], 'l1', new Set(['l1']))).toBe(false);
    expect(debeMostrarSegundaVez([gana(2)], 'l1', new Set(['otra']))).toBe(true);
  });

  it('sin clave (no es su primera llegada) no hay tarjeta', () => {
    expect(debeMostrarSegundaVez([gana(2)], null, NADA)).toBe(false);
  });
});

describe('tu segunda vez · clave y tope', () => {
  it('la clave es el encuentro de la única llegada verificada; con 0 o 2, null', () => {
    expect(claveDeSegundaVez(['l1'])).toBe('l1');
    expect(claveDeSegundaVez([])).toBeNull();
    expect(claveDeSegundaVez(['l1', 'l2'])).toBeNull();
  });

  it(`nunca entran más de ${GANAS_MAXIMAS} ganas y se respeta el orden de la base`, () => {
    const lista = [1, 2, 3, 4].map((n) => ({ ...gana(null), eventoId: `e${n}` }));
    expect(ganasDeLaTarjeta(lista).map((g) => g.eventoId)).toEqual(['e1', 'e2', 'e3']);
  });
});

describe('del 1.º al 2.º · porcentaje del Cuaderno', () => {
  it('sin cifra o con menos de 20 primeras llegadas no hay porcentaje', () => {
    expect(porcentajeDelSegundo(null, 5)).toBeNull();
    expect(porcentajeDelSegundo(PRIMERAS_PARA_PORCENTAJE - 1, 10)).toBeNull();
    expect(porcentajeDelSegundo(25, null)).toBeNull();
  });

  it('desde 20 es un entero de 0 a 100', () => {
    expect(porcentajeDelSegundo(PRIMERAS_PARA_PORCENTAJE, 0)).toBe(0);
    expect(porcentajeDelSegundo(20, 7)).toBe(35);
    expect(porcentajeDelSegundo(30, 10)).toBe(33);
    expect(porcentajeDelSegundo(20, 20)).toBe(100);
  });
});

describe('del 1.º al 2.º · cómo se ve en el Cuaderno', () => {
  it('una cifra escondida dice "Pocos todavía", nunca 0 ni vacío', () => {
    expect(cifraDelSegundo(null)).toBe('Pocos todavía');
    expect(cifraDelSegundo(12)).toBe('12');
  });

  it('el porcentaje solo se dice cuando existe', () => {
    expect(textoDelPorcentajeDelSegundo(null)).toBe('Todavía pocos para sacar un porcentaje');
    expect(textoDelPorcentajeDelSegundo(35)).toBe('35% volvió');
    expect(textoDelPorcentajeDelSegundo(porcentajeDelSegundo(20, 7))).toBe('35% volvió');
  });
});

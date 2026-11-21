import { describe, expect, it } from 'vitest';
import { armarSellos, detalleDeSello, numeroDeSello, textoLlegaste, type LlegadaParaSello } from './sellos';

function llegada(eventoId: string, fecha: string, verificada = true): LlegadaParaSello {
  return { eventoId, titulo: `Ganas ${eventoId}`, lugar: 'Biblioteca', iniciaEn: new Date(fecha), verificada };
}

describe('Tu sello', () => {
  it('numera por fecha del encuentro y muestra el más nuevo primero', () => {
    const sellos = armarSellos([llegada('b', '2026-11-20T18:00:00Z'), llegada('a', '2026-11-01T18:00:00Z'), llegada('c', '2026-11-21T18:00:00Z')]);
    expect(sellos.map((s) => [s.eventoId, s.numero])).toEqual([['c', 3], ['b', 2], ['a', 1]]);
    expect(numeroDeSello(sellos, 'b')).toBe(2);
    expect(textoLlegaste(1)).toBe('Llegaste. Sello n.º 1');
  });

  it('sin llegadas no hay sellos', () => {
    expect(armarSellos([])).toEqual([]);
    expect(numeroDeSello([], 'a')).toBeNull();
    expect(textoLlegaste(null)).toBe('Ya llegaste');
  });

  it('"sin verificar" solo cuando la llegada no fue verificada', () => {
    const [verificado] = armarSellos([llegada('a', '2026-11-21T18:00:00Z', true)]);
    const [sinVerificar] = armarSellos([llegada('a', '2026-11-21T18:00:00Z', false)]);
    expect(detalleDeSello(verificado)).not.toContain('sin verificar');
    expect(detalleDeSello(sinVerificar)).toMatch(/^Biblioteca · .* · sin verificar$/);
  });
});

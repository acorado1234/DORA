import { describe, expect, it } from 'vitest';
import { codigoDeTallerValido, textoTeInvito } from './talleres';

describe('codigoDeTallerValido', () => {
  it('acepta de 6 a 8 letras o números, en mayúsculas o minúsculas', () => {
    for (const codigo of ['ABC123', 'abc123', 'TALLER01', ' IA2027 ']) expect(codigoDeTallerValido(codigo)).toBe(true);
  });

  it('rechaza lo corto, lo largo, los signos y lo que no es texto', () => {
    for (const codigo of ['ABC12', 'ABCDE1234', 'ABC-123', 'ÁRBOL1', 'AB C123', '', null, 123456]) expect(codigoDeTallerValido(codigo)).toBe(false);
  });
});

describe('textoTeInvito', () => {
  it('dice el taller de… con el nombre', () => {
    expect(textoTeInvito('IA · Colegio Los Pinos')).toBe('Te invitó el taller de IA · Colegio Los Pinos');
  });

  it('no repite "taller" si el nombre ya lo trae', () => {
    expect(textoTeInvito(' Taller de IA · Colegio X ')).toBe('Te invitó el taller de IA · Colegio X');
    expect(textoTeInvito('taller de robótica')).toBe('Te invitó el taller de robótica');
  });

  it('una palabra que solo empieza igual no cuenta como "taller"', () => {
    expect(textoTeInvito('Talleres del Sur')).toBe('Te invitó el taller de Talleres del Sur');
  });
});

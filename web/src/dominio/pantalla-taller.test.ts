import { describe, expect, it } from 'vitest';
import { leerPantallaDelTaller, textoDeLoQueFalta, textoDelContador } from './pantalla-taller';

describe('textoDelContador', () => {
  it('sin número (menos de 5, la base lo esconde) invita a escanear', () => {
    expect(textoDelContador(null)).toBe('Escaneá el QR');
  });

  it('con 5 o más dice cuántos entraron', () => {
    expect(textoDelContador(5)).toBe('Ya entraron 5');
    expect(textoDelContador(32)).toBe('Ya entraron 32');
  });

  it('un valor raro nunca muestra un número roto', () => {
    expect(textoDelContador(0)).toBe('Escaneá el QR');
    expect(textoDelContador(-2)).toBe('Escaneá el QR');
    expect(textoDelContador(2.5)).toBe('Escaneá el QR');
  });

  it('con 1, en singular', () => {
    expect(textoDelContador(1)).toBe('Ya entró 1');
  });
});

describe('textoDeLoQueFalta', () => {
  it('mientras se arma dice cuántas faltan', () => {
    expect(textoDeLoQueFalta({ faltan: 3, seArmo: false })).toBe('Faltan 3');
    expect(textoDeLoQueFalta({ faltan: 1, seArmo: false })).toBe('Falta 1');
  });

  it('armada, o sin número que tenga sentido, dice "Se armó"', () => {
    expect(textoDeLoQueFalta({ faltan: null, seArmo: true })).toBe('Se armó');
    expect(textoDeLoQueFalta({ faltan: 2, seArmo: true })).toBe('Se armó');
    expect(textoDeLoQueFalta({ faltan: 0, seArmo: false })).toBe('Se armó');
  });
});

describe('leerPantallaDelTaller', () => {
  const buena = { nombre: 'IA · Colegio', entrados: null, titulo: 'Café', iniciaEn: '2027-01-08T00:00:00Z', faltan: 3, seArmo: false };

  it('lee una pantalla con la forma esperada', () => {
    expect(leerPantallaDelTaller({ pantalla: buena })).toEqual(buena);
    expect(leerPantallaDelTaller({ pantalla: { ...buena, entrados: 7, faltan: null, seArmo: true } })).toMatchObject({ entrados: 7, seArmo: true });
  });

  it('sin pantalla, el taller ya no está activo', () => {
    expect(leerPantallaDelTaller({ pantalla: null })).toBe('apagado');
  });

  it('una respuesta rara no se confunde con un taller apagado', () => {
    expect(leerPantallaDelTaller(null)).toBeNull();
    expect(leerPantallaDelTaller({})).toBeNull();
    expect(leerPantallaDelTaller({ pantalla: { ...buena, entrados: '5' } })).toBeNull();
    expect(leerPantallaDelTaller({ pantalla: { ...buena, seArmo: 'no' } })).toBeNull();
    expect(leerPantallaDelTaller({ pantalla: { nombre: 'x' } })).toBeNull();
  });

  it('nunca deja pasar datos de más (como una persona)', () => {
    const conDeMas = leerPantallaDelTaller({ pantalla: { ...buena, persona: 'Prueba Uno' } });
    expect(conDeMas).not.toHaveProperty('persona');
  });
});

import { describe, expect, it } from 'vitest';
import { debeInvitarASubirSalidas, destinoAlTerminarPerfil, lunesEnGuatemala, RUTA_PASO_SALIDAS, TEXTOS_INVITAR_SALIDAS } from './invitar-salidas';

const martes = new Date('2026-11-24T18:00:00Z'); // martes 24, 12:00 en Guatemala

describe('Invitar a subir salidas (s26-3)', () => {
  it('la semana empieza el lunes a medianoche de Guatemala, no de UTC', () => {
    expect(lunesEnGuatemala(martes)).toBe('2026-11-23');
    expect(lunesEnGuatemala(new Date('2026-11-23T05:59:00Z'))).toBe('2026-11-16'); // domingo 22, 23:59 en Guatemala
    expect(lunesEnGuatemala(new Date('2026-11-23T06:00:00Z'))).toBe('2026-11-23'); // lunes 23, 00:00 en Guatemala
  });

  it('con 0 salidas y sin cerrarla, sale la tarjeta', () => {
    expect(debeInvitarASubirSalidas({ salidas: 0, cerradaEn: null }, martes)).toBe(true);
  });

  it('con 1 salida ya no sale', () => {
    expect(debeInvitarASubirSalidas({ salidas: 1, cerradaEn: null }, martes)).toBe(false);
  });

  it('si la cerró esta semana no vuelve; la semana siguiente sí', () => {
    const cerradaLunes = new Date('2026-11-23T15:00:00Z');
    expect(debeInvitarASubirSalidas({ salidas: 0, cerradaEn: cerradaLunes }, martes)).toBe(false);
    expect(debeInvitarASubirSalidas({ salidas: 0, cerradaEn: cerradaLunes }, new Date('2026-11-29T23:00:00Z'))).toBe(false); // domingo 29, 17:00
    expect(debeInvitarASubirSalidas({ salidas: 0, cerradaEn: cerradaLunes }, new Date('2026-11-30T07:00:00Z'))).toBe(true); // lunes 30, 01:00
  });

  it('el paso del perfil siempre deja seguir con "Después"', () => {
    expect(TEXTOS_INVITAR_SALIDAS.pasoDespues).toBe('Después');
    expect(TEXTOS_INVITAR_SALIDAS.tarjetaTitulo).toBe('Tu perfil se ve mejor con lo que ya hiciste');
  });
});

describe('el paso opcional al terminar el perfil', () => {
  it('sin enlace pendiente, va al paso de Mis salidas', () => {
    expect(destinoAlTerminarPerfil(null)).toBe(RUTA_PASO_SALIDAS);
  });
  it('quien llegó por unas ganas vuelve a esas ganas, sin paso de por medio', () => {
    expect(destinoAlTerminarPerfil('/eventos/abc')).toBe('/eventos/abc');
  });
  it('el paso siempre ofrece "Después"', () => {
    expect(TEXTOS_INVITAR_SALIDAS.pasoDespues).toBe('Después');
  });
});

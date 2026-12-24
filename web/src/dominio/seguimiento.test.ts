/** PRUEBAS DE "SEGUÍ MI ENCUENTRO": cuándo vence el enlace, qué código sirve y los textos de los tres estados. */
import { describe, expect, it } from 'vitest';
import {
  esCodigoDeSeguimiento, leerEstadoDeSeguimiento, lineaDeSeguimiento, rutaDeSeguimiento, seguimientoVigente,
  textoDelSeguimiento, venceSeguimientoEn, whatsAppConSeguimiento,
} from './seguimiento';

const ENCUENTRO = { iniciaEn: new Date('2027-01-09T10:00:00-06:00'), duracionMin: 120 };
const a = (hora: string) => new Date(`2027-01-09T${hora}:00-06:00`);

describe('seguí mi encuentro', () => {
  it('vence 3 h después del fin', () => {
    expect(venceSeguimientoEn(ENCUENTRO)).toEqual(a('15:00'));
  });

  it('sirve hasta un momento antes de vencer, y revocado nunca', () => {
    expect(seguimientoVigente(ENCUENTRO, a('09:00'))).toBe(true);
    expect(seguimientoVigente(ENCUENTRO, a('14:59'))).toBe(true);
    expect(seguimientoVigente(ENCUENTRO, a('15:00'))).toBe(false);
    expect(seguimientoVigente(ENCUENTRO, a('11:00'), true)).toBe(false);
  });

  it('el código son 64 letras de 0-9 y a-f; nada más', () => {
    expect(esCodigoDeSeguimiento('a1'.repeat(32))).toBe(true);
    expect(esCodigoDeSeguimiento('a1'.repeat(31))).toBe(false);
    expect(esCodigoDeSeguimiento('A1'.repeat(32))).toBe(false);
    expect(esCodigoDeSeguimiento(`${'a1'.repeat(31)}zz`)).toBe(false);
  });

  it('solo se leen los tres estados de la base', () => {
    expect(leerEstadoDeSeguimiento('no_llego')).toBe('no_llego');
    expect(leerEstadoDeSeguimiento('llego')).toBe('llego');
    expect(leerEstadoDeSeguimiento('en_casa')).toBe('en_casa');
    expect(leerEstadoDeSeguimiento('salio_temprano')).toBeNull();
    expect(leerEstadoDeSeguimiento(null)).toBeNull();
  });

  it('los textos de cada estado, con la hora de Guatemala', () => {
    expect(textoDelSeguimiento('no_llego', null)).toBe('Todavía no llegó');
    expect(textoDelSeguimiento('llego', a('10:05'))).toBe('Llegó a las 10:05');
    expect(textoDelSeguimiento('en_casa', a('13:20'))).toBe('Dijo que ya está en casa a las 13:20');
    expect(textoDelSeguimiento('llego', null)).toBe('Llegó');
  });
});

describe('el enlace en el WhatsApp de confianza', () => {
  const WA = `https://wa.me/?text=${encodeURIComponent('Voy a Caminata (DORA).')}`;
  const SIGO = `https://dora.gt${rutaDeSeguimiento('a'.repeat(64))}`;

  it('arma la ruta y la línea', () => {
    expect(rutaDeSeguimiento('abc')).toBe('/sigo/abc');
    expect(lineaDeSeguimiento(SIGO)).toBe(`Seguí cómo voy acá: ${SIGO}`);
  });

  it('suma la línea al final del mismo mensaje', () => {
    const url = new URL(whatsAppConSeguimiento(WA, SIGO)!);
    expect(url.origin).toBe('https://wa.me');
    expect(url.searchParams.get('text')).toBe(`Voy a Caminata (DORA). Seguí cómo voy acá: ${SIGO}`);
  });

  it('sin enlace, deja el mensaje como estaba', () => {
    expect(new URL(whatsAppConSeguimiento(WA, null)!).searchParams.get('text')).toBe('Voy a Caminata (DORA).');
  });

  it('solo acepta un WhatsApp con texto: nada de mandar a otra página', () => {
    expect(whatsAppConSeguimiento('https://otro.com/?text=hola', SIGO)).toBeNull();
    expect(whatsAppConSeguimiento('https://wa.me/50255555555?text=hola', SIGO)).toBeNull();
    expect(whatsAppConSeguimiento('https://wa.me/', SIGO)).toBeNull();
    expect(whatsAppConSeguimiento('javascript:alert(1)', SIGO)).toBeNull();
    expect(whatsAppConSeguimiento('no es url', SIGO)).toBeNull();
  });
});

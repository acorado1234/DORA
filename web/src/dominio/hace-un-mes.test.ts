import { describe, expect, it } from 'vitest';
import { diasDesde, recuerdoDeHaceUnMes, rutaParaRepetirlo, textoDeHaceUnMes, type LlegadaParaRecuerdo } from './hace-un-mes';

// 30 dic 2026, 10:00 hora de Guatemala.
const AHORA = new Date('2026-12-30T16:00:00Z');
const haceDias = (dias: number, id = `e${dias}`): LlegadaParaRecuerdo => ({
  eventoId: id,
  titulo: 'Ajedrez',
  lugar: 'Café Luna',
  comunidadSlug: 'ajedrez-z10',
  // A las 4 p. m. de Guatemala de ese día.
  iniciaEn: new Date(Date.parse('2026-12-30T22:00:00Z') - dias * 86_400_000),
  verificada: true,
  cancelado: false,
  deColegio: false,
  fotosVisibles: 2,
  llegaron: 6,
});
const nada = new Set<string>();

describe('recuerdoDeHaceUnMes', () => {
  it('vale de 25 a 35 días, ni uno menos ni uno más', () => {
    expect(recuerdoDeHaceUnMes([haceDias(24)], nada, AHORA)).toBeNull();
    expect(recuerdoDeHaceUnMes([haceDias(25)], nada, AHORA)?.eventoId).toBe('e25');
    expect(recuerdoDeHaceUnMes([haceDias(35)], nada, AHORA)?.eventoId).toBe('e35');
    expect(recuerdoDeHaceUnMes([haceDias(36)], nada, AHORA)).toBeNull();
  });

  it('cuenta días de Guatemala: a las 11 p. m. de Guatemala sigue siendo el mismo día', () => {
    const encuentro = { ...haceDias(30), iniciaEn: new Date('2026-11-30T05:30:00Z') }; // 29 nov, 11:30 p. m. en Guatemala
    expect(recuerdoDeHaceUnMes([encuentro], nada, AHORA)?.eventoId).toBe('e30'); // 29 nov → 30 dic = 31 días
  });

  it('si después hubo otra llegada, no vuelve', () => {
    expect(recuerdoDeHaceUnMes([haceDias(30), haceDias(10)], nada, AHORA)).toBeNull();
    expect(recuerdoDeHaceUnMes([haceDias(30), { ...haceDias(10), verificada: false }], nada, AHORA)).toBeNull();
  });

  it('una llegada más nueva pero cancelada no cuenta', () => {
    expect(recuerdoDeHaceUnMes([haceDias(30), { ...haceDias(10), cancelado: true }], nada, AHORA)?.eventoId).toBe('e30');
  });

  it('si hay dos en la ventana, elige la más reciente', () => {
    expect(recuerdoDeHaceUnMes([haceDias(34), haceDias(27)], nada, AHORA)?.eventoId).toBe('e27');
  });

  it('cerrado con la X, sin verificar, sin foto, cancelado o de colegio: null', () => {
    expect(recuerdoDeHaceUnMes([haceDias(30)], new Set(['e30']), AHORA)).toBeNull();
    expect(recuerdoDeHaceUnMes([{ ...haceDias(30), verificada: false }], nada, AHORA)).toBeNull();
    expect(recuerdoDeHaceUnMes([{ ...haceDias(30), fotosVisibles: 0 }], nada, AHORA)).toBeNull();
    expect(recuerdoDeHaceUnMes([{ ...haceDias(30), cancelado: true }], nada, AHORA)).toBeNull();
    expect(recuerdoDeHaceUnMes([{ ...haceDias(30), deColegio: true }], nada, AHORA)).toBeNull();
  });

  it('sin llegadas, null', () => {
    expect(recuerdoDeHaceUnMes([], nada, AHORA)).toBeNull();
  });
});

describe('textoDeHaceUnMes', () => {
  it('dice qué, dónde y cuántos fueron', () => {
    expect(textoDeHaceUnMes(haceDias(30))).toBe('Hace un mes: Ajedrez en Café Luna (fueron 6)');
  });

  it('con menos de 3, sin cifra; sin lugar, sin "en"', () => {
    expect(textoDeHaceUnMes({ titulo: 'Ajedrez', lugar: 'Café Luna', llegaron: 2 })).toBe('Hace un mes: Ajedrez en Café Luna');
    expect(textoDeHaceUnMes({ titulo: 'Inglés', lugar: null, llegaron: 3 })).toBe('Hace un mes: Inglés (fueron 3)');
  });

  it('sin lema ni tuteo', () => {
    const texto = textoDeHaceUnMes(haceDias(30));
    expect(texto).not.toMatch(/libera|potencial/i);
    expect(texto).not.toMatch(/\b(tú|tienes|puedes)\b/i);
  });
});

describe('rutaParaRepetirlo', () => {
  it('lleva al "Tengo ganas de…" de su comunidad, ya llenado con ese encuentro', () => {
    expect(rutaParaRepetirlo(haceDias(30))).toBe('/comunidades/ajedrez-z10/eventos/nuevo?repetir=e30');
  });
  it('sin comunidad no hay a dónde repetirlo: null', () => {
    expect(rutaParaRepetirlo({ ...haceDias(30), comunidadSlug: null })).toBeNull();
  });
});

describe('diasDesde', () => {
  it('cuenta días de calendario de Guatemala, no horas', () => {
    // 29 dic a las 11:59 p. m. de Guatemala: ayer, aunque falten 10 horas para las 24.
    expect(diasDesde(new Date('2026-12-30T05:59:00Z'), AHORA)).toBe(1);
    // 30 dic a las 12:01 a. m. de Guatemala: hoy.
    expect(diasDesde(new Date('2026-12-30T06:01:00Z'), AHORA)).toBe(0);
  });

  it('un mes atrás da 30', () => {
    expect(diasDesde(new Date('2026-11-30T22:00:00Z'), AHORA)).toBe(30);
  });
});

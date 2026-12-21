import { describe, expect, it } from 'vitest';
import {
  esMotivoDeCancelacion, MOTIVOS_PARA_CANCELAR, puedeCancelarGanas, puedeProbarOtroDia, textoAQuienesAvisa, textoSeCancelo,
} from './cancelar';

const inicia = new Date('2026-12-26T21:00:00Z');
const antes = new Date(inicia.getTime() - 1);
const ganas = { cancelado: false, iniciaEn: inicia };
const ORGANIZA = { organizo: true, soyAdmin: false };
const ADMIN = { organizo: false, soyAdmin: true };

describe('cancelar unas ganas: quién y hasta cuándo', () => {
  it('quien organiza y el equipo de DORA pueden, hasta un instante antes de que empiecen', () => {
    expect(puedeCancelarGanas(ganas, ORGANIZA, antes)).toBe(true);
    expect(puedeCancelarGanas(ganas, ADMIN, antes)).toBe(true);
    expect(puedeCancelarGanas(ganas, ORGANIZA, inicia)).toBe(false);
  });

  it('cualquier otra persona no, y lo ya cancelado tampoco se cancela otra vez', () => {
    expect(puedeCancelarGanas(ganas, { organizo: false, soyAdmin: false }, antes)).toBe(false);
    expect(puedeCancelarGanas({ ...ganas, cancelado: true }, ORGANIZA, antes)).toBe(false);
  });
});

describe('cancelar unas ganas: los motivos', () => {
  it('quien organiza elige entre 4; "revision" existe, pero no sale en su hoja', () => {
    expect(MOTIVOS_PARA_CANCELAR.map((m) => m.id)).toEqual(['no_puedo', 'lugar', 'clima', 'otro']);
    for (const m of MOTIVOS_PARA_CANCELAR) expect(esMotivoDeCancelacion(m.id)).toBe(true);
    expect(esMotivoDeCancelacion('revision')).toBe(true);
  });

  it('lo que no está en la lista no es un motivo', () => {
    for (const valor of ['', 'toString', 'me aburrí', null, undefined, 3]) expect(esMotivoDeCancelacion(valor)).toBe(false);
  });

  it('quien iba lee qué pasó, sin culpar a nadie', () => {
    expect(textoSeCancelo('no_puedo')).toBe('Se canceló: quien organiza no puede ese día.');
    expect(textoSeCancelo('lugar')).toBe('Se canceló: el lugar no se puede usar ese día.');
    expect(textoSeCancelo('clima')).toBe('Se canceló: por el clima.');
    expect(textoSeCancelo('revision')).toBe('Se canceló: el equipo de DORA lo decidió al revisarlo.');
  });

  it('"Otra cosa", o una cuenta borrada, no inventa un motivo', () => {
    expect(textoSeCancelo('otro')).toBe('Se canceló.');
    expect(textoSeCancelo(null)).toBe('Se canceló.');
  });
});

describe('cancelar unas ganas: a quién se le avisa y qué sigue', () => {
  it('dice a cuántas personas, en singular, plural y ninguna', () => {
    expect(textoAQuienesAvisa(0)).toBe('Todavía no se apuntó nadie más, así que no hay a quién avisarle.');
    expect(textoAQuienesAvisa(1)).toBe('Le avisamos a la persona que iba.');
    expect(textoAQuienesAvisa(2)).toBe('Les avisamos a las 2 personas que iban.');
  });

  it('"Probemos otro día" solo en una comunidad y nunca si las canceló el equipo de DORA', () => {
    expect(puedeProbarOtroDia('clima', 'c1')).toBe(true);
    expect(puedeProbarOtroDia(null, 'c1')).toBe(true);
    expect(puedeProbarOtroDia('clima', null)).toBe(false);
    expect(puedeProbarOtroDia('revision', 'c1')).toBe(false);
  });
});

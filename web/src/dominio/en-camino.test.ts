import { describe, expect, it } from 'vitest';
import { BOTONES_EN_CAMINO, esEstadoEnCamino, estaEnVentanaParaAvisar, puedeAvisarEnCamino, resumenEnCamino } from './en-camino';

const inicia = new Date('2026-11-28T16:00:00Z'); // sábado 10:00 a. m. en Guatemala
const minutos = (m: number) => new Date(inicia.getTime() + m * 60_000);
const confirmada = { apuntada: true, confirmada: true };

describe('ventana para avisar que vas en camino', () => {
  it('2 h 1 min antes todavía no', () => expect(estaEnVentanaParaAvisar(inicia, minutos(-121))).toBe(false));
  it('2 h antes exacto, sí', () => expect(estaEnVentanaParaAvisar(inicia, minutos(-120))).toBe(true));
  it('1 h 59 min antes, sí', () => expect(estaEnVentanaParaAvisar(inicia, minutos(-119))).toBe(true));
  it('1 h después exacto, sí', () => expect(estaEnVentanaParaAvisar(inicia, minutos(60))).toBe(true));
  it('1 h 1 min después, ya no', () => expect(estaEnVentanaParaAvisar(inicia, minutos(61))).toBe(false));
});

describe('quién puede avisar', () => {
  it('apuntada y confirmada, dentro de la ventana: sí', () => {
    expect(puedeAvisarEnCamino(inicia, confirmada, minutos(-30))).toBe(true);
  });
  it('apuntada sin confirmar: no', () => {
    expect(puedeAvisarEnCamino(inicia, { apuntada: true, confirmada: false }, minutos(-30))).toBe(false);
  });
  it('no apuntada: no', () => {
    expect(puedeAvisarEnCamino(inicia, { apuntada: false, confirmada: true }, minutos(-30))).toBe(false);
  });
  it('confirmada pero fuera de la ventana: no', () => {
    expect(puedeAvisarEnCamino(inicia, confirmada, minutos(-180))).toBe(false);
  });
});

describe('estados y botones', () => {
  it('acepta solo los 3 estados', () => {
    expect(['voy', 'tarde', 'perdido'].every(esEstadoEnCamino)).toBe(true);
    expect(esEstadoEnCamino('llegue')).toBe(false);
    expect(esEstadoEnCamino(undefined)).toBe(false);
  });
  it('cada estado tiene su botón', () => {
    expect(BOTONES_EN_CAMINO.voy).toBe('Voy en camino');
    expect(BOTONES_EN_CAMINO.tarde).toBe('Llego unos 10 min tarde');
    expect(BOTONES_EN_CAMINO.perdido).toBe('No encuentro el lugar');
  });
});

describe('resumen para el grupo (solo cantidades)', () => {
  it('nadie avisó: nada', () => expect(resumenEnCamino({})).toBeNull());
  it('ceros no se muestran', () => expect(resumenEnCamino({ voy: 0, tarde: 0 })).toBeNull());
  it('singular', () => expect(resumenEnCamino({ voy: 1 })).toBe('1 ya va en camino'));
  it('varios estados, en orden', () => {
    expect(resumenEnCamino({ perdido: 1, voy: 3, tarde: 1 })).toBe('3 ya van en camino · 1 llega un poco tarde · 1 no encuentra el lugar');
  });
  it('plurales', () => {
    expect(resumenEnCamino({ tarde: 2, perdido: 2 })).toBe('2 llegan un poco tarde · 2 no encuentran el lugar');
  });
});

import { describe, expect, it } from 'vitest';
import { cuentaComoConfirmacion, esEstadoEnCamino, puedeAvisarEnCamino, resumenEnCamino, type EventoEnCamino } from './en-camino';

const HORA = new Date('2026-12-03T01:00:00Z');
const presencial: EventoEnCamino = { modalidad: 'presencial', iniciaEn: HORA, cancelado: false };
const confirmada = { apuntada: true, confirmada: true };

function minutosDesdeLaHora(minutos: number): Date {
  return new Date(HORA.getTime() + minutos * 60_000);
}

describe('Voy en camino: la ventana', () => {
  it('abre 2 h antes y cierra 1 h después', () => {
    expect(puedeAvisarEnCamino(presencial, confirmada, minutosDesdeLaHora(-121))).toBe(false);
    expect(puedeAvisarEnCamino(presencial, confirmada, minutosDesdeLaHora(-119))).toBe(true);
    expect(puedeAvisarEnCamino(presencial, confirmada, minutosDesdeLaHora(0))).toBe(true);
    expect(puedeAvisarEnCamino(presencial, confirmada, minutosDesdeLaHora(59))).toBe(true);
    expect(puedeAvisarEnCamino(presencial, confirmada, minutosDesdeLaHora(61))).toBe(false);
  });

  it('solo quien está apuntada y confirmó', () => {
    const ahora = minutosDesdeLaHora(-30);
    expect(puedeAvisarEnCamino(presencial, { apuntada: true, confirmada: false }, ahora)).toBe(false);
    expect(puedeAvisarEnCamino(presencial, { apuntada: false, confirmada: true }, ahora)).toBe(false);
  });

  it('nunca en virtual ni en un encuentro cancelado', () => {
    const ahora = minutosDesdeLaHora(-30);
    expect(puedeAvisarEnCamino({ ...presencial, modalidad: 'virtual' }, confirmada, ahora)).toBe(false);
    expect(puedeAvisarEnCamino({ ...presencial, cancelado: true }, confirmada, ahora)).toBe(false);
  });
});

describe('Voy en camino: lo que cuenta y cómo se dice', () => {
  it('"Llego un poco tarde" no cuenta como confirmación', () => {
    expect(cuentaComoConfirmacion('voy')).toBe(true);
    expect(cuentaComoConfirmacion('tarde')).toBe(false);
    expect(cuentaComoConfirmacion('perdido')).toBe(false);
  });

  it('resume solo cantidades, en singular y plural', () => {
    expect(resumenEnCamino({ voy: 3, tarde: 1 })).toBe('3 ya van en camino · 1 llega un poco tarde');
    expect(resumenEnCamino({ voy: 1, perdido: 2 })).toBe('1 ya va en camino · 2 no encuentran el lugar');
    expect(resumenEnCamino({ tarde: 2 })).toBe('2 llegan un poco tarde');
  });

  it('sin avisos no dice nada', () => {
    expect(resumenEnCamino({})).toBeNull();
    expect(resumenEnCamino({ voy: 0, tarde: 0 })).toBeNull();
  });
});

describe('estado que llega de un formulario', () => {
  it('solo acepta los tres estados', () => {
    expect(['voy', 'tarde', 'perdido'].every(esEstadoEnCamino)).toBe(true);
    expect(esEstadoEnCamino('llegue')).toBe(false);
    expect(esEstadoEnCamino(undefined)).toBe(false);
  });
});

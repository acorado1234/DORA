import { describe, expect, it } from 'vitest';
import { buscarArea } from './catalogos';
import { aFechaGuatemala, diaDeFecha, duracionLegible, estadoEvento, fechaCorta, horaCorta, terminaEn, type EventoParaReglas } from './eventos';
import { cuandoLaIdea } from './ideas';
import { textoSello } from './sellos';

// El servidor (Vercel) corre en UTC; la gente vive en Guatemala (UTC-6). Una hora mal mostrada = alguien llega tarde.
describe('Fechas y horas siempre en hora de Guatemala', () => {
  const sabadoNoche = new Date('2026-11-29T02:30:00Z'); // en UTC ya es domingo; en Guatemala, sábado 20:30

  it('la hora y el día salen en Guatemala aunque en UTC ya sea otro día', () => {
    expect(horaCorta(sabadoNoche)).toBe('20:30');
    expect(diaDeFecha(sabadoNoche)).toBe('sáb 28 nov');
    expect(fechaCorta(sabadoNoche)).toBe('sáb 28 nov · 20:30');
  });

  it('pasada la medianoche se lee 00:05, nunca 24:05', () => {
    expect(horaCorta(new Date('2026-11-29T06:05:00Z'))).toBe('00:05');
  });

  it('lo que alguien escribe en el formulario vuelve igual a la pantalla', () => {
    const inicia = aFechaGuatemala('2026-12-05', '10:00');
    expect(inicia).not.toBeNull();
    expect(fechaCorta(inicia as Date)).toBe('sáb 5 dic · 10:00');
  });

  it('las ideas dicen el día completo con mayúscula y la hora', () => {
    expect(cuandoLaIdea({ fecha: '2026-12-05', hora: '10:00' })).toBe('Sábado 5 dic · 10:00');
  });

  it('una idea con fecha rota no muestra nada en vez de una fecha inventada', () => {
    expect(cuandoLaIdea({ fecha: '5/12', hora: '10:00' })).toBe('');
  });
});

describe('Cuánto dura un encuentro', () => {
  const inicia = new Date('2026-12-05T10:00:00-06:00');
  const evento: EventoParaReglas = {
    modalidad: 'presencial',
    iniciaEn: inicia,
    duracionMin: 90,
    cierraEn: new Date(inicia.getTime() - 24 * 3_600_000),
    minimo: 5,
    maximo: null,
    cancelado: false,
    inscritos: 5,
  };

  it('termina cuando dice su duración', () => {
    expect(terminaEn(evento).toISOString()).toBe('2026-12-05T17:30:00.000Z');
  });

  it('justo en el minuto de cierre sigue en curso; un instante después ya se realizó', () => {
    const fin = terminaEn(evento);
    expect(estadoEvento(evento, fin)).toBe('confirmado');
    expect(estadoEvento(evento, new Date(fin.getTime() + 1))).toBe('realizado');
  });

  it('las duraciones del menú tienen nombre; otra rara se lee en minutos', () => {
    expect(duracionLegible(60)).toBe('1 hora');
    expect(duracionLegible(90)).toBe('1 h 30');
    expect(duracionLegible(45)).toBe('45 min');
  });
});

describe('Catálogos y sellos', () => {
  it('buscarArea encuentra por id y no inventa un área si no existe', () => {
    expect(buscarArea('matematica')?.nombre).toBe('Matemática');
    expect(buscarArea('no-existe')).toBeUndefined();
    expect(buscarArea(null)).toBeUndefined();
    expect(buscarArea(undefined)).toBeUndefined();
  });

  it('el sello se lee con su número', () => {
    expect(textoSello(7)).toBe('Sello n.º 7');
  });
});

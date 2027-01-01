/** PRUEBAS · HORAS DE DORA (s7-1): la próxima fecha de una hora, si una fecha cae en una hora y el formulario del panel. */
import { describe, expect, it } from 'vitest';
import {
  botonesDeHorasDora, caeEnHoraDora, horasPorZona, minutosDeHora, ordenarHorasDora, prepararHoraDora, proximaFechaDeHora, textoDeHoraDora, validarHoraDora,
} from './horas-dora';

// Guatemala es UTC−6: sábado 10:00 en Guatemala = sábado 16:00 UTC. El 2 ene 2027 es sábado.
const SABADO_10 = { diaSemana: 6, hora: '10:00' };
const gt = (iso: string) => new Date(`${iso}-06:00`);

describe('proximaFechaDeHora', () => {
  it('antes, en la misma semana: la de esta semana', () => {
    expect(proximaFechaDeHora(SABADO_10, gt('2026-12-30T09:00'))).toEqual(gt('2027-01-02T10:00'));
  });

  it('justo después: la de la semana siguiente', () => {
    expect(proximaFechaDeHora(SABADO_10, gt('2027-01-02T10:01'))).toEqual(gt('2027-01-09T10:00'));
  });

  it('a menos de 2 h: también la siguiente; a 2 h justas, la de hoy', () => {
    expect(proximaFechaDeHora(SABADO_10, gt('2027-01-02T08:30'))).toEqual(gt('2027-01-09T10:00'));
    expect(proximaFechaDeHora(SABADO_10, gt('2027-01-02T08:00'))).toEqual(gt('2027-01-02T10:00'));
  });

  it('usa la hora de Guatemala aunque en UTC ya sea otro día', () => {
    // Viernes 22:00 en Guatemala es sábado 04:00 UTC: la hora del sábado 10:00 sigue siendo de mañana.
    expect(proximaFechaDeHora(SABADO_10, gt('2027-01-01T22:00'))).toEqual(gt('2027-01-02T10:00'));
  });

  it('acepta la hora como la devuelve la base y rechaza una inválida', () => {
    expect(proximaFechaDeHora({ diaSemana: 6, hora: '10:00:00' }, gt('2026-12-30T09:00'))).toEqual(gt('2027-01-02T10:00'));
    expect(proximaFechaDeHora({ diaSemana: 6, hora: '25:00' }, gt('2026-12-30T09:00'))).toBeNull();
  });
});

describe('caeEnHoraDora', () => {
  it('±30 min sí; 31 min no', () => {
    expect(caeEnHoraDora(gt('2027-01-02T10:30'), [SABADO_10])).toBe(true);
    expect(caeEnHoraDora(gt('2027-01-02T09:30'), [SABADO_10])).toBe(true);
    expect(caeEnHoraDora(gt('2027-01-02T10:31'), [SABADO_10])).toBe(false);
    expect(caeEnHoraDora(gt('2027-01-02T09:29'), [SABADO_10])).toBe(false);
  });

  it('otro día a la misma hora no cae; sin horas, nunca', () => {
    expect(caeEnHoraDora(gt('2027-01-03T10:00'), [SABADO_10])).toBe(false);
    expect(caeEnHoraDora(gt('2027-01-02T10:00'), [])).toBe(false);
  });

  it('cruza la medianoche del sábado al domingo', () => {
    expect(caeEnHoraDora(gt('2027-01-03T00:10'), [{ diaSemana: 6, hora: '23:50' }])).toBe(true);
  });
});

describe('formulario del panel', () => {
  it('minutosDeHora', () => {
    expect(minutosDeHora('10:00')).toBe(600);
    expect(minutosDeHora('18:30:00')).toBe(1110);
    expect(minutosDeHora('7:00')).toBeNull();
  });

  it('valida zona, día y hora', () => {
    expect(validarHoraDora(prepararHoraDora({ zona: 'Zona 10', diaSemana: '6', hora: '10:00' }))).toEqual({});
    expect(Object.keys(validarHoraDora(prepararHoraDora({ zona: 'Zona 99', diaSemana: '', hora: '' })))).toEqual(['zona', 'diaSemana', 'hora']);
  });

  it('nombra y agrupa: zonas en orden natural, la semana desde el lunes', () => {
    expect(textoDeHoraDora({ diaSemana: 6, hora: '10:00:00' })).toBe('Sábado 10:00');
    const grupos = horasPorZona([
      { zona: 'Zona 10', diaSemana: 0, hora: '09:00' }, { zona: 'Zona 2', diaSemana: 6, hora: '10:00' }, { zona: 'Zona 10', diaSemana: 1, hora: '18:00' },
    ]);
    expect(grupos.map((g) => g.zona)).toEqual(['Zona 2', 'Zona 10']);
    expect(grupos[1].horas.map(textoDeHoraDora)).toEqual(['Lunes 18:00', 'Domingo 09:00']);
  });
});

describe('botonesDeHorasDora', () => {
  it('cada hora con su próxima fecha, la más cercana primero, lista para llenar el formulario', () => {
    const botones = botonesDeHorasDora([SABADO_10, { diaSemana: 4, hora: '19:30' }], gt('2026-12-30T09:00'));
    expect(botones).toEqual([
      { fecha: '2026-12-31', hora: '19:30', texto: 'Jueves 31 · 7:30 p. m.' },
      { fecha: '2027-01-02', hora: '10:00', texto: 'Sábado 2 · 10 a. m.' },
    ]);
  });

  it('a menos de 2 h, la de la semana siguiente', () => {
    expect(botonesDeHorasDora([SABADO_10], gt('2027-01-02T09:00'))[0]).toMatchObject({ fecha: '2027-01-09', hora: '10:00' });
  });

  it('sin horas (o con una que no es hora), ningún botón', () => {
    expect(botonesDeHorasDora([], gt('2026-12-30T09:00'))).toEqual([]);
    expect(botonesDeHorasDora([{ diaSemana: 6, hora: 'diez' }], gt('2026-12-30T09:00'))).toEqual([]);
  });
});

describe('ordenarHorasDora', () => {
  it('se lee como una semana: el lunes primero, el domingo al final y cada día por hora', () => {
    const horas = [
      { diaSemana: 0, hora: '09:00' },
      { diaSemana: 6, hora: '16:00' },
      { diaSemana: 1, hora: '18:30' },
      { diaSemana: 6, hora: '10:00' },
      { diaSemana: 1, hora: '07:00' },
    ];
    expect(ordenarHorasDora(horas).map((h) => `${h.diaSemana} ${h.hora}`)).toEqual(['1 07:00', '1 18:30', '6 10:00', '6 16:00', '0 09:00']);
  });

  it('no cambia la lista que recibe', () => {
    const horas = [{ diaSemana: 0, hora: '09:00' }, { diaSemana: 1, hora: '09:00' }];
    ordenarHorasDora(horas);
    expect(horas[0].diaSemana).toBe(0);
  });
});

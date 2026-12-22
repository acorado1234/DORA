/** PRUEBAS DE "¿QUÉ DÍA LES QUEDA?": cuándo cierra, qué día gana y los 4 estados de una votación. */
import { describe, expect, it } from 'vitest';
import { cierreDeVotacion, diaGanador, estadoDeVotacion, type OpcionDeDia, type VotacionDeDia } from './que-dia';

const HORA = 3_600_000;
const AHORA = new Date('2027-01-04T12:00:00-06:00');
const en = (horas: number) => new Date(AHORA.getTime() + horas * HORA);

const opcion = (id: string, horas: number, votos: number): OpcionDeDia => ({ id, iniciaEn: en(horas), votos });
const votacion = (cambios: Partial<VotacionDeDia> = {}): VotacionDeDia => ({
  cierraEn: en(72),
  eventoId: null,
  votaronOtros: true,
  opciones: [opcion('sabado', 120, 3), opcion('domingo', 144, 1)],
  ...cambios,
});

describe('¿qué día les queda?', () => {
  it('cierra a los 3 días si el primer horario está lejos', () => {
    expect(cierreDeVotacion(AHORA, [en(24 * 10), en(24 * 7)])).toEqual(en(72));
  });

  it('cierra 48 h antes del primer horario si eso pasa antes de los 3 días', () => {
    expect(cierreDeVotacion(AHORA, [en(100), en(80)])).toEqual(en(32));
  });

  it('gana el horario con más votos', () => {
    expect(diaGanador(votacion())?.id).toBe('sabado');
  });

  it('si empatan, gana el más temprano', () => {
    const empate = votacion({ opciones: [opcion('domingo', 144, 2), opcion('sabado', 120, 2)] });
    expect(diaGanador(empate)?.id).toBe('sabado');
  });

  it('si solo votó quien la propuso, no gana ninguno', () => {
    expect(diaGanador(votacion({ votaronOtros: false }))).toBeNull();
    expect(diaGanador(votacion({ opciones: [opcion('sabado', 120, 0)] }))).toBeNull();
  });

  it('mientras no cierra, está abierta', () => {
    expect(estadoDeVotacion(votacion(), en(71))).toBe('abierta');
  });

  it('cerrada con un ganador que da tiempo, queda por armar', () => {
    expect(estadoDeVotacion(votacion(), en(72))).toBe('por_armar');
  });

  it('con las ganas armadas, está armada (aunque ya haya cerrado)', () => {
    expect(estadoDeVotacion(votacion({ eventoId: 'e1' }), en(10))).toBe('armada');
    expect(estadoDeVotacion(votacion({ eventoId: 'e1' }), en(200))).toBe('armada');
  });

  it('vence si nadie más votó o si el día ganador ya no da tiempo para decidir', () => {
    expect(estadoDeVotacion(votacion({ votaronOtros: false }), en(72))).toBe('vencida');
    expect(estadoDeVotacion(votacion(), en(95))).toBe('por_armar');
    expect(estadoDeVotacion(votacion(), en(96))).toBe('vencida');
  });
});

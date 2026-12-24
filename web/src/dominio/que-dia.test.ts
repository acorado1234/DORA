/** PRUEBAS DE "¿QUÉ DÍA LES QUEDA?": cuándo cierra, qué día gana y los 4 estados de una votación. */
import { describe, expect, it } from 'vitest';
import {
  cierreDeVotacion, diaGanador, HORAS_PARA_QUE_LA_TOME_OTRA, llenarDesdeVotacion, puedeArmarVotacion, puedoTomarVotacion, estadoDeVotacion, etiquetaDeOpcion, marcarOpcion, misOpciones, textoDeCierre, textoDeVan, textoDeVotacionCerrada,
  validarVotacion, type OpcionDeDia, type VotacionDeDia, type VotacionVista,
} from './que-dia';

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

describe('¿qué día les queda? en pantalla', () => {
  const vista = (cambios: Partial<VotacionVista> = {}): VotacionVista => ({
    ...votacion(),
    id: 'v1',
    titulo: 'Ajedrez en zona 10',
    propuse: false,
    opciones: [{ ...opcion('sabado', 120, 3), mia: false }, { ...opcion('domingo', 144, 1), mia: true }],
    ...cambios,
  });

  it('marcar suma 1 y desmarcar resta 1, sin bajar de 0', () => {
    const marcada = marcarOpcion(vista(), 'sabado');
    expect(marcada.opciones[0]).toMatchObject({ mia: true, votos: 4 });
    expect(marcarOpcion(marcada, 'sabado').opciones[0]).toMatchObject({ mia: false, votos: 3 });
    expect(marcarOpcion(vista({ opciones: [{ ...opcion('x', 120, 0), mia: true }] }), 'x').opciones[0].votos).toBe(0);
  });

  it('a la base le van solo los horarios que quedan marcados por mí', () => {
    expect(misOpciones(vista())).toEqual(['domingo']);
    expect(misOpciones(marcarOpcion(vista(), 'domingo'))).toEqual([]);
  });

  it('dice cuántas van, en singular y plural', () => {
    expect([textoDeVan(0), textoDeVan(1), textoDeVan(3)]).toEqual(['Nadie todavía', 'Va 1', 'Van 3']);
  });

  it('el lector de pantalla oye día, hora, cuántas personas y si está marcado', () => {
    const [sabado, domingo] = vista().opciones;
    expect(etiquetaDeOpcion(sabado)).toBe('sáb 9 ene a las 12:00, 3 personas');
    expect(etiquetaDeOpcion(domingo)).toBe('dom 10 ene a las 12:00, 1 persona, marcado por vos');
  });

  it('dice cuándo se decide: hoy, mañana o el día', () => {
    expect(textoDeCierre(en(3), AHORA)).toBe('Se decide hoy a las 15:00');
    expect(textoDeCierre(en(24), AHORA)).toBe('Se decide mañana a las 12:00');
    expect(textoDeCierre(en(72), AHORA)).toBe('Se decide el jue 7 ene a las 12:00');
  });

  it('cerrada, dice qué día ganó o que no salió ninguno; abierta, nada', () => {
    expect(textoDeVotacionCerrada(vista(), en(10))).toBeNull();
    expect(textoDeVotacionCerrada(vista(), en(72))).toBe('Ganó el sáb 9 ene a las 12:00: les queda a 3 personas.');
    expect(textoDeVotacionCerrada(vista({ votaronOtros: false }), en(72))).toMatch(/no salió un día/);
    expect(textoDeVotacionCerrada(vista({ eventoId: 'e1' }), en(72))).toMatch(/Ya hay día/);
  });

  it('revisa lo mismo que la base: título, 2 o 3 horarios distintos y el primero en 3 días o más', () => {
    expect(validarVotacion('Ajedrez', [en(80), en(100), null], AHORA)).toEqual({});
    expect(validarVotacion('Aj', [en(80), en(100)], AHORA).titulo).toBeDefined();
    expect(validarVotacion('Ajedrez', [en(80), null, null], AHORA).horarios).toMatch(/2 o 3/);
    expect(validarVotacion('Ajedrez', [en(80), en(80)], AHORA).horarios).toMatch(/distintos/);
    expect(validarVotacion('Ajedrez', [en(71), en(100)], AHORA).horarios).toMatch(/3 días/);
  });
});

describe('¿qué día les queda? armar con el día ganador (s63-3)', () => {
  const cerrada = (cambios: Partial<VotacionVista> = {}): VotacionVista => ({
    ...votacion({ cierraEn: en(-1) }),
    id: 'v1',
    titulo: 'Ajedrez en zona 10',
    propuse: true,
    opciones: [{ ...opcion('sabado', 120, 3), mia: true }, { ...opcion('domingo', 144, 1), mia: true }],
    ...cambios,
  });

  it('solo quien la propuso arma, y solo cerrada con un día ganador a tiempo', () => {
    expect(puedeArmarVotacion(cerrada(), AHORA)).toBe(true);
    expect(puedeArmarVotacion(cerrada({ propuse: false }), AHORA)).toBe(false);
    expect(puedeArmarVotacion(cerrada({ cierraEn: en(1) }), AHORA)).toBe(false);
    expect(puedeArmarVotacion(cerrada({ eventoId: 'e1' }), AHORA)).toBe(false);
    expect(puedeArmarVotacion(cerrada({ votaronOtros: false }), AHORA)).toBe(false);
  });

  it('el formulario arranca con el título y el día ganador, en hora de Guatemala; el lugar queda vacío', () => {
    expect(llenarDesdeVotacion(cerrada(), AHORA)).toEqual({ modalidad: 'presencial', titulo: 'Ajedrez en zona 10', fecha: '2027-01-09', hora: '12:00' });
    expect(llenarDesdeVotacion(cerrada({ propuse: false }), AHORA)).toBeNull();
  });

  it('cerrada y ganada, la tarjeta dice qué día ganó y a cuántas personas les queda', () => {
    expect(textoDeVotacionCerrada(cerrada(), AHORA)).toContain('les queda a 3 personas');
  });

  describe('a las 48 h sin armarse, la toma quien votó el día ganador (s63-4)', () => {
    const deOtra = (cambios: Partial<VotacionVista> = {}) => cerrada({
      propuse: false,
      cierraEn: en(-HORAS_PARA_QUE_LA_TOME_OTRA),
      opciones: [{ ...opcion('sabado', 120, 3), mia: true }, { ...opcion('domingo', 144, 1), mia: false }],
      ...cambios,
    });

    it('quien votó el ganador la toma a las 48 h del cierre, no antes', () => {
      expect(puedoTomarVotacion(deOtra(), AHORA)).toBe(true);
      expect(puedeArmarVotacion(deOtra(), AHORA)).toBe(true);
      expect(puedoTomarVotacion(deOtra({ cierraEn: en(-HORAS_PARA_QUE_LA_TOME_OTRA + 1) }), AHORA)).toBe(false);
    });

    it('quien votó otro día, no; quien propuso no "toma", arma', () => {
      const votoOtroDia = [{ ...opcion('sabado', 120, 3), mia: false }, { ...opcion('domingo', 144, 1), mia: true }];
      expect(puedoTomarVotacion(deOtra({ opciones: votoOtroDia }), AHORA)).toBe(false);
      expect(puedeArmarVotacion(deOtra({ opciones: votoOtroDia }), AHORA)).toBe(false);
      expect(puedoTomarVotacion(deOtra({ propuse: true }), AHORA)).toBe(false);
      expect(puedeArmarVotacion(deOtra({ propuse: true }), AHORA)).toBe(true);
    });

    it('ya armada, sin ganador o sin tiempo para decidir, nadie la toma', () => {
      expect(puedoTomarVotacion(deOtra({ eventoId: 'e1' }), AHORA)).toBe(false);
      expect(puedoTomarVotacion(deOtra({ votaronOtros: false }), AHORA)).toBe(false);
      expect(puedoTomarVotacion(deOtra({ opciones: [{ ...opcion('sabado', 2, 3), mia: true }] }), AHORA)).toBe(false);
    });

    it('el formulario arranca con el día ganador también para quien la toma', () => {
      expect(llenarDesdeVotacion(deOtra(), AHORA)).toEqual({ modalidad: 'presencial', titulo: 'Ajedrez en zona 10', fecha: '2027-01-09', hora: '12:00' });
    });
  });
});

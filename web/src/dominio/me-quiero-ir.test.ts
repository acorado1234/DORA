import { describe, expect, it } from 'vitest';
import {
  ENLACE_EMERGENCIA,
  FRASE_PARA_IRSE,
  OPCIONES_PARA_IRSE,
  TEXTOS_PARA_IRSE,
  VERDAD_EMERGENCIA,
  esOpcionParaIrse,
  estaEnVentanaParaSalir,
  guardaSalida,
  puedeSalir,
  puedeVerSalida,
  salidasRecientes,
  textoCuandoSeFue,
  type EncuentroParaSalir,
  type SalidaParaCuidado,
} from './me-quiero-ir';
import { primerNombre } from './perfiles';

// Sábado 21 nov 2026, 18:00 de Guatemala (UTC-6), dura 2 h.
const inicia = new Date('2026-11-22T00:00:00Z');
const encuentro = (extra: Partial<EncuentroParaSalir> = {}): EncuentroParaSalir =>
  ({ iniciaEn: inicia, duracionMin: 120, cancelado: false, modalidad: 'presencial', ...extra });
const minutos = (m: number) => new Date(inicia.getTime() + m * 60_000);

describe('Me quiero ir: la ventana', () => {
  it('empieza 30 min antes y termina cuando termina el encuentro (bordes incluidos)', () => {
    expect(estaEnVentanaParaSalir(encuentro(), minutos(-30))).toBe(true);
    expect(estaEnVentanaParaSalir(encuentro(), minutos(120))).toBe(true);
  });

  it('un minuto antes de abrir o después de terminar: no', () => {
    expect(estaEnVentanaParaSalir(encuentro(), minutos(-31))).toBe(false);
    expect(estaEnVentanaParaSalir(encuentro(), minutos(121))).toBe(false);
  });

  it('respeta la duración de cada encuentro', () => {
    expect(estaEnVentanaParaSalir(encuentro({ duracionMin: 60 }), minutos(90))).toBe(false);
    expect(estaEnVentanaParaSalir(encuentro({ duracionMin: 180 }), minutos(170))).toBe(true);
  });
});

describe('Me quiero ir: quién ve el enlace', () => {
  it('inscrita, en persona, dentro de la ventana: sí', () => {
    expect(puedeSalir(minutos(45), encuentro(), true)).toBe(true);
  });

  it('no inscrita, virtual, cancelado o fuera de la ventana: no', () => {
    expect(puedeSalir(minutos(45), encuentro(), false)).toBe(false);
    expect(puedeSalir(minutos(45), encuentro({ modalidad: 'virtual' }), true)).toBe(false);
    expect(puedeSalir(minutos(45), encuentro({ cancelado: true }), true)).toBe(false);
    expect(puedeSalir(minutos(-180), encuentro(), true)).toBe(false);
  });
});

describe('Me quiero ir: la salida es privada', () => {
  it('la ven solo la persona y el equipo', () => {
    expect(puedeVerSalida('la_persona')).toBe(true);
    expect(puedeVerSalida('equipo')).toBe(true);
  });

  it('nunca quien organiza ni el resto del grupo', () => {
    expect(puedeVerSalida('organiza')).toBe(false);
    expect(puedeVerSalida('otra_inscrita')).toBe(false);
  });
});

describe('Me quiero ir: las 3 opciones', () => {
  it('son tres, con su texto', () => {
    expect(OPCIONES_PARA_IRSE).toHaveLength(3);
    for (const o of OPCIONES_PARA_IRSE) expect(TEXTOS_PARA_IRSE[o].length).toBeGreaterThan(0);
  });

  it('solo "Me voy, todo bien" guarda la salida', () => {
    expect(guardaSalida('todo_bien')).toBe(true);
    expect(guardaSalida('contacto')).toBe(false);
    expect(guardaSalida('emergencia')).toBe(false);
  });

  it('lee el formulario sin confiar en él', () => {
    expect(esOpcionParaIrse('contacto')).toBe(true);
    expect(esOpcionParaIrse('rescate')).toBe(false);
    expect(esOpcionParaIrse(3)).toBe(false);
  });

  it('dice la verdad: manda al 110 y no promete rescate', () => {
    expect(ENLACE_EMERGENCIA).toBe('tel:110');
    expect(VERDAD_EMERGENCIA).toContain('110');
    expect(`${FRASE_PARA_IRSE} ${VERDAD_EMERGENCIA}`.toLowerCase()).not.toMatch(/rescat|te sacamos|vamos por vos/);
  });
});

describe('salidas tempranas en /admin/cuidado', () => {
  const inicia = new Date('2026-12-01T22:00:00Z'); // 4 p. m. en Guatemala, dura 1 h
  const salida = (creada: string, titulo = 'Caminata'): SalidaParaCuidado =>
    ({ eventoId: titulo, titulo, iniciaEn: inicia, duracionMin: 60, nombre: 'Ana Lucía Pérez', creada: new Date(creada) });

  it('muestra solo las de los últimos 14 días, la más nueva primero (borde incluido)', () => {
    const ahora = new Date('2026-12-15T22:00:00Z');
    const lista = salidasRecientes([
      salida('2026-12-01T21:59:59Z', 'vieja'), salida('2026-12-01T22:00:00Z', 'borde'), salida('2026-12-10T10:00:00Z', 'nueva'),
    ], ahora);
    expect(lista.map((s) => s.titulo)).toEqual(['nueva', 'borde']);
  });

  it('dice cuánto antes del final se fue', () => {
    expect(textoCuandoSeFue(salida('2026-12-01T22:10:00Z'))).toBe('Se fue 50 min antes del final');
    expect(textoCuandoSeFue({ ...salida('2026-12-01T21:50:00Z'), duracionMin: 120 })).toBe('Se fue 2 h 10 min antes del final');
    expect(textoCuandoSeFue({ ...salida('2026-12-01T22:00:00Z'), duracionMin: 120 })).toBe('Se fue 2 h antes del final');
    expect(textoCuandoSeFue(salida('2026-12-01T23:00:00Z'))).toBe('Se fue al final');
  });

  it('nunca muestra el nombre completo', () => {
    expect(primerNombre('  Ana   Lucía Pérez ')).toBe('Ana');
    expect(primerNombre('   ')).toBe('Alguien');
  });
});

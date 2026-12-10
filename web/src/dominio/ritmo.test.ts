import { describe, expect, it } from 'vitest';
import {
  borradorDelRitmo, estadoDelRitmo, queMostrarDelRitmo, seRepitenParaMi, proximaFechaDelRitmo, puedeHacerloCadaSemana, semanasSinArmar,
  SEMANA_MS, TEXTOS_RITMO, textoArmamos, textoSeRepite, veSeRepite,
} from './ritmo';

// Jueves 26 nov 2026 a las 19:00 en Guatemala (UTC-6).
const jueves = new Date('2026-11-27T01:00:00Z');
const pasado = { iniciaEn: jueves, duracionMin: 120, cancelado: false };
const viernes = new Date('2026-11-27T18:00:00Z');

const ultima = {
  modalidad: 'presencial' as const, iniciaEn: jueves, duracionMin: 120, minimo: 5, maximo: null,
  titulo: 'Ajedrez en el parque', descripcion: null, lugarId: 'lugar-1',
};

describe('Todos los jueves: quién ve "Hacerlo cada semana"', () => {
  it('quien organizó, ya terminado y con 3 o más llegadas verificadas', () => {
    expect(puedeHacerloCadaSemana(pasado, { organizo: true, llegadasVerificadas: 3 }, viernes)).toBe(true);
  });
  it('nunca a quien no organizó, ni con menos de 3, ni antes de terminar, ni si se canceló', () => {
    expect(puedeHacerloCadaSemana(pasado, { organizo: false, llegadasVerificadas: 8 }, viernes)).toBe(false);
    expect(puedeHacerloCadaSemana(pasado, { organizo: true, llegadasVerificadas: 2 }, viernes)).toBe(false);
    expect(puedeHacerloCadaSemana(pasado, { organizo: true, llegadasVerificadas: 5 }, new Date('2026-11-27T02:00:00Z'))).toBe(false);
    expect(puedeHacerloCadaSemana({ ...pasado, cancelado: true }, { organizo: true, llegadasVerificadas: 5 }, viernes)).toBe(false);
  });
});

describe('Todos los jueves: la fecha del próximo', () => {
  it('mismo día y misma hora de Guatemala, una semana después', () => {
    const fecha = proximaFechaDelRitmo(jueves, 'presencial', viernes);
    expect(fecha.toISOString()).toBe('2026-12-04T01:00:00.000Z'); // jueves 3 dic, 19:00
  });
  it('si ya no da tiempo de decidir (24 h antes en presencial), pasa a la otra semana', () => {
    const miercolesNoche = new Date('2026-12-03T02:00:00Z'); // menos de 24 h antes del jueves 3
    expect(proximaFechaDelRitmo(jueves, 'presencial', miercolesNoche).toISOString()).toBe('2026-12-11T01:00:00.000Z');
  });
  it('"Esta semana no" corre una semana sin romper el ritmo', () => {
    expect(proximaFechaDelRitmo(jueves, 'presencial', viernes, 1).getTime() - jueves.getTime()).toBe(2 * SEMANA_MS);
  });
});

describe('Todos los jueves: la pausa', () => {
  it('sigue semanal con una semana sin armarse y se pausa con dos', () => {
    expect(semanasSinArmar(jueves, 'presencial', viernes)).toBe(0);
    const despuesDeUna = new Date('2026-12-04T12:00:00Z');
    expect(estadoDelRitmo(jueves, 'presencial', despuesDeUna)).toBe('semanal');
    const despuesDeDos = new Date('2026-12-11T12:00:00Z');
    expect(semanasSinArmar(jueves, 'presencial', despuesDeDos)).toBe(2);
    expect(estadoDelRitmo(jueves, 'presencial', despuesDeDos)).toBe('pausado');
  });

  it('las semanas saltadas con "Esta semana no" no cuentan para la pausa', () => {
    const despuesDeDos = new Date('2026-12-11T12:00:00Z');
    expect(estadoDelRitmo(jueves, 'presencial', despuesDeDos, 1)).toBe('semanal');
    const despuesDeTres = new Date('2026-12-18T12:00:00Z');
    expect(estadoDelRitmo(jueves, 'presencial', despuesDeTres, 1)).toBe('pausado');
  });
});

describe('Todos los jueves: el borrador', () => {
  it('copia lo de la vez anterior con la próxima fecha y el mismo lugar del catálogo', () => {
    const b = borradorDelRitmo(ultima, new Set(['lugar-1']), viernes);
    expect(b.elegirOtroLugar).toBe(false);
    expect(b.datos).toMatchObject({ titulo: 'Ajedrez en el parque', fecha: '2026-12-03', hora: '19:00', lugarId: 'lugar-1', minimo: '5' });
  });
  it('si el lugar ya no está en el catálogo, va sin lugar y propone elegir otro (nunca un "no")', () => {
    const b = borradorDelRitmo(ultima, new Set(['otro']), viernes);
    expect(b.elegirOtroLugar).toBe(true);
    expect(b.datos.lugarId).toBe('');
    expect(TEXTOS_RITMO.otroLugar).toMatch(/Elegí otro/);
  });
  it('nunca pide menos que el mínimo de siempre', () => {
    const b = borradorDelRitmo({ ...ultima, minimo: 3 }, new Set(['lugar-1']), viernes);
    expect(Number(b.datos.minimo)).toBeGreaterThanOrEqual(5);
  });
});

describe('Todos los jueves: textos y quién ve "Se repite"', () => {
  it('pregunta con día y fecha, y avisa con el día', () => {
    const fecha = new Date('2026-12-04T01:00:00Z');
    expect(textoArmamos(fecha)).toBe('¿Armamos el jueves 3 de diciembre?');
    expect(textoSeRepite(fecha)).toBe('Se repite el jueves: ¿vas?');
  });
  it('lo ve quien llegó la vez anterior, solo cuando ya se publicó', () => {
    expect(veSeRepite({ llegoLaVezAnterior: true, organiza: false }, true)).toBe(true);
    expect(veSeRepite({ llegoLaVezAnterior: true, organiza: false }, false)).toBe(false);
    expect(veSeRepite({ llegoLaVezAnterior: false, organiza: false }, true)).toBe(false);
    expect(veSeRepite({ llegoLaVezAnterior: true, organiza: true }, true)).toBe(false);
  });
  it('ningún texto lleva lema', () => {
    expect(Object.values(TEXTOS_RITMO).join(' ')).not.toMatch(/Libera tu potencial/i);
  });
});

describe('Todos los jueves: qué ve quien organizó en el encuentro pasado', () => {
  const salioBien = { organizo: true, llegadasVerificadas: 3 };
  const enc = { ...pasado, modalidad: 'presencial' as const };
  const tresSemanas = new Date(jueves.getTime() + 3 * SEMANA_MS);
  it('sin ritmo y salió bien: se le ofrece; con pocas llegadas, nada', () => {
    expect(queMostrarDelRitmo(enc, salioBien, null, viernes)).toBe('ofrecer');
    expect(queMostrarDelRitmo(enc, { organizo: true, llegadasVerificadas: 2 }, null, viernes)).toBeNull();
  });
  it('nunca a quien no organizó ni antes de terminar', () => {
    expect(queMostrarDelRitmo(enc, { organizo: false, llegadasVerificadas: 9 }, { estado: 'semanal', saltadas: 0 }, viernes)).toBeNull();
    expect(queMostrarDelRitmo(enc, salioBien, { estado: 'semanal', saltadas: 0 }, new Date('2026-11-27T02:00:00Z'))).toBeNull();
  });
  it('con ritmo semanal ve la pregunta; con dos semanas olvidadas se muestra pausado', () => {
    expect(queMostrarDelRitmo(enc, salioBien, { estado: 'semanal', saltadas: 0 }, viernes)).toBe('semanal');
    expect(queMostrarDelRitmo(enc, salioBien, { estado: 'semanal', saltadas: 0 }, tresSemanas)).toBe('pausado');
    expect(queMostrarDelRitmo(enc, salioBien, { estado: 'pausado', saltadas: 0 }, viernes)).toBe('pausado');
  });
  it('las semanas saltadas con "Esta semana no" no pausan el ritmo', () => {
    expect(queMostrarDelRitmo(enc, salioBien, { estado: 'semanal', saltadas: 2 }, tresSemanas)).toBe('semanal');
  });
});

describe('Se repite el jueves: ¿vas? (Mi semana de quien llegó la vez anterior)', () => {
  const ahora = new Date('2026-11-30T18:00:00Z'); // lunes 30 nov
  const proxima = {
    id: 'g2', organizadorId: 'uno', revision: 'aprobada', modalidad: 'presencial' as const,
    iniciaEn: new Date('2026-12-04T01:00:00Z'), duracionMin: 120, cierraEn: new Date('2026-12-03T01:00:00Z'),
    minimo: 5, maximo: null, cancelado: false, inscritos: 1,
  };
  it('le sale a quien fue, si ya se publicó y todavía acepta "Voy"', () => {
    expect(seRepitenParaMi([proxima], 'dos', new Set(), ahora).map((e) => e.id)).toEqual(['g2']);
  });
  it('no le sale a quien organiza, ni si ya está apuntada, ni si espera revisión', () => {
    expect(seRepitenParaMi([proxima], 'uno', new Set(), ahora)).toEqual([]);
    expect(seRepitenParaMi([proxima], 'dos', new Set(['g2']), ahora)).toEqual([]);
    expect(seRepitenParaMi([{ ...proxima, revision: 'pendiente' }], 'dos', new Set(), ahora)).toEqual([]);
  });
  it('no le sale si ya no se puede decir "Voy" (cancelada o pasó la decisión sin armarse)', () => {
    expect(seRepitenParaMi([{ ...proxima, cancelado: true }], 'dos', new Set(), ahora)).toEqual([]);
    expect(seRepitenParaMi([proxima], 'dos', new Set(), new Date('2026-12-03T06:00:00Z'))).toEqual([]);
  });
});

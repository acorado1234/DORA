import { describe, expect, it } from 'vitest';
import { TITULO_EVENTO_MAX } from './eventos';
import { ideasDelMomento, ideasParaPersona } from './ideas';
import { diaEnGuatemala, esQuincena, FECHAS_DEL_ANIO, IDEAS_DE_MOMENTOS, MOMENTOS, momentosActivos, textoMiProposito } from './momentos';

/** Una hora de Guatemala (UTC-6) como instante real. */
const gt = (fechaHora: string) => new Date(`${fechaHora}:00-06:00`);
const ids = (ahora: Date, esAdulto = true) => momentosActivos(ahora, esAdulto).map((m) => m.id);

describe('Momentos de Guatemala', () => {
  it('la tabla tiene de 8 a 10 momentos, máximo 3 ideas cada uno, ids únicos y títulos que caben', () => {
    expect(MOMENTOS.length).toBeGreaterThanOrEqual(8);
    expect(MOMENTOS.length).toBeLessThanOrEqual(10);
    expect(new Set(MOMENTOS.map((m) => m.id)).size).toBe(MOMENTOS.length);
    for (const m of MOMENTOS.filter((m) => m.id !== 'proposito')) expect(m.ideas.length, m.id).toBeLessThanOrEqual(3);
    for (const i of IDEAS_DE_MOMENTOS) expect(i.titulo.length, i.id).toBeLessThanOrEqual(TITULO_EVENTO_MAX);
  });

  it('ninguna idea sugiere quedar a solas ni habla de peso, cuerpo o dinero', () => {
    for (const i of IDEAS_DE_MOMENTOS) {
      expect(i.titulo, i.id).not.toMatch(/a solas|solo con|cita|pareja|peso|kilo|adelgaz|dieta|cuerpo|salud|racha|dinero|pisto|Q\d|gastar|comprar|pagar/i);
    }
  });

  it('quincena: el 15 y el último día del mes, con sus bordes a las 23:59 y 00:00 de Guatemala', () => {
    expect(ids(gt('2027-03-14T23:59'))).not.toContain('quincena');
    expect(ids(gt('2027-03-15T00:00'))).toContain('quincena');
    expect(ids(gt('2027-03-17T23:59'))).toContain('quincena');
    expect(ids(gt('2027-03-18T00:00'))).not.toContain('quincena');
    expect(ids(gt('2027-03-30T23:59'))).not.toContain('quincena');
    expect(ids(gt('2027-03-31T00:00'))).toContain('quincena');
    expect(ids(gt('2027-02-28T09:00'))).toContain('quincena');  // febrero termina el 28
    expect(ids(gt('2027-04-02T23:59'))).toContain('quincena');
    expect(ids(gt('2027-04-03T00:00'))).not.toContain('quincena');
  });

  it('Semana Santa y puentes salen de la lista del año, con sus bordes', () => {
    for (const [tipo, fechas] of Object.entries(FECHAS_DEL_ANIO)) {
      for (const { desde, hasta } of fechas) {
        const antes = new Date(gt(`${desde}T00:00`).getTime() - 60_000);
        const despues = new Date(gt(`${hasta}T23:59`).getTime() + 60_000);
        expect(ids(antes), `${tipo} antes`).not.toContain(tipo);
        expect(ids(gt(`${desde}T00:00`)), tipo).toContain(tipo);
        expect(ids(gt(`${hasta}T23:59`)), tipo).toContain(tipo);
        expect(ids(despues), `${tipo} después`).not.toContain(tipo);
      }
    }
    expect(momentosActivos(gt('2027-10-31T10:00'), true).find((m) => m.id === 'puente')?.nota).toBe('Puente de Todos los Santos');
    expect(ids(gt('2026-03-28T10:00'))).not.toContain('semana-santa');  // otro año: no está en la lista
  });

  it('fuera de toda ventana no hay momento y el carrusel queda como siempre', () => {
    const sinMomento = gt('2026-11-20T21:00');
    expect(ids(sinMomento)).toEqual([]);
    expect(ideasParaPersona(['musica'], sinMomento).some((i) => i.momento)).toBe(false);
  });

  it('con un momento activo sus ideas van primero (máximo 3), marcadas con su nota y turnándose entre momentos', () => {
    const quincenaDeDiciembre = gt('2026-12-15T10:00');  // Diciembre y quincena a la vez
    expect(ids(quincenaDeDiciembre)).toEqual(['quincena', 'diciembre']);
    const ideas = ideasParaPersona(['musica'], quincenaDeDiciembre);
    expect(ideas.slice(0, 3).map((i) => i.momento)).toEqual(['Es quincena', 'Diciembre', 'Es quincena']);
    expect(ideas[3].area).toBe('musica');
    for (const i of ideas) expect([0, 6]).toContain(new Date(`${i.fecha}T12:00:00Z`).getUTCDay());
  });

  it('un estudiante no ve momentos de adulto y solo él ve los de colegio', () => {
    const quincena = gt('2027-03-15T10:00');
    expect(ids(quincena, false)).not.toContain('quincena');
    expect(ideasDelMomento(quincena, false)).toEqual([]);
    const enero = gt('2027-01-10T10:00');
    expect(ids(enero, false)).toContain('vuelta-a-clases');
    expect(ids(enero, true)).not.toContain('vuelta-a-clases');
  });
});

describe('"Mi propósito 2027" al compartir (s40-2)', () => {
  const url = 'https://dora.gt/eventos/abc';
  const correr = { titulo: 'Correr 5 km los sábados', faltan: 3, url, organizo: true };
  const texto = (ahora: Date, datos: Partial<typeof correr> = {}) => textoMiProposito({ ...correr, ...datos }, ahora);

  it('vale del 26 dic 00:00 al 20 ene 23:59, hora de Guatemala', () => {
    expect(texto(gt('2026-12-25T23:59'))).toBeNull();
    expect(texto(gt('2026-12-26T00:00'))).toBe(`Mi propósito 2027: Correr 5 km los sábados. Faltan 3. ¿Te sumás? ${url}`);
    expect(texto(gt('2027-01-20T23:59'))).toContain('Mi propósito 2027:');
    expect(texto(gt('2027-01-21T00:00'))).toBeNull();
  });

  it('en diciembre y en enero dice el mismo año, el que viene', () => {
    expect(texto(gt('2026-12-31T20:00'))).toMatch(/^Mi propósito 2027: /);
    expect(texto(gt('2027-01-02T09:00'))).toMatch(/^Mi propósito 2027: /);
  });

  it('título cambiado o quien no organiza: el texto de siempre', () => {
    expect(texto(gt('2026-12-28T10:00'), { titulo: 'Correr 10 km los sábados' })).toBeNull();
    expect(texto(gt('2026-12-28T10:00'), { organizo: false })).toBeNull();
    expect(texto(gt('2026-12-28T10:00'), { titulo: 'Comer pupusas' })).toBeNull();
  });

  it('dice "Falta 1" y, ya armadas, nunca "Faltan 0"', () => {
    expect(texto(gt('2026-12-28T10:00'), { faltan: 1 })).toContain('. Falta 1. ¿Te sumás?');
    const armadas = texto(gt('2026-12-28T10:00'), { faltan: 0 });
    expect(armadas).toContain('¡Ya se armó!');
    expect(armadas).not.toMatch(/Faltan? 0/);
  });

  it('nada de peso, cuerpo ni promesas de salud', () => {
    for (const i of MOMENTOS.find((m) => m.id === 'proposito')!.ideas) {
      expect(texto(gt('2026-12-28T10:00'), { titulo: i.titulo }), i.id).not.toMatch(/peso|kilo|cuerpo|salud|dieta/i);
    }
  });
});

describe('esQuincena', () => {
  const quincena = (fecha: string) => esQuincena(diaEnGuatemala(gt(`${fecha}T12:00`)));

  it('el 15 y los dos días que le siguen', () => {
    expect(['2027-01-15', '2027-01-16', '2027-01-17'].map(quincena)).toEqual([true, true, true]);
    expect(quincena('2027-01-14')).toBe(false);
    expect(quincena('2027-01-18')).toBe(false);
  });

  it('el último día del mes (aunque sea 28 o 30) y los dos que le siguen', () => {
    expect(['2027-02-28', '2027-03-01', '2027-03-02'].map(quincena)).toEqual([true, true, true]);
    expect(quincena('2027-04-30')).toBe(true);
    expect(quincena('2027-04-29')).toBe(false);
    expect(quincena('2027-03-03')).toBe(false);
  });
});

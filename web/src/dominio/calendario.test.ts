import { describe, expect, it } from 'vitest';
import { armarCalendario, armarIcs, claveDeLaRuta, doblarLinea, enlaceWebcal, escaparTextoIcs, horaLocalIcs, mostrarTodoEnCalendario, nombreArchivoIcs, puedeGuardarEnCalendario } from './calendario';
import type { EventoParaReglas } from './eventos';

const ahora = new Date('2026-11-20T12:00:00Z');
const inicia = new Date('2026-11-22T00:30:00Z'); // sábado 21 a las 18:30 en Guatemala

function ganas(inscritos: number, extra: Partial<EventoParaReglas> = {}): EventoParaReglas {
  return {
    modalidad: 'presencial', iniciaEn: inicia, duracionMin: 120, cierraEn: new Date('2026-11-21T00:30:00Z'),
    minimo: 5, maximo: null, cancelado: false, inscritos, ...extra,
  };
}

describe('Guardar en mi calendario', () => {
  it('solo quien está apuntada y cuando ya se armó', () => {
    expect(puedeGuardarEnCalendario(ganas(5), true, ahora)).toBe(true);
    expect(puedeGuardarEnCalendario(ganas(3), true, ahora)).toBe(false); // le faltan 2
    expect(puedeGuardarEnCalendario(ganas(5), false, ahora)).toBe(false);
  });

  it('ni canceladas ni ya terminadas', () => {
    expect(puedeGuardarEnCalendario(ganas(5, { cancelado: true }), true, ahora)).toBe(false);
    expect(puedeGuardarEnCalendario(ganas(5), true, new Date('2026-11-23T00:00:00Z'))).toBe(false);
  });

  it('la hora va en hora de Guatemala (UTC−6)', () => {
    expect(horaLocalIcs(inicia)).toBe('20261121T183000');
  });

  it('escapa comas, punto y coma y saltos de línea', () => {
    expect(escaparTextoIcs('Café, ajedrez; y\nmás')).toBe('Café\\, ajedrez\\; y\\nmás');
  });

  it('dobla las líneas largas sin pasar de 75 bytes', () => {
    const doblada = doblarLinea(`DESCRIPTION:${'á'.repeat(100)}`);
    const lineas = doblada.split('\r\n');
    expect(lineas.length).toBeGreaterThan(1);
    for (const l of lineas) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
    expect(lineas.slice(1).every((l) => l.startsWith(' '))).toBe(true);
  });

  it('el .ics trae qué, cuándo, dónde, el aviso de 2 h y el enlace; nada privado', () => {
    const ics = armarIcs(
      { id: '0b5f0a1e-1111-4222-8333-444455556666', titulo: 'Café y ajedrez', modalidad: 'presencial', iniciaEn: inicia, duracionMin: 120, minimo: 5 },
      { nombre: 'Lugar de prueba', direccion: '6a avenida, zona 1' },
      'https://dora.test/eventos/0b5f0a1e-1111-4222-8333-444455556666',
      ahora,
    );
    const plano = ics.replace(/\r\n /g, '');
    expect(plano).toContain('BEGIN:VCALENDAR');
    expect(plano).toContain('UID:0b5f0a1e-1111-4222-8333-444455556666@dora');
    expect(plano).toContain('SUMMARY:Café y ajedrez');
    expect(plano).toContain('DTSTART;TZID=America/Guatemala:20261121T183000');
    expect(plano).toContain('DTEND;TZID=America/Guatemala:20261121T203000');
    expect(plano).toContain('LOCATION:Lugar de prueba\\, 6a avenida\\, zona 1');
    expect(plano).toContain('TRIGGER:-PT2H');
    expect(plano).toContain('DESCRIPTION:Encuentro armado en DORA');
    expect(plano).toContain('https://dora.test/eventos/0b5f0a1e-1111-4222-8333-444455556666');
    expect(ics.endsWith('\r\n')).toBe(true);
    expect(plano).not.toMatch(/Punto de encuentro|seña|Prueba Uno/i);
  });

  it('en virtual dice "Virtual" y nunca el enlace de la reunión', () => {
    const ics = armarIcs({ id: 'abc', titulo: 'Charla', modalidad: 'virtual', iniciaEn: inicia, duracionMin: 60, minimo: 2 }, null, 'https://dora.test/eventos/abc', ahora);
    expect(ics).toContain('LOCATION:Virtual');
    expect(ics).not.toMatch(/meet\.|zoom\./);
  });

  it('la descripción dice cuánto se gasta; las ganas viejas, sin costo, no', () => {
    const evento = { id: 'abc', titulo: 'Charla', modalidad: 'virtual' as const, iniciaEn: inicia, duracionMin: 60, minimo: 2 };
    const plano = (ics: string) => ics.replace(/\r\n /g, '');
    expect(plano(armarIcs({ ...evento, costo: 'poco' }, null, 'https://dora.test/eventos/abc', ahora))).toContain('Cuánto gastás aprox.: Poco · hasta Q50');
    expect(plano(armarIcs(evento, null, 'https://dora.test/eventos/abc', ahora))).not.toContain('Cuánto gastás');
  });

  it('el archivo se llama dora-<id corto>.ics', () => {
    expect(nombreArchivoIcs('0b5f0a1e-1111-4222-8333-444455556666')).toBe('dora-0b5f0a1e.ics');
  });
});

describe('Todo en tu calendario (s39-1)', () => {
  const cafe = { id: '0b5f0a1e-1111-4222-8333-444455556666', titulo: 'Café, ajedrez; y más', modalidad: 'presencial' as const, iniciaEn: inicia, duracionMin: 120, minimo: 5 };
  const charla = { id: '7c1d2e3f-aaaa-4bbb-8ccc-ddddeeeeffff', titulo: 'Charla', modalidad: 'virtual' as const, iniciaEn: new Date('2026-11-25T01:00:00Z'), duracionMin: 60, minimo: 2 };
  const enlace = (id: string) => `https://dora.test/eventos/${id}`;

  function calendario(canceladaLaCharla = false) {
    return armarCalendario([
      { evento: cafe, lugar: { nombre: 'Lugar de prueba', direccion: '6a avenida, zona 1' }, enlace: enlace(cafe.id), cancelado: false },
      { evento: charla, lugar: null, enlace: enlace(charla.id), cancelado: canceladaLaCharla },
    ], ahora).replace(/\r\n /g, '');
  }

  it('un solo VCALENDAR con un VEVENT por encuentro y UID estable', () => {
    const plano = calendario();
    expect(plano.match(/BEGIN:VCALENDAR/g)).toHaveLength(1);
    expect(plano.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(plano).toContain(`UID:${cafe.id}@dora`);
    expect(plano).toContain(`UID:${charla.id}@dora`);
    expect(calendario()).toBe(plano); // mismo contenido cada vez: el teléfono actualiza, no duplica
  });

  it('se llama DORA, va en hora de Guatemala y avisa 1 hora antes', () => {
    const plano = calendario();
    expect(plano).toContain('X-WR-CALNAME:DORA');
    expect(plano).toContain('DTSTART;TZID=America/Guatemala:20261121T183000');
    expect(plano.match(/TRIGGER:-PT1H/g)).toHaveLength(2);
    expect(plano).not.toContain('TRIGGER:-PT2H');
  });

  it('lleva "Confirmá en DORA" con el enlace y escapa el texto', () => {
    const plano = calendario();
    expect(plano).toContain(`DESCRIPTION:Confirmá en DORA: ${enlace(cafe.id)}`);
    expect(plano).toContain('SUMMARY:Café\\, ajedrez\\; y más');
    expect(plano).toContain('LOCATION:Virtual');
  });

  it('si se cayó, STATUS:CANCELLED solo en ese encuentro', () => {
    expect(calendario()).not.toContain('STATUS:CANCELLED');
    const plano = calendario(true);
    expect(plano.match(/STATUS:CANCELLED/g)).toHaveLength(1);
    const charlaVevent = plano.slice(plano.indexOf(`UID:${charla.id}@dora`));
    expect(charlaVevent).toContain('STATUS:CANCELLED');
  });

  it('nada privado: ni seña, ni punto de encuentro, ni gente', () => {
    expect(calendario()).not.toMatch(/Punto de encuentro|seña|ATTENDEE|ORGANIZER/i);
  });

  it('sin encuentros sigue siendo un calendario válido', () => {
    const vacio = armarCalendario([], ahora);
    expect(vacio).toContain('BEGIN:VCALENDAR');
    expect(vacio).not.toContain('BEGIN:VEVENT');
    expect(vacio.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });
});

describe('La clave de calendario en la ruta', () => {
  const clave = 'a1'.repeat(32);

  it('acepta la clave con o sin .ics', () => {
    expect(claveDeLaRuta(clave)).toBe(clave);
    expect(claveDeLaRuta(`${clave}.ics`)).toBe(clave);
  });

  it('rechaza claves cortas, con mayúsculas o con otras letras', () => {
    expect(claveDeLaRuta('a1b2.ics')).toBeNull();
    expect(claveDeLaRuta(clave.toUpperCase())).toBeNull();
    expect(claveDeLaRuta(`${clave.slice(1)}z`)).toBeNull();
    expect(claveDeLaRuta(`${clave}.ics.ics`)).toBeNull();
  });
});

describe('Todo en tu calendario (renglón en Mi semana)', () => {
  it('no aparece con 0 o 1 "Yo también"', () => {
    expect(mostrarTodoEnCalendario({ yoTambien: 0, esAdulta: true })).toBe(false);
    expect(mostrarTodoEnCalendario({ yoTambien: 1, esAdulta: true })).toBe(false);
  });

  it('aparece a una cuenta 18+ desde su 2.º "Yo también"', () => {
    expect(mostrarTodoEnCalendario({ yoTambien: 2, esAdulta: true })).toBe(true);
    expect(mostrarTodoEnCalendario({ yoTambien: 9, esAdulta: true })).toBe(true);
  });

  it('nunca a un estudiante, aunque tenga muchos', () => {
    expect(mostrarTodoEnCalendario({ yoTambien: 9, esAdulta: false })).toBe(false);
  });

  it('el enlace para suscribirse empieza con webcal://', () => {
    expect(enlaceWebcal('https://dora.gt/calendario/abc.ics')).toBe('webcal://dora.gt/calendario/abc.ics');
    expect(enlaceWebcal('http://localhost:3000/calendario/abc.ics')).toBe('webcal://localhost:3000/calendario/abc.ics');
  });
});

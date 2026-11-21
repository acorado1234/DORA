import { describe, expect, it } from 'vitest';
import { armarIcs, doblarLinea, escaparTextoIcs, horaLocalIcs, nombreArchivoIcs, puedeGuardarEnCalendario } from './calendario';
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

  it('el archivo se llama dora-<id corto>.ics', () => {
    expect(nombreArchivoIcs('0b5f0a1e-1111-4222-8333-444455556666')).toBe('dora-0b5f0a1e.ics');
  });
});

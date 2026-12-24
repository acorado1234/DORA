/** PRUEBA · "Seguí mi encuentro": la página muestra lo justo, nunca ubicación, otras personas, seña ni punto de encuentro. */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Seguimiento } from '@/datos/seguimientos';
import { TEXTO_ENLACE_INACTIVO, TEXTO_NO_ES_EMERGENCIA, TEXTO_TODAVIA_NO_EN_CASA } from '@/dominio/seguimiento';
import { PantallaDeSeguimiento } from './PantallaDeSeguimiento';

const BASE: Seguimiento = {
  nombre: 'Prueba U.', titulo: 'Caminata de prueba', lugar: 'Parque de prueba', direccion: 'Avenida 3-20, Zona 1',
  iniciaEn: new Date('2027-01-09T10:00:00-06:00'), terminaEn: new Date('2027-01-09T12:00:00-06:00'),
  estado: 'no_llego', hora: null,
};
const dibujar = (s: Seguimiento | null) => renderToStaticMarkup(PantallaDeSeguimiento({ seguimiento: s }));

describe('la página del enlace', () => {
  it('muestra quién, qué, el lugar público, la hora y el estado', () => {
    const html = dibujar(BASE);
    for (const texto of ['Prueba U. te compartió su encuentro', 'Caminata de prueba', 'Parque de prueba, Avenida 3-20, Zona 1', 'de 10:00 a 12:00', 'Todavía no llegó'])
      expect(html).toContain(texto);
    expect(html).toContain(TEXTO_TODAVIA_NO_EN_CASA);
    expect(html).toContain(TEXTO_NO_ES_EMERGENCIA);
    expect(html).toContain('href="tel:110"');
  });

  it('llegó: dice a qué hora y que todavía no confirmó que está en casa', () => {
    const html = dibujar({ ...BASE, estado: 'llego', hora: new Date('2027-01-09T10:05:00-06:00') });
    expect(html).toContain('Llegó a las 10:05');
    expect(html).toContain(TEXTO_TODAVIA_NO_EN_CASA);
  });

  it('en casa: ya no pide escribirle', () => {
    const html = dibujar({ ...BASE, estado: 'en_casa', hora: new Date('2027-01-09T13:20:00-06:00') });
    expect(html).toContain('Dijo que ya está en casa a las 13:20');
    expect(html).not.toContain(TEXTO_TODAVIA_NO_EN_CASA);
  });

  it('nunca muestra ubicación, otras personas, seña ni punto de encuentro', () => {
    const html = dibujar(BASE).toLowerCase();
    for (const prohibido of ['ubicación', 'mapa', 'seña', 'punto de encuentro', 'quiénes van', 'van ', 'latitud', 'google.com/maps'])
      expect(html).not.toContain(prohibido);
  });

  it('sin seguimiento (inventado, revocado o vencido): dice que ya no está activo y nada más', () => {
    const html = dibujar(null);
    expect(html).toContain(TEXTO_ENLACE_INACTIVO);
    expect(html).not.toContain('Caminata');
    expect(html).not.toContain('Todavía no llegó');
  });
});

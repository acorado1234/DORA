import { describe, expect, it } from 'vitest';
import { datosParaCompartir, debeIrAWhatsApp, enlaceDeRespaldo, formaDeCompartir } from './compartir';

describe('compartir nativo', () => {
  it('separa el enlace del final y quita los dos puntos que lo anunciaban', () => {
    expect(datosParaCompartir('Mirá Ajedrez en DORA: https://dora.gt/comunidades/ajedrez')).toEqual({
      title: 'DORA', text: 'Mirá Ajedrez en DORA', url: 'https://dora.gt/comunidades/ajedrez',
    });
  });

  it('sin enlace al final, el texto va entero y sin url', () => {
    expect(datosParaCompartir('Fuimos 6 a «Café y ajedrez». ')).toEqual({ title: 'DORA', text: 'Fuimos 6 a «Café y ajedrez».' });
  });

  it('el título es siempre "DORA", sin lema', () => {
    expect(datosParaCompartir('Hola https://dora.gt/e/1').title).toBe('DORA');
  });

  it('un enlace en medio del texto se queda donde está', () => {
    const texto = 'Mirá https://dora.gt/a y traé a alguien';
    expect(datosParaCompartir(texto)).toEqual({ title: 'DORA', text: texto });
  });

  it('con hoja del teléfono usa la nativa; sin ella, WhatsApp', () => {
    expect(formaDeCompartir(true)).toBe('nativo');
    expect(formaDeCompartir(false)).toBe('whatsapp');
  });

  it('cerrar la hoja no abre WhatsApp; otro error, sí', () => {
    expect(debeIrAWhatsApp('AbortError')).toBe(false);
    expect(debeIrAWhatsApp('NotAllowedError')).toBe(true);
  });

  it('el respaldo lleva el texto entero, con su enlace, a WhatsApp', () => {
    expect(enlaceDeRespaldo('Sumate https://dora.gt/x')).toBe(`https://wa.me/?text=${encodeURIComponent('Sumate https://dora.gt/x')}`);
  });
});

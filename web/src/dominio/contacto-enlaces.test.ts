import { describe, expect, it } from 'vitest';
import { avisoEnEnlace, avisoEnTexto, MENSAJE_CONTACTO } from './contacto';
import { ENLACE_MAX, esEnlaceValido } from './enlaces';

// "Aquí nadie ve tu número" y "sin mensajes privados" (docs/SEGURIDAD.md) dependen de estas
// tres reglas: lo que frena al publicar un texto, lo que frena al pegar un enlace y qué
// enlace se acepta. Antes solo se probaban de rebote, a través de eventos y publicaciones.

describe('avisoEnTexto: un chat o un grupo escrito en el texto frena la publicación', () => {
  it('un grupo de WhatsApp, Telegram o Discord frena con el mensaje de grupo', () => {
    for (const texto of [
      'Únanse: chat.whatsapp.com/AbC123',
      'El canal: https://whatsapp.com/channel/0029Va',
      'Escríbannos en t.me/caminatas_gt',
      'Pasen al server discord.gg/abc',
      'discord.com/invite/xyz',
    ]) {
      expect(avisoEnTexto(texto)).toBe(MENSAJE_CONTACTO.grupo);
    }
  });

  it('un chat directo (wa.me) frena con el mensaje del número, aunque venga en mayúsculas', () => {
    expect(avisoEnTexto('Escribime a wa.me/50255551234')).toBe(MENSAJE_CONTACTO.telefono);
    expect(avisoEnTexto('WA.ME/50255551234')).toBe(MENSAJE_CONTACTO.telefono);
    expect(avisoEnTexto('api.whatsapp.com/send?phone=50255551234')).toBe(MENSAJE_CONTACTO.telefono);
  });

  it('un número suelto no frena: se oculta al publicar (eso lo prueba ocultarNumeros)', () => {
    expect(avisoEnTexto('Llamame al 5555 1234')).toBeNull();
  });

  it('texto común, Instagram o palabras parecidas no frenan', () => {
    expect(avisoEnTexto('Nos vemos el sábado en la biblioteca')).toBeNull();
    expect(avisoEnTexto('Fotos en instagram.com/caminatas')).toBeNull();
    expect(avisoEnTexto('Mi portafolio: art.me/ana')).toBeNull();
  });
});

describe('avisoEnEnlace: el enlace que se pega en un evento o en el muro', () => {
  it('un enlace a grupo o a chat directo trae su mensaje amable, nunca un "no" pelado', () => {
    expect(avisoEnEnlace('https://chat.whatsapp.com/AbC123')).toBe(MENSAJE_CONTACTO.grupo);
    expect(avisoEnEnlace('https://wa.me/50255551234')).toBe(MENSAJE_CONTACTO.telefono);
    expect(MENSAJE_CONTACTO.grupo).toContain('Aquí nadie ve tu número');
    expect(MENSAJE_CONTACTO.telefono).toContain('Aquí nadie ve tu número');
  });

  it('un enlace a contenido pasa', () => {
    expect(avisoEnEnlace('https://youtube.com/watch?v=1')).toBeNull();
    expect(avisoEnEnlace('https://www.instagram.com/caminatas')).toBeNull();
  });
});

describe('esEnlaceValido: solo https a un sitio de verdad y de largo razonable', () => {
  it('acepta un enlace https normal', () => {
    expect(esEnlaceValido('https://youtube.com/watch?v=1')).toBe(true);
  });

  it('rechaza http, otros esquemas y lo que no es un enlace', () => {
    expect(esEnlaceValido('http://ejemplo.com')).toBe(false);
    expect(esEnlaceValido('javascript:alert(1)')).toBe(false);
    expect(esEnlaceValido('ftp://ejemplo.com')).toBe(false);
    expect(esEnlaceValido('hola')).toBe(false);
    expect(esEnlaceValido('')).toBe(false);
  });

  it('rechaza un sitio sin punto (localhost o una máquina interna)', () => {
    expect(esEnlaceValido('https://localhost/algo')).toBe(false);
  });

  it(`rechaza un enlace de más de ${ENLACE_MAX} caracteres`, () => {
    const base = 'https://ejemplo.com/';
    expect(esEnlaceValido(base + 'a'.repeat(ENLACE_MAX - base.length))).toBe(true);
    expect(esEnlaceValido(base + 'a'.repeat(ENLACE_MAX - base.length + 1))).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { opcionesCookieDeUnaHora } from './acceso';
import { esRolValido } from './catalogos';
import { avisoEnEnlace, avisoEnTexto } from './contacto';
import { ENLACE_MAX, esEnlaceValido } from './enlaces';
import { nombreDeLlegada } from './llegadas';

/*
 * Reglas de cuidado que ya estaban en uso pero sin prueba propia.
 * Si alguna se afloja sin querer, aquí se nota antes de llegar a la gente.
 */

describe('Enlaces: solo https y con dominio de verdad', () => {
  it('acepta un enlace https normal', () => {
    expect(esEnlaceValido('https://youtube.com/watch?v=1')).toBe(true);
  });

  it('rechaza lo que no es https', () => {
    expect(esEnlaceValido('http://ejemplo.com')).toBe(false);
    expect(esEnlaceValido('javascript:alert(1)')).toBe(false);
    expect(esEnlaceValido('ftp://ejemplo.com/archivo')).toBe(false);
  });

  it('rechaza lo que no parece un sitio', () => {
    expect(esEnlaceValido('https://localhost')).toBe(false);
    expect(esEnlaceValido('no es un enlace')).toBe(false);
    expect(esEnlaceValido('')).toBe(false);
  });

  it('rechaza un enlace más largo que el tope', () => {
    const largo = `https://ejemplo.com/${'a'.repeat(ENLACE_MAX)}`;
    expect(esEnlaceValido(largo)).toBe(false);
  });
});

describe('Aquí nadie ve tu número: chats y grupos frenan', () => {
  it('un grupo de WhatsApp o Telegram en el texto frena con el mensaje del muro', () => {
    expect(avisoEnTexto('unite: chat.whatsapp.com/AbC123')).toMatch(/el muro es solo de ustedes/);
    expect(avisoEnTexto('canal t.me/fiestasgt')).toMatch(/en un grupo de chat todos lo ven/);
  });

  it('un chat directo (wa.me) frena con el mensaje del número', () => {
    expect(avisoEnEnlace('https://wa.me/50255551234')).toMatch(/Quitalo y seguí la plática aquí en DORA/);
  });

  it('Instagram y contenido sí pasan', () => {
    expect(avisoEnEnlace('https://instagram.com/doragt')).toBeNull();
    expect(avisoEnEnlace('https://youtube.com/watch?v=1')).toBeNull();
    expect(avisoEnTexto('nos vemos el sábado en la biblioteca')).toBeNull();
  });

  it('un número suelto no frena al publicar: se oculta', () => {
    expect(avisoEnTexto('escribime al 5555-1234')).toBeNull();
  });
});

describe('Quién sos: solo los roles del catálogo', () => {
  it('rechaza lo que no está en la lista', () => {
    expect(esRolValido('')).toBe(false);
    expect(esRolValido('admin')).toBe(false);
  });
});

describe('Llegadas: nombre con inicial, nunca el apellido completo', () => {
  it('muestra la marca solo si el teléfono confirmó la llegada', () => {
    expect(nombreDeLlegada('Ana María Pérez', true)).toBe('Ana P. ✓');
    expect(nombreDeLlegada('Ana María Pérez', false)).toBe('Ana P.');
  });
});

describe('La cookie de adónde volver', () => {
  it('no la puede leer el navegador y dura una hora', () => {
    const opciones = opcionesCookieDeUnaHora(false);
    expect(opciones.httpOnly).toBe(true);
    expect(opciones.sameSite).toBe('lax');
    expect(opciones.maxAge).toBe(3600);
  });

  it('en producción viaja solo por https', () => {
    expect(opcionesCookieDeUnaHora(true).secure).toBe(true);
    expect(opcionesCookieDeUnaHora(false).secure).toBe(false);
  });
});

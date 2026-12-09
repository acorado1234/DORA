import { describe, expect, it } from 'vitest';
import { errorEnLoQueHaceFalta, HACE_FALTA_MAX, prepararLoQueHaceFalta } from './hace-falta';

describe('Yo lo llevo: qué hace falta', () => {
  it('vacío está bien: no hace falta nada', () => {
    expect(errorEnLoQueHaceFalta('   ')).toBeNull();
    expect(prepararLoQueHaceFalta('   ')).toBeNull();
  });

  it('una cosa corta está bien y se guarda sin espacios de más', () => {
    expect(errorEnLoQueHaceFalta('balón')).toBeNull();
    expect(prepararLoQueHaceFalta('  tablero   de ajedrez ')).toBe('tablero de ajedrez');
  });

  it(`más de ${HACE_FALTA_MAX} letras no cabe`, () => {
    expect(errorEnLoQueHaceFalta('a'.repeat(HACE_FALTA_MAX))).toBeNull();
    expect(errorEnLoQueHaceFalta('a'.repeat(HACE_FALTA_MAX + 1))).toMatch(/Máximo/);
  });

  it('sin números, para que no se cuele un teléfono', () => {
    expect(errorEnLoQueHaceFalta('5 conos')).toMatch(/Sin números/);
    expect(errorEnLoQueHaceFalta('5555 5555')).toMatch(/Sin números/);
  });

  it('sin enlaces ni chats', () => {
    expect(errorEnLoQueHaceFalta('chat.whatsapp.com/x')).not.toBeNull();
    expect(errorEnLoQueHaceFalta('mirá www.algo')).toMatch(/Sin enlaces/);
    expect(errorEnLoQueHaceFalta('algo@correo')).toMatch(/Sin enlaces/);
  });
});

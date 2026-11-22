import { describe, expect, test } from 'vitest';
import { armarGaleria, fechaEnGuatemala, nombreDePantalla } from './galeria-capturas.mjs';

describe('galería de capturas', () => {
  test('el nombre de la pantalla sale del archivo, sin número ni "ensayo-"', () => {
    expect(nombreDePantalla('01-ensayo-comunidad-sin-cuenta.png')).toBe('Comunidad sin cuenta');
    expect(nombreDePantalla('12-perfil.png')).toBe('Perfil');
  });

  test('la fecha va en hora de Guatemala', () => {
    expect(fechaEnGuatemala(new Date('2026-11-22T02:59:00Z'))).toMatch(/^21 nov.? 2026, 20:59$/);
  });

  test('el orden es por número, aunque pasen de 99', () => {
    const readme = armarGaleria({ archivos: ['100-ensayo-instalar.png', '98-ensayo-comunidad-sin-cuenta.png', '99-ensayo-perfil.png'], commit: 'abc1234', repo: 'r/r', fecha: 'hoy' });
    expect(readme).toContain('### 1. Comunidad sin cuenta');
    expect(readme).toContain('### 3. Instalar');
  });

  test('las pantallas salen en orden, a 390 px, con el commit marcado para no repetir', () => {
    const readme = armarGaleria({
      archivos: ['02-ensayo-perfil.png', 'notas.txt', '01-ensayo-comunidad-sin-cuenta.png'],
      commit: 'abcdef1234567890', repo: 'acorado1234/DORA', fecha: '21 nov 2026, 20:59',
    });
    expect(readme.indexOf('1. Comunidad sin cuenta')).toBeLessThan(readme.indexOf('2. Perfil'));
    expect(readme).toContain('<img src="pantallas/01-ensayo-comunidad-sin-cuenta.png" width="390"');
    expect(readme).not.toContain('notas.txt');
    expect(readme).toContain('[abcdef1](https://github.com/acorado1234/DORA/commit/abcdef1234567890)');
    expect(readme).toContain('<!-- commit:abcdef1234567890 -->');
  });
});

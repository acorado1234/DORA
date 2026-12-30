import { describe, expect, it } from 'vitest';
import { TITULO_EVENTO_MAX } from './eventos';
import { puedeUsarPlantillaDePromo, TEXTOS_PROMO, tituloDeReencuentro } from './reencuentro-de-promo';

describe('Reencuentro de promo: quién ve la plantilla', () => {
  it('una persona adulta en una comunidad abierta, sí', () => {
    expect(puedeUsarPlantillaDePromo({ esAdulto: true, tipoDeComunidad: 'abierta' })).toBe(true);
  });
  it('una cuenta de estudiante, nunca', () => {
    expect(puedeUsarPlantillaDePromo({ esAdulto: false, tipoDeComunidad: 'abierta' })).toBe(false);
    expect(puedeUsarPlantillaDePromo({ esAdulto: false, tipoDeComunidad: 'institucion' })).toBe(false);
  });
  it('dentro de una comunidad de institución, nunca (ni para adultos)', () => {
    expect(puedeUsarPlantillaDePromo({ esAdulto: true, tipoDeComunidad: 'institucion' })).toBe(false);
  });
});

describe('Reencuentro de promo: el título', () => {
  it('arma "Reencuentro promo 2014 · Colegio X"', () => {
    expect(tituloDeReencuentro('Promo 2014', 'Colegio X')).toBe('Reencuentro promo 2014 · Colegio X');
  });
  it('no repite la palabra promo y limpia espacios', () => {
    expect(tituloDeReencuentro('  promoción   2014 ', '  Colegio   X  ')).toBe('Reencuentro promo 2014 · Colegio X');
    expect(tituloDeReencuentro('2014', 'Colegio X')).toBe('Reencuentro promo 2014 · Colegio X');
  });
  it('sin colegio, solo la promo; sin promo, nada', () => {
    expect(tituloDeReencuentro('2014', '   ')).toBe('Reencuentro promo 2014');
    expect(tituloDeReencuentro('  ', 'Colegio X')).toBeNull();
    expect(tituloDeReencuentro('Promo', 'Colegio X')).toBeNull();
  });
  it('nunca pasa del largo del título', () => {
    const titulo = tituloDeReencuentro('2014'.repeat(30), 'Colegio '.repeat(30));
    expect(titulo!.length).toBeLessThanOrEqual(TITULO_EVENTO_MAX);
  });
  it('los textos no sugieren bares, tragos ni alcohol', () => {
    const todo = Object.values(TEXTOS_PROMO).join(' ').toLowerCase();
    for (const palabra of ['bar', 'trago', 'alcohol', 'cerveza', 'chela', 'guaro']) expect(todo).not.toMatch(new RegExp(`\\b${palabra}`));
  });
});

/** PRUEBA · TU CIELO (s18-1): brillo, título, líneas solo con 2+ en común y un cielo que no es ranking. */
import { describe, expect, it } from 'vitest';
import {
  armarCielo, brilloDe, estrellasDeGuatemala, notaDelCielo, ordenarDepartamentos, posicionDeEstrella, textoDelBrillo, textoDelCieloDeGuatemala, textoDePersonas, tituloDelCielo,
} from './cielo';

const c = (id: string, nombre: string, llegaronEstaSemana = 0) => ({ id, nombre, llegaronEstaSemana });

describe('Tu cielo (s18-1)', () => {
  it('el brillo sale de las llegadas de la semana: 0 tenue, 1 a 4 media, 5 o más viva', () => {
    expect([0, 1, 4, 5, 30].map(brilloDe)).toEqual(['tenue', 'media', 'media', 'viva', 'viva']);
    expect(brilloDe(-1)).toBe('tenue');
  });

  it('con 0 o 1 comunidad dice "Tus primeras estrellas"', () => {
    expect(tituloDelCielo(0)).toBe('Tus primeras estrellas');
    expect(tituloDelCielo(1)).toBe('Tus primeras estrellas');
    expect(tituloDelCielo(2)).toBe('Tu cielo');
    expect(armarCielo([], []).pocas).toBe(true);
    expect(armarCielo([c('a', 'Ajedrez')], []).pocas).toBe(true);
  });

  it('las líneas exigen 2 o más en común, salen una vez por par y solo entre estrellas del cielo', () => {
    const cielo = armarCielo([c('a', 'Ajedrez'), c('b', 'Bici'), c('d', 'Dibujo')], [
      { a: 'a', b: 'b', enComun: 2 }, { a: 'b', b: 'a', enComun: 3 },
      { a: 'a', b: 'd', enComun: 1 }, { a: 'a', b: 'x', enComun: 9 }, { a: 'd', b: 'd', enComun: 5 },
    ]);
    expect(cielo.lineas).toEqual([{ desde: 'a', hasta: 'b' }]);
  });

  it('ordena por nombre, no por brillo, y nada lleva datos de personas', () => {
    const cielo = armarCielo([c('z', 'Zumba', 12), c('a', 'Ajedrez', 0)], []);
    expect(cielo.estrellas.map((e) => e.nombre)).toEqual(['Ajedrez', 'Zumba']);
    expect(Object.keys(cielo.estrellas[0]).sort()).toEqual(['brillo', 'id', 'nombre', 'x', 'y']);
  });

  it('cada estrella cae dentro del cielo y siempre en el mismo lugar', () => {
    for (let total = 1; total <= 24; total++) {
      for (let i = 0; i < total; i++) {
        const { x, y } = posicionDeEstrella(i, total);
        expect(x).toBeGreaterThanOrEqual(5); expect(x).toBeLessThanOrEqual(95);
        expect(y).toBeGreaterThanOrEqual(5); expect(y).toBeLessThanOrEqual(95);
      }
    }
    expect(posicionDeEstrella(3, 7)).toEqual(posicionDeEstrella(3, 7));
    expect(posicionDeEstrella(0, 1)).toEqual({ x: 50, y: 50 });
  });

  it('cada estrella dice cómo está con palabras, sin cifras ni comparaciones', () => {
    const textos = (['tenue', 'media', 'viva'] as const).map(textoDelBrillo);
    expect(textos).toEqual(['tranquila esta semana', 'se movió esta semana', 'brilla esta semana']);
    for (const t of textos) expect(t).not.toMatch(/\d|más que|puesto|ranking/i);
  });

  it('la nota invita a sumar una estrella cuando hay pocas y explica la luz cuando hay más', () => {
    expect(notaDelCielo(true)).toMatch(/estrella nueva/);
    expect(notaDelCielo(false)).toMatch(/gente en común/);
    for (const t of [notaDelCielo(true), notaDelCielo(false)]) expect(t).not.toMatch(/libera tu potencial/i);
  });
});

describe('Cielo de Guatemala (s18-2a)', () => {
  it('con null o menos de 5 dice "Las primeras estrellas", nunca un 0', () => {
    expect(textoDelCieloDeGuatemala(null)).toBe('Las primeras estrellas de Guatemala');
    expect(textoDelCieloDeGuatemala(0)).toBe('Las primeras estrellas de Guatemala');
    expect(textoDelCieloDeGuatemala(4)).toBe('Las primeras estrellas de Guatemala');
  });

  it('con número dice cuántas personas se movieron, con coma de miles', () => {
    expect(textoDelCieloDeGuatemala(5)).toBe('Esta semana se movieron 5 personas en Guatemala');
    expect(textoDelCieloDeGuatemala(1240)).toBe('Esta semana se movieron 1,240 personas en Guatemala');
  });

  it('ordena por nombre y no por cifra, sin cambiar la lista original', () => {
    const lista = [
      { departamento: 'Sacatepéquez', comunidades: 3, personas: 40 },
      { departamento: 'Alta Verapaz', comunidades: 1, personas: 5 },
      { departamento: 'Guatemala', comunidades: 9, personas: 120 },
    ];
    expect(ordenarDepartamentos(lista).map((d) => d.departamento)).toEqual(['Alta Verapaz', 'Guatemala', 'Sacatepéquez']);
    expect(lista[0].departamento).toBe('Sacatepéquez');
  });
});

describe('Estrellas del cielo de Guatemala (s18-2b)', () => {
  const d = (departamento: string, personas: number) => ({ departamento, comunidades: 1, personas });

  it('dice la cifra en palabras, con miles de Guatemala', () => {
    expect(textoDePersonas(1)).toBe('1 persona');
    expect(textoDePersonas(7)).toBe('7 personas');
    expect(textoDePersonas(1240)).toBe(`${(1240).toLocaleString('es-GT')} personas`);
  });

  it('ordena por nombre y no por cifra, con posiciones fijas dentro del cielo', () => {
    const lista = [d('Sololá', 40), d('Alta Verapaz', 5), d('Guatemala', 900)];
    const estrellas = estrellasDeGuatemala(lista);
    expect(estrellas.map((e) => e.departamento)).toEqual(['Alta Verapaz', 'Guatemala', 'Sololá']);
    expect(estrellasDeGuatemala(lista)).toEqual(estrellas);
    for (const e of estrellas) {
      expect(e.x).toBeGreaterThanOrEqual(0); expect(e.x).toBeLessThanOrEqual(100);
      expect(e.y).toBeGreaterThanOrEqual(0); expect(e.y).toBeLessThanOrEqual(100);
    }
    expect(lista[0].departamento).toBe('Sololá');
  });

  it('sin departamentos no hay estrellas; con uno, va al centro', () => {
    expect(estrellasDeGuatemala([])).toEqual([]);
    expect(estrellasDeGuatemala([d('Petén', 6)])[0]).toMatchObject({ x: 50, y: 50, texto: '6 personas' });
  });
});

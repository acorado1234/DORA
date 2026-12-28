import { describe, expect, it } from 'vitest';
import {
  esCodigoDelLugar, esRespuestaDelLugar, lugaresAlternativos, MAXIMO_DE_ALTERNATIVAS, rutaDelLugar, textoConEnlaceDelLugar, textoDelLugar,
  textoYaRespondio, tocaProbarOtroLugar, type LugarDelCatalogo,
} from './lugar-responde';

const lugar = (id: string, zona: string | null, activo = true): LugarDelCatalogo => ({ id, nombre: `Lugar ${id}`, zona, activo });

describe('textoDelLugar', () => {
  it('"Los esperamos" dice solo lo que pasó', () => {
    expect(textoDelLugar('los_esperamos')).toBe('El lugar respondió: los esperan');
  });
  it('"Hoy no" lo dice sin cancelar nada; sin respuesta, nada', () => {
    expect(textoDelLugar('hoy_no')).toBe('El lugar respondió que hoy no puede');
    expect(textoDelLugar(null)).toBeNull();
    expect(textoDelLugar('otra')).toBeNull();
  });
  it('nunca promete de más', () => {
    for (const r of ['los_esperamos', 'hoy_no']) expect(textoDelLugar(r)).not.toMatch(/respalda|aliado|verificad/i);
  });
});

describe('esRespuestaDelLugar', () => {
  it('solo las dos respuestas que acepta la base', () => {
    expect(esRespuestaDelLugar('los_esperamos')).toBe(true);
    expect(esRespuestaDelLugar('hoy_no')).toBe(true);
    expect(esRespuestaDelLugar('si')).toBe(false);
    expect(esRespuestaDelLugar(null)).toBe(false);
  });
});

describe('lugaresAlternativos', () => {
  const catalogo = [lugar('d', 'Zona 10'), lugar('a', 'zona 10 '), lugar('b', 'Zona 10'), lugar('c', 'Zona 10'), lugar('x', 'Zona 1'), lugar('apagado', 'Zona 10', false)];

  it('hasta 3 activos de la misma zona, sin el que dijo que no', () => {
    const ids = lugaresAlternativos('Zona 10', catalogo, 'd').map((l) => l.id);
    expect(ids).toEqual(['a', 'b', 'c']);
    expect(ids).toHaveLength(MAXIMO_DE_ALTERNATIVAS);
  });
  it('nunca uno apagado ni de otra zona', () => {
    const ids = lugaresAlternativos('Zona 10', catalogo).map((l) => l.id);
    expect(ids).not.toContain('apagado');
    expect(ids).not.toContain('x');
  });
  it('zona sin lugares o sin zona: lista vacía', () => {
    expect(lugaresAlternativos('Antigua', catalogo)).toEqual([]);
    expect(lugaresAlternativos(null, catalogo)).toEqual([]);
    expect(lugaresAlternativos('Zona 1', catalogo, 'x')).toEqual([]);
  });
});

describe('La página del lugar (s25-2)', () => {
  const codigo = 'a'.repeat(64);
  it('solo acepta códigos de 64 hexadecimales', () => {
    expect(esCodigoDelLugar(codigo)).toBe(true);
    expect(esCodigoDelLugar('A'.repeat(64))).toBe(false);
    expect(esCodigoDelLugar('a'.repeat(63))).toBe(false);
    expect(esCodigoDelLugar('../admin')).toBe(false);
  });
  it('el enlace va al final del mensaje; sin enlace queda el de siempre', () => {
    expect(rutaDelLugar(codigo)).toBe(`/lugar/${codigo}`);
    expect(textoConEnlaceDelLugar('Hola.', 'https://dora/lugar/x')).toBe('Hola. Para confirmar con un toque: https://dora/lugar/x');
    expect(textoConEnlaceDelLugar('Hola.', null)).toBe('Hola.');
  });
  it('agradece según lo que respondió el lugar', () => {
    expect(textoYaRespondio('los_esperamos')).toMatch(/los esperan/);
    expect(textoYaRespondio('hoy_no')).toMatch(/hoy no pueden/);
  });
  it('"Probemos otro lugar" solo para quien organiza y solo con "Hoy no podemos"', () => {
    expect(tocaProbarOtroLugar('hoy_no', true)).toBe(true);
    expect(tocaProbarOtroLugar('hoy_no', false)).toBe(false);
    expect(tocaProbarOtroLugar('los_esperamos', true)).toBe(false);
    expect(tocaProbarOtroLugar(null, true)).toBe(false);
  });
});

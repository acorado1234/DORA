import { describe, expect, it } from 'vitest';
import { esRespuestaDelLugar, lugaresAlternativos, MAXIMO_DE_ALTERNATIVAS, textoDelLugar, type LugarDelCatalogo } from './lugar-responde';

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

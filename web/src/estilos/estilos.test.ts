/**
 * COLORES EN UN SOLO LUGAR (CLAUDE.md, "Orden"): los colores viven en tokens.css y el resto los usa con var(--…).
 * Si alguien escribe un color a mano en un .module.css, una página o un componente, esta prueba falla y dice dónde.
 * Excepciones a propósito: tema.ts (el color del teléfono, vigilado en dominio.test.ts) y los catálogos de dominio/.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const SRC = new URL('../', import.meta.url);
/**
 * Hojas que todavía traen colores a mano (brillos y halos). Se pasan a tokens.css de a una, en su propia rama;
 * cuando una queda limpia, la prueba de abajo pide sacarla de esta lista.
 */
const HOJAS_PENDIENTES = [
  'componentes/comunidades/comunidades.module.css',
  'componentes/eventos/eventos.module.css',
  'componentes/formularios/formularios.module.css',
  'componentes/marca/marca.module.css',
  'componentes/navegacion/navegacion.module.css',
  'componentes/ui/ui.module.css',
];

const COLOR_A_MANO = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/gi;

function sinComentarios(codigo: string): string {
  return codigo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

function archivosDe(carpeta: string, extensiones: RegExp): string[] {
  return readdirSync(new URL(carpeta, SRC), { recursive: true, encoding: 'utf8' })
    .filter((ruta) => extensiones.test(ruta) && !ruta.includes('.test.'))
    .map((ruta) => `${carpeta}${ruta}`);
}

/** Qué colores escritos a mano trae un archivo (vacío si usa solo tokens). */
function coloresAMano(codigo: string): string[] {
  return sinComentarios(codigo).match(COLOR_A_MANO) ?? [];
}

function coloresFueraDeTokens(rutas: string[]): string[] {
  return rutas.flatMap((ruta) =>
    coloresAMano(readFileSync(new URL(ruta, SRC), 'utf8')).map((color) => `${ruta}: ${color}`),
  );
}

describe('colores solo en tokens.css', () => {
  it('reconoce un color escrito a mano y deja pasar los tokens', () => {
    expect(coloresAMano('.a { color: #fff; background: rgba(0,0,0,.5); }')).toEqual(['#fff', 'rgba(']);
    expect(coloresAMano('.a { color: var(--tinta); } /* antes #fff */')).toEqual([]);
    expect(coloresAMano("url(\"data:image/svg+xml,%3Cfilter id='n'%3E%3Crect filter='url(%23n)'/%3E\")")).toEqual([]);
  });

  const hojas = [...archivosDe('app/', /\.css$/), ...archivosDe('componentes/', /\.css$/), ...archivosDe('estilos/', /\.css$/)];

  it('ningún .css fuera de tokens.css escribe un color', () => {
    expect(hojas.length).toBeGreaterThan(1);
    const revisadas = hojas.filter((ruta) => ruta !== 'estilos/tokens.css' && !HOJAS_PENDIENTES.includes(ruta));
    expect(coloresFueraDeTokens(revisadas)).toEqual([]);
  });

  it('la lista de pendientes solo tiene hojas que existen y que todavía traen colores', () => {
    for (const ruta of HOJAS_PENDIENTES) {
      expect(hojas, ruta).toContain(ruta);
      expect(coloresFueraDeTokens([ruta]), `${ruta} ya está limpia: sacala de HOJAS_PENDIENTES`).not.toEqual([]);
    }
  });

  it('ninguna página ni componente escribe un color', () => {
    const codigo = [...archivosDe('app/', /\.tsx?$/), ...archivosDe('componentes/', /\.tsx?$/)];
    expect(codigo.length).toBeGreaterThan(10);
    expect(coloresFueraDeTokens(codigo)).toEqual([]);
  });

  it('tokens.css sí guarda el cielo y los colores de la interfaz', () => {
    const tokens = readFileSync(new URL('estilos/tokens.css', SRC), 'utf8');
    expect(tokens).toMatch(/--cielo:\s*\n\s*radial-gradient/);
    expect(coloresAMano(tokens).length).toBeGreaterThan(10);
  });
});

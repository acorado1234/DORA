import { describe, expect, it } from 'vitest';
import { cortarPagina, soloLasPrimeras, cursorATexto, leerCursor, TAMANO_PAGINA, vaDespuesDe, type Cursor, type Pagina } from './paginas';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

/** 35 filas en el orden de la lista; de dos en dos comparten fecha, también justo en el corte de página (29 y 30). */
const FILAS: Cursor[] = Array.from({ length: 35 }, (_, i) => ({
  creado: new Date(Date.UTC(2026, 11, 12, 12) - Math.floor((i + 1) / 2) * 60_000).toISOString(),
  id: id(100 - i),
}));

/** Lo que haría la base: las que van después del cursor, de a tamano + 1. */
function pedir(desde: Cursor | null, tamano: number): Cursor[] {
  return FILAS.filter((f) => !desde || vaDespuesDe(f, desde)).slice(0, tamano + 1);
}

describe('páginas', () => {
  it('trae 30 y dice que hay más', () => {
    const { filas, siguiente } = cortarPagina(pedir(null, TAMANO_PAGINA));
    expect(filas).toHaveLength(30);
    expect(siguiente).toEqual(FILAS[29]);
  });

  it('la siguiente página trae las 5 que faltan, sin repetir ni saltar (aunque haya fechas iguales en el corte)', () => {
    const primera = cortarPagina(pedir(null, TAMANO_PAGINA));
    const segunda = cortarPagina(pedir(primera.siguiente, TAMANO_PAGINA));
    expect(segunda.filas).toHaveLength(5);
    expect(segunda.siguiente).toBeNull();
    expect([...primera.filas, ...segunda.filas]).toEqual(FILAS);
  });

  it('con páginas chicas recorre todo igual', () => {
    const vistas: Cursor[] = [];
    let desde: Cursor | null = null;
    do {
      const pagina: Pagina<Cursor> = cortarPagina(pedir(desde, 4), 4);
      vistas.push(...pagina.filas);
      desde = pagina.siguiente;
    } while (desde);
    expect(vistas).toEqual(FILAS);
  });

  it('justo 30: no ofrece "Ver más"', () => {
    expect(cortarPagina(FILAS.slice(0, 30)).siguiente).toBeNull();
  });

  it('el cursor va y vuelve del enlace tal cual (con microsegundos y zona de la base)', () => {
    const cursor = { creado: '2026-12-12 18:04:05.123456+00:00', id: id(7) };
    expect(leerCursor(cursorATexto(cursor))).toEqual(cursor);
    expect(leerCursor(cursorATexto(FILAS[3]))).toEqual(FILAS[3]);
  });

  it('un cursor raro (editado a mano) vale como "desde el principio"', () => {
    expect(leerCursor(undefined)).toBeNull();
    expect(leerCursor(['a', 'b'])).toBeNull();
    expect(leerCursor('hola')).toBeNull();
    expect(leerCursor(`2026-12-12T10:00:00Z_${id(1)},id.gt.0`)).toBeNull();
    expect(leerCursor(`2026-12-12T10:00:00Z),or(id.gt.0_${id(1)}`)).toBeNull();
    expect(leerCursor(`2026-13-45T10:00:00Z_${id(1)}`)).toBeNull();
  });
});

describe('soloLasPrimeras (listas con tope fijo, sin "Ver más")', () => {
  it('con 31 filas deja 30 y avisa que hay más; con 30 o menos, todas y sin aviso', () => {
    const filas = Array.from({ length: TAMANO_PAGINA + 1 }, (_, i) => i);
    expect(soloLasPrimeras(filas)).toEqual({ filas: filas.slice(0, TAMANO_PAGINA), hayMas: true });
    expect(soloLasPrimeras(filas.slice(0, TAMANO_PAGINA))).toEqual({ filas: filas.slice(0, TAMANO_PAGINA), hayMas: false });
    expect(soloLasPrimeras([])).toEqual({ filas: [], hayMas: false });
  });
});

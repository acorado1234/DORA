/**
 * LUGARES (reglas): el catálogo de lugares públicos donde se puede hacer un presencial
 * (regla de fuego 2). Solo un admin los agrega; aquí se revisa lo que escribe.
 * Los límites copian los de la base (migración 20261020160000), que vuelve a revisar todo.
 */

export const TIPOS_LUGAR = [
  { id: 'biblioteca', nombre: 'Biblioteca' },
  { id: 'cafe', nombre: 'Café o restaurante' },
  { id: 'coworking', nombre: 'Coworking' },
  { id: 'municipal', nombre: 'Espacio municipal' },
  { id: 'institucion', nombre: 'Colegio o universidad' },
  { id: 'otro', nombre: 'Otro lugar público' },
] as const;

export type TipoLugar = (typeof TIPOS_LUGAR)[number]['id'];

export const NOMBRE_LUGAR_MIN = 3;
export const NOMBRE_LUGAR_MAX = 80;
export const DIRECCION_LUGAR_MIN = 5;
export const DIRECCION_LUGAR_MAX = 200;
export const ZONA_LUGAR_MAX = 80;

export type DatosLugar = { nombre: string; tipo: string; direccion: string; zona: string; seConsume: boolean };
export type ErroresLugar = Partial<Record<keyof DatosLugar, string>>;

export function nombreDeTipo(tipo: string): string {
  return TIPOS_LUGAR.find((t) => t.id === tipo)?.nombre ?? 'Lugar público';
}

function esTipoValido(tipo: string): tipo is TipoLugar {
  return TIPOS_LUGAR.some((t) => t.id === tipo);
}

function limpiar(texto: string): string {
  return texto.replace(/\s+/g, ' ').trim();
}

export function leerLugarDelFormulario(formulario: FormData): DatosLugar {
  const texto = (campo: string) => String(formulario.get(campo) ?? '');
  return {
    nombre: texto('nombre'), tipo: texto('tipo'), direccion: texto('direccion'), zona: texto('zona'),
    seConsume: formulario.get('seConsume') === 'si',
  };
}

/** Lo que de verdad se guarda: sin espacios de más. */
export function prepararLugar(d: DatosLugar): DatosLugar {
  return { ...d, nombre: limpiar(d.nombre), direccion: limpiar(d.direccion), zona: limpiar(d.zona) };
}

export function validarLugar(d: DatosLugar): ErroresLugar {
  const e: ErroresLugar = {};
  const nombre = limpiar(d.nombre);
  if (nombre.length < NOMBRE_LUGAR_MIN) e.nombre = `Ponele un nombre de al menos ${NOMBRE_LUGAR_MIN} letras.`;
  else if (nombre.length > NOMBRE_LUGAR_MAX) e.nombre = `Máximo ${NOMBRE_LUGAR_MAX} letras.`;
  if (!esTipoValido(d.tipo)) e.tipo = 'Elegí qué tipo de lugar es.';
  const direccion = limpiar(d.direccion);
  if (direccion.length < DIRECCION_LUGAR_MIN) e.direccion = 'Escribí la dirección para que la gente llegue.';
  else if (direccion.length > DIRECCION_LUGAR_MAX) e.direccion = `Máximo ${DIRECCION_LUGAR_MAX} letras.`;
  const zona = limpiar(d.zona);
  if (!zona) e.zona = 'Escribí la zona o el municipio.';
  else if (zona.length > ZONA_LUGAR_MAX) e.zona = `Máximo ${ZONA_LUGAR_MAX} letras.`;
  return e;
}

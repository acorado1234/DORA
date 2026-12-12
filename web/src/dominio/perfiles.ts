/**
 * PERFILES (reglas): qué necesita una persona para entrar a DORA.
 * Regla de seguridad innegociable: solo mayores de 18. Los estudiantes de colegio
 * participan a través de su institución verificada, nunca con perfil propio.
 */
import { buscarArea, esRolValido, type Area } from './catalogos';

export const NOMBRE_MIN = 2;
export const NOMBRE_MAX = 40;
export const INTERESES_MAX = 5;

export type DatosPerfil = {
  nombre: string;
  rol: string;
  /** Ids de AREAS, de 1 a INTERESES_MAX, sin repetir. */
  intereses: string[];
  mayorDeEdad: boolean;
};

export type ErroresPerfil = Partial<Record<keyof DatosPerfil, string>>;

/** Lo que se puede cambiar después de la bienvenida: la confirmación de 18+ no se toca nunca. */
export type CambiosPerfil = Omit<DatosPerfil, 'mayorDeEdad'>;

/** Lo que el formulario de perfil recibe de vuelta cuando algo no se pudo guardar. */
export type EstadoFormularioPerfil = {
  errores: ErroresPerfil;
  datos?: CambiosPerfil & { mayorDeEdad?: boolean; zona?: string | null };
  general?: string;
};

/** Quita repetidos y vacíos, respetando el orden en que se eligieron. */
export function limpiarIntereses(intereses: readonly string[]): string[] {
  return [...new Set(intereses.map((i) => i.trim()).filter(Boolean))];
}

/** Limpia espacios repetidos y bordes del nombre. */
export function limpiarNombre(nombre: string): string {
  return nombre.replace(/\s+/g, ' ').trim();
}

/** Solo el primer nombre ("Ana Lucía Pérez" → "Ana"): nunca se muestra el nombre completo de nadie a otros. */
export function primerNombre(nombre: string, siNoHay = 'Alguien'): string {
  return limpiarNombre(nombre).split(' ')[0] || siNoHay;
}

/**
 * ¿Esta persona puede tener foto de perfil? Solo si es 18+ (docs/SEGURIDAD.md: sin rostros de menores).
 * La base lo exige igual al subir (migración 20261212150000); aquí se usa para nunca mostrar una cara que no toca.
 */
export function puedeTenerFoto(perfil: { esAdulto: boolean }): boolean {
  return perfil.esAdulto;
}

export function validarPerfil(d: DatosPerfil): ErroresPerfil {
  const errores: ErroresPerfil = {};
  const nombre = limpiarNombre(d.nombre);
  if (nombre.length < NOMBRE_MIN) errores.nombre = 'Escribí tu nombre.';
  else if (nombre.length > NOMBRE_MAX) errores.nombre = `Máximo ${NOMBRE_MAX} letras.`;
  if (!esRolValido(d.rol)) errores.rol = 'Elegí quién sos.';
  const intereses = limpiarIntereses(d.intereses);
  if (intereses.length === 0) errores.intereses = 'Elegí al menos una cosa que te mueva.';
  else if (intereses.length > INTERESES_MAX) errores.intereses = `Elegí hasta ${INTERESES_MAX}.`;
  else if (!intereses.every((i) => buscarArea(i))) errores.intereses = 'Hay un interés que no existe.';
  if (!d.mayorDeEdad) errores.mayorDeEdad = 'DORA es para mayores de 18. Los estudiantes participan con su institución.';
  return errores;
}

/** Valida una edición: la persona ya confirmó 18+ al crear su perfil, así que solo se revisa lo editable. */
export function validarCambiosPerfil(cambios: CambiosPerfil): ErroresPerfil {
  return validarPerfil({ ...cambios, mayorDeEdad: true });
}

/** Lee el formulario de perfil (bienvenida o edición) y deja los datos limpios. */
export function leerPerfilDelFormulario(formulario: FormData): DatosPerfil {
  return {
    nombre: limpiarNombre(String(formulario.get('nombre') ?? '')),
    rol: String(formulario.get('rol') ?? ''),
    intereses: limpiarIntereses(formulario.getAll('intereses').map(String)),
    mayorDeEdad: formulario.get('mayorDeEdad') === 'si',
  };
}

/** Iniciales para el avatar: "Ana López" → "AL". */
export function iniciales(nombre: string): string {
  const partes = limpiarNombre(nombre).split(' ').filter(Boolean);
  if (partes.length === 0) return '?';
  const primera = partes[0][0];
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
  return (primera + ultima).toUpperCase();
}

/** Con cuántos intereses la portada del perfil ya se ve llena. */
export const INTERESES_PARA_PORTADA = 3;

export type LogroId = 'foto' | 'intereses' | 'comunidad' | 'yo-tambien';

/** Un logro de arranque: algo pequeño y real que deja el perfil más bonito. `enlace` lleva a cumplirlo (null si no depende de DORA). */
export type Logro = { id: LogroId; titulo: string; pista: string; hecho: boolean; enlace: string | null };

export type AvanceDelPerfil = { tieneFoto: boolean; intereses: readonly string[]; comunidades: number; yoTambien: number };

/** Los 4 logros de arranque, siempre en el mismo orden. Todo sale de datos que ya existen: nada inventado. */
export function logrosDeArranque(a: AvanceDelPerfil): Logro[] {
  const intereses = interesesDePortada(a.intereses).length;
  return [
    { id: 'foto', titulo: 'Foto', pista: 'Llega sola al entrar con Google, o subila aquí.', hecho: a.tieneFoto, enlace: '#titulo-tarjeta' },
    {
      id: 'intereses', titulo: `${INTERESES_PARA_PORTADA} intereses`, enlace: '#intereses',
      pista: intereses >= INTERESES_PARA_PORTADA ? 'Tu portada ya se armó.' : `Llevás ${intereses}. Con ${INTERESES_PARA_PORTADA} se arma la portada.`,
      hecho: intereses >= INTERESES_PARA_PORTADA,
    },
    { id: 'comunidad', titulo: 'Primera comunidad', pista: 'Unirse a una que te mueva.', hecho: a.comunidades > 0, enlace: '/comunidades' },
    { id: 'yo-tambien', titulo: 'Primer "Yo también"', pista: 'Sumarse a unas ganas.', hecho: a.yoTambien > 0, enlace: '/inicio' },
  ];
}

export function cuantosLogros(logros: readonly Logro[]): number {
  return logros.filter((l) => l.hecho).length;
}

export function perfilCompleto(logros: readonly Logro[]): boolean {
  return cuantosLogros(logros) === logros.length;
}

/** Las áreas que arman la portada: solo las que existen, sin repetir, en el orden elegido y hasta INTERESES_MAX. */
export function interesesDePortada(intereses: readonly string[]): Area[] {
  return limpiarIntereses(intereses).map(buscarArea).filter((a): a is Area => Boolean(a)).slice(0, INTERESES_MAX);
}

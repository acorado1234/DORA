/**
 * CATÁLOGOS: las listas fijas de DORA (áreas, roles, departamentos, públicos…).
 * Son las mismas del prototipo. Si falta una opción en un menú, se agrega aquí.
 * Los ids (primer valor) se guardan en la base: nunca se cambian, solo se agregan.
 */

/**
 * Una comunidad abierta nace cuando llega a este número de miembros (mínimos
 * según riesgo, docs/SEGURIDAD.md). Igual a public.nace_comunidad() en la base.
 */
export const NACE = 3;

export type Area = { id: string; nombre: string; color: string };

export const AREAS: readonly Area[] = [
  { id: 'matematica', nombre: 'Matemática', color: '#36C7AE' },
  { id: 'lenguaje', nombre: 'Lenguaje', color: '#9DB8E8' },
  { id: 'sociales', nombre: 'Ciencias Sociales', color: '#F29E6B' },
  { id: 'naturales', nombre: 'Ciencias Naturales', color: '#B9E66B' },
  { id: 'fisica', nombre: 'Física', color: '#8FD3C7' },
  { id: 'quimica', nombre: 'Química', color: '#E8A3C4' },
  { id: 'biologia', nombre: 'Biología', color: '#7ED69B' },
  { id: 'ingles', nombre: 'Idiomas', color: '#F2C14E' },
  { id: 'tecnologia', nombre: 'Tecnología e IA', color: '#5FD4F0' },
  { id: 'arte', nombre: 'Arte', color: '#F28FB0' },
  { id: 'musica', nombre: 'Música', color: '#C7A6F2' },
  { id: 'baile', nombre: 'Baile', color: '#FF9BD8' },
  { id: 'lectura', nombre: 'Lectura y escritura', color: '#D9B38C' },
  { id: 'deporte', nombre: 'Deporte', color: '#FFB36B' },
  { id: 'emprende', nombre: 'Emprendimiento', color: '#E6D36B' },
  { id: 'comunidad', nombre: 'Comunidad y voluntariado', color: '#A9C7FF' },
];

export const ROLES = [
  'Docente',
  'Estudiante universitario',
  'Profesional',
  'Artista o creador',
  'Coordinación o dirección',
  'Familia',
  'Otro',
] as const;
export type Rol = (typeof ROLES)[number];

export const DEPARTAMENTOS = [
  'Alta Verapaz', 'Baja Verapaz', 'Chimaltenango', 'Chiquimula', 'El Progreso', 'Escuintla',
  'Guatemala', 'Huehuetenango', 'Izabal', 'Jalapa', 'Jutiapa', 'Petén', 'Quetzaltenango',
  'Quiché', 'Retalhuleu', 'Sacatepéquez', 'San Marcos', 'Santa Rosa', 'Sololá',
  'Suchitepéquez', 'Totonicapán', 'Zacapa',
] as const;

/** Colores que puede elegir una comunidad: el código es lo que se guarda; el nombre, lo que oye quien usa lector de pantalla. */
const NOMBRES_DE_COLOR = {
  '#36C7AE': 'Turquesa',
  '#5FD4F0': 'Celeste',
  '#C7A6F2': 'Lila',
  '#F28FB0': 'Rosado',
  '#F2C14E': 'Amarillo',
  '#FFB36B': 'Naranja',
  '#7ED69B': 'Verde',
  '#9DB8E8': 'Azul claro',
} as const;
export type ColorComunidad = keyof typeof NOMBRES_DE_COLOR;
export const COLORES_COMUNIDAD = Object.keys(NOMBRES_DE_COLOR) as ColorComunidad[];

export function nombreDeColor(codigo: ColorComunidad): string {
  return NOMBRES_DE_COLOR[codigo];
}

/** El color de una comunidad que todavía no eligió uno (siempre uno de la paleta). */
export const COLOR_COMUNIDAD_POR_DEFECTO: ColorComunidad = '#9DB8E8';

/** Con qué color se ve una comunidad, en cualquier pantalla: el suyo o, si no eligió, el de por defecto. */
export function colorDeComunidad(c: { color: string | null }): string {
  return c.color ?? COLOR_COMUNIDAD_POR_DEFECTO;
}

export const TIPOS_INSTITUCION = ['Colegio', 'Escuela pública', 'Instituto', 'Universidad', 'Academia', 'Otra'] as const;

export const PUBLICOS = [
  { id: 'todos', nombre: 'Todo público' },
  { id: 'docentes', nombre: 'Docentes' },
  { id: 'universitarios', nombre: 'Universitarios' },
  { id: 'familias', nombre: 'Familias' },
  { id: 'estudiantes', nombre: 'Estudiantes de colegio (con su institución)' },
] as const;
export type Publico = (typeof PUBLICOS)[number]['id'];

export function buscarArea(id: string | null | undefined): Area | undefined {
  return AREAS.find((a) => a.id === id);
}

/** La luz de lo que no tiene interés conocido: el token neutro de tokens.css. */
export const LUZ_SIN_INTERES = 'var(--luz-neutra)';

/**
 * Con qué color se enciende el borde de una tarjeta (diseño "Noche viva"): el de su interés, o el neutro.
 * Es solo luz del borde, nunca relleno de botón (hay intereses turquesa o verde).
 */
export function colorDeInteres(id: string | null | undefined): string {
  return buscarArea(id)?.color ?? LUZ_SIN_INTERES;
}

export function esRolValido(valor: string): valor is Rol {
  return (ROLES as readonly string[]).includes(valor);
}

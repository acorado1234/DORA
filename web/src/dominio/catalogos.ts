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

/**
 * Ideas cortas para quien abre DORA y todavía no ve ganas cerca: una por área.
 * Son solo sugerencias de texto (no crean nada); el lugar siempre se elige del catálogo.
 */
export const IDEAS_POR_AREA: Readonly<Record<string, string>> = {
  matematica: 'Resolver acertijos en un café',
  lenguaje: 'Taller de escritura en una biblioteca',
  sociales: 'Caminata por el Centro Histórico',
  naturales: 'Observar aves en un parque',
  fisica: 'Charla sobre el universo en un café',
  quimica: 'Catar café y entender por qué sabe así',
  biologia: 'Recorrer un jardín botánico',
  ingles: 'Practicar inglés tomando un café',
  tecnologia: 'Probar herramientas de IA en grupo',
  arte: 'Dibujar juntos en un parque',
  musica: 'Tocar guitarra en grupo',
  baile: 'Clase de salsa para principiantes',
  lectura: 'Club de lectura en un café',
  deporte: 'Correr 5 km el sábado',
  emprende: 'Contar ideas de negocio con un café',
  comunidad: 'Voluntariado de un sábado',
};

/** Ideas de siempre, para completar cuando los intereses no alcanzan. */
const IDEAS_DE_SIEMPRE = ['Jugar ajedrez en un café', 'Caminata el sábado por la mañana', 'Club de lectura en un café'];

/** Hasta `cuantas` ideas: primero las de tus intereses (en tu orden), después las de siempre, sin repetir. */
export function ideasParaEmpezar(intereses: readonly string[], cuantas = 3): string[] {
  const deTusIntereses = intereses.map((id) => IDEAS_POR_AREA[id]).filter((idea): idea is string => !!idea);
  return [...new Set([...deTusIntereses, ...IDEAS_DE_SIEMPRE])].slice(0, cuantas);
}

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

/** Colores que puede elegir una comunidad (los mismos del prototipo). */
export const COLORES_COMUNIDAD = ['#36C7AE', '#5FD4F0', '#C7A6F2', '#F28FB0', '#F2C14E', '#FFB36B', '#7ED69B', '#9DB8E8'] as const;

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

export function esRolValido(valor: string): valor is Rol {
  return (ROLES as readonly string[]).includes(valor);
}

/**
 * CIUDAD SIMULADA · los agentes: 20 personas de prueba con intereses y zonas distintas,
 * las comunidades que arman y las ganas que tiran. Es el guion de `poblar.ts`.
 *
 * Solo vive en la Supabase LOCAL desechable de GitHub. Nunca toca la base real.
 * Todos los nombres llevan "Prueba" y todo lo que crean dice "de prueba" (regla de recorridos/README.md).
 */
import type { Persona } from '../personas';

export type Agente = Persona & { intereses: string[]; zona: string; rol: string };

/** [nombre, intereses, zona, rol]. El área es la del catálogo (dominio/catalogos.ts). */
const GUION: [string, string[], string, string][] = [
  ['Ana Prueba', ['matematica', 'lectura'], 'Zona 10', 'Profesional'],
  ['Beto Prueba', ['matematica', 'tecnologia'], 'Zona 10', 'Estudiante universitario'],
  ['Caro Prueba', ['deporte'], 'Zona 15', 'Profesional'],
  ['Dani Prueba', ['deporte', 'musica'], 'Zona 15', 'Profesional'],
  ['Elena Prueba', ['musica'], 'Zona 1', 'Artista o creador'],
  ['Fer Prueba', ['musica', 'arte'], 'Zona 1', 'Artista o creador'],
  ['Gabi Prueba', ['baile'], 'Mixco', 'Profesional'],
  ['Hugo Prueba', ['baile', 'deporte'], 'Mixco', 'Estudiante universitario'],
  ['Isa Prueba', ['tecnologia', 'emprende'], 'Zona 4', 'Profesional'],
  ['Javi Prueba', ['tecnologia'], 'Zona 4', 'Estudiante universitario'],
  ['Karla Prueba', ['lectura', 'lenguaje'], 'Zona 1', 'Docente'],
  ['Luis Prueba', ['lectura'], 'Antigua', 'Docente'],
  ['Majo Prueba', ['arte'], 'Antigua', 'Artista o creador'],
  ['Nico Prueba', ['arte', 'naturales'], 'Zona 13', 'Estudiante universitario'],
  ['Olga Prueba', ['emprende'], 'Zona 10', 'Profesional'],
  ['Pablo Prueba', ['emprende', 'tecnologia'], 'Zona 9', 'Profesional'],
  ['Quique Prueba', ['ingles'], 'Zona 11', 'Estudiante universitario'],
  ['Rosa Prueba', ['ingles', 'lectura'], 'Villa Nueva', 'Docente'],
  ['Sofi Prueba', ['comunidad'], 'Zona 7', 'Profesional'],
  ['Tavo Prueba', ['comunidad', 'deporte'], 'Zona 11', 'Familia'],
];

export const AGENTES: Agente[] = GUION.map(([nombre, intereses, zona, rol], i) => ({
  numero: 101 + i,
  nombre,
  correo: `agente${101 + i}@dora.test`,
  intereses,
  zona,
  rol,
}));

/** Llega hoy: tiene intereses y zona, pero ninguna comunidad ni ganas. Es "el primer minuto". */
export const RECIEN_LLEGADA: Agente = {
  numero: 150, nombre: 'Uma Prueba', correo: 'agente150@dora.test', intereses: ['musica', 'deporte'], zona: 'Zona 15', rol: 'Profesional',
};

export type LugarDePrueba = { nombre: string; tipo: string; direccion: string; zona: string };

export const LUGARES: LugarDePrueba[] = [
  { nombre: 'Café de prueba Zona 10', tipo: 'cafe', direccion: 'Dirección de prueba, zona 10', zona: 'Zona 10' },
  { nombre: 'Parque de prueba Zona 15', tipo: 'municipal', direccion: 'Dirección de prueba, zona 15', zona: 'Zona 15' },
  { nombre: 'Biblioteca de prueba Zona 1', tipo: 'biblioteca', direccion: 'Dirección de prueba, zona 1', zona: 'Zona 1' },
  { nombre: 'Coworking de prueba Zona 4', tipo: 'coworking', direccion: 'Dirección de prueba, zona 4', zona: 'Zona 4' },
  { nombre: 'Centro cultural de prueba Mixco', tipo: 'municipal', direccion: 'Dirección de prueba, Mixco', zona: 'Mixco' },
  { nombre: 'Café de prueba Antigua', tipo: 'cafe', direccion: 'Dirección de prueba, Antigua', zona: 'Antigua' },
];

/**
 * Unas ganas: cuántos días faltan, si es presencial (y en qué lugar) y cuántos se suman además de quien la tira.
 * `minimo` es el que guarda quien organiza (nunca menos de 5); la base calcula el real según el riesgo (virtual: 2).
 */
export type GanasDePrueba = {
  titulo: string; dias: number; hora: number; lugar: string | null; minimo: number; seSuman: number;
  /** Índice en AGENTES de quien la tira, si no es quien creó la comunidad. */
  organiza?: number;
};

export type ComunidadDePrueba = {
  nombre: string; area: string; descripcion: string; color: string;
  /** Índices en AGENTES: el primero la crea. */
  miembros: number[];
  ganas: GanasDePrueba[];
  muro: string[];
};

export const COMUNIDADES: ComunidadDePrueba[] = [
  {
    nombre: 'Ajedrez de prueba', area: 'matematica', color: '#36C7AE',
    descripcion: 'Partidas tranquilas en un café, para todos los niveles. Comunidad de prueba.',
    miembros: [0, 1, 14, 8, 9],
    ganas: [
      { titulo: 'Partidas de ajedrez en el café (prueba)', dias: 3, hora: 17, lugar: 'Café de prueba Zona 10', minimo: 5, seSuman: 4 },
      { titulo: 'Ajedrez en línea: problemas de mate (prueba)', dias: 2, hora: 20, lugar: null, minimo: 5, seSuman: 1 },
    ],
    muro: ['¿Quién trae tablero el jueves? (prueba)', 'Dejo un problema de mate en 2 para el finde (prueba)'],
  },
  {
    nombre: 'Corredores de prueba', area: 'deporte', color: '#FFB36B',
    descripcion: '5 km los sábados temprano, a tu ritmo. Comunidad de prueba.',
    miembros: [2, 3, 7, 19],
    ganas: [
      { titulo: 'Correr 5 km el sábado (prueba)', dias: 5, hora: 7, lugar: 'Parque de prueba Zona 15', minimo: 5, seSuman: 3 },
      { titulo: 'Caminata el domingo por la mañana (prueba)', dias: 6, hora: 8, lugar: 'Parque de prueba Zona 15', minimo: 5, seSuman: 0, organiza: 19 },
    ],
    muro: ['La semana pasada fuimos 6, ¡vamos por 8! (prueba)'],
  },
  {
    nombre: 'Guitarra de prueba', area: 'musica', color: '#C7A6F2',
    descripcion: 'Tocar en grupo canciones fáciles. Comunidad de prueba.',
    miembros: [4, 5, 3],
    ganas: [
      { titulo: 'Tocar guitarra en grupo (prueba)', dias: 4, hora: 18, lugar: 'Biblioteca de prueba Zona 1', minimo: 5, seSuman: 2 },
      { titulo: 'Aprender acordes por videollamada (prueba)', dias: 1, hora: 19, lugar: null, minimo: 5, seSuman: 2 },
      { titulo: 'Canciones fáciles para empezar (prueba)', dias: 5, hora: 17, lugar: 'Biblioteca de prueba Zona 1', minimo: 5, seSuman: 0, organiza: 5 },
    ],
    muro: ['Subí la lista de canciones para el jueves (prueba)'],
  },
  {
    nombre: 'Salsa de prueba', area: 'baile', color: '#FF9BD8',
    descripcion: 'Clase para principiantes, sin pareja fija. Comunidad de prueba.',
    miembros: [6, 7, 2],
    ganas: [
      { titulo: 'Clase de salsa para principiantes (prueba)', dias: 6, hora: 18, lugar: 'Centro cultural de prueba Mixco', minimo: 5, seSuman: 1 },
    ],
    muro: [],
  },
  {
    nombre: 'IA en grupo de prueba', area: 'tecnologia', color: '#5FD4F0',
    descripcion: 'Probamos herramientas de IA juntos y contamos qué sirvió. Comunidad de prueba.',
    miembros: [8, 9, 15, 1],
    ganas: [
      { titulo: 'Probar herramientas de IA en grupo (prueba)', dias: 2, hora: 18, lugar: 'Coworking de prueba Zona 4', minimo: 5, seSuman: 3 },
      { titulo: 'Charla en línea: IA para el trabajo (prueba)', dias: 7, hora: 20, lugar: null, minimo: 5, seSuman: 3 },
    ],
    muro: ['Les dejo lo que probamos la vez pasada (prueba)', '¿Alguien ya usó IA para hacer presupuestos? (prueba)'],
  },
  {
    nombre: 'Club de lectura de prueba', area: 'lectura', color: '#9DB8E8',
    descripcion: 'Un libro al mes y un café para platicarlo. Comunidad de prueba.',
    miembros: [10, 11, 0, 17],
    ganas: [
      { titulo: 'Club de lectura en Antigua (prueba)', dias: 8, hora: 16, lugar: 'Café de prueba Antigua', minimo: 5, seSuman: 3 },
      { titulo: 'Taller de escritura en la biblioteca (prueba)', dias: 4, hora: 10, lugar: 'Biblioteca de prueba Zona 1', minimo: 5, seSuman: 0, organiza: 17 },
    ],
    muro: ['El libro de este mes ya está votado (prueba)'],
  },
  {
    nombre: 'Dibujo en el parque de prueba', area: 'arte', color: '#F28FB0',
    descripcion: 'Dibujar juntos al aire libre, sin saber dibujar. Comunidad de prueba.',
    miembros: [12, 13, 5],
    ganas: [],
    muro: ['¿Armamos algo para el otro finde? (prueba)'],
  },
  {
    nombre: 'Emprendedores de prueba', area: 'emprende', color: '#F2C14E',
    descripcion: 'Contar ideas de negocio con un café y salir con un siguiente paso. Comunidad de prueba.',
    miembros: [14, 15, 8],
    ganas: [
      { titulo: 'Ideas de negocio con un café (prueba)', dias: 3, hora: 8, lugar: 'Café de prueba Zona 10', minimo: 5, seSuman: 2 },
    ],
    muro: [],
  },
];

/**
 * PARA EMPEZAR (reglas): una frase de arranque para romper el hielo cuando ya llegaste al encuentro
 * (ítem s33-1, parte sin SQL). La tarjeta "Ahora" la muestra solo después de "Ya llegué".
 * - Todos los del encuentro ven la MISMA frase: se elige con el id del encuentro (la semilla).
 * - "Otra" solo mueve la de esa persona (salto, estado local que no se guarda).
 * - Si el interés no tiene frases, se usan las generales.
 * Frases sanas para cualquier edad (13–17 vía colegio): nunca piden fotos, apellidos, redes ni datos personales.
 */

/** Frases por interés (ids de AREAS en catalogos.ts). Se pueden agregar; cada una cabe en una línea del teléfono. */
export const FRASES_POR_INTERES: Readonly<Record<string, readonly string[]>> = {
  matematica: [
    'Cada quien dice cuál acertijo le costó más resolver',
    'Cada quien cuenta el reto de lógica que más disfrutó',
    'Cada quien dice un juego de mesa que siempre gana',
  ],
  lenguaje: [
    'Cada quien dice una palabra que le encanta cómo suena',
    'Cada quien cuenta el primer libro que lo atrapó',
    'Cada quien inventa el título de un cuento en 5 palabras',
  ],
  sociales: [
    'Cada quien dice un lugar de Guatemala que todos deberían conocer',
    'Cada quien cuenta una historia de su barrio',
    'Cada quien dice en qué época le habría gustado vivir',
  ],
  naturales: [
    'Cada quien dice el animal más raro que ha visto',
    'Cada quien cuenta su lugar favorito al aire libre',
    'Cada quien dice qué volcán subiría primero',
  ],
  fisica: [
    'Cada quien dice una pregunta sobre el universo que no lo deja dormir',
    'Cada quien cuenta un invento que le gustaría que existiera',
    'Cada quien dice a qué planeta iría de vacaciones',
  ],
  quimica: [
    'Cada quien dice su sabor de café o de chocolate favorito',
    'Cada quien cuenta el experimento que más recuerda del colegio',
    'Cada quien dice un olor que le trae un buen recuerdo',
  ],
  biologia: [
    'Cada quien dice la planta o el árbol que más le gusta',
    'Cada quien cuenta un dato curioso del cuerpo humano',
    'Cada quien dice qué animal sería por un día',
  ],
  ingles: [
    'Cada quien dice su palabra favorita en otro idioma',
    'Cada quien cuenta una canción con la que aprendió inglés',
    'Cada quien dice qué idioma le gustaría hablar mañana',
  ],
  tecnologia: [
    'Cada quien dice la app que más le ha cambiado el día',
    'Cada quien cuenta algo que le pediría a una IA',
    'Cada quien dice el primer aparato que desarmó o quiso desarmar',
  ],
  arte: [
    'Cada quien dice un color que lo pone de buen humor',
    'Cada quien cuenta qué dibujaría si tuviera una pared entera',
    'Cada quien dice una obra o un mural que le gustó',
  ],
  musica: [
    'Cada quien dice la canción que no puede dejar de escuchar',
    'Cada quien cuenta el primer concierto al que fue o quiere ir',
    'Cada quien dice el instrumento que le gustaría aprender',
  ],
  baile: [
    'Cada quien dice la canción que lo saca a bailar sí o sí',
    'Cada quien cuenta dónde aprendió su primer paso',
    'Cada quien dice el ritmo que le gustaría dominar',
  ],
  lectura: [
    'Cada quien dice el libro que le regalaría a alguien',
    'Cada quien cuenta con qué personaje se identifica',
    'Cada quien dice dónde le gusta más leer',
  ],
  deporte: [
    'Cada quien dice cuál fue su mejor carrera o partido',
    'Cada quien cuenta el deporte que siempre quiso probar',
    'Cada quien dice qué lo motiva a moverse un sábado',
  ],
  emprende: [
    'Cada quien dice un negocio que abriría mañana si pudiera',
    'Cada quien cuenta el primer dinero que ganó y en qué lo usó',
    'Cada quien dice un problema que le gustaría resolver',
  ],
  comunidad: [
    'Cada quien dice una causa que le importa',
    'Cada quien cuenta algo bueno que alguien hizo por él o ella',
    'Cada quien dice qué cambiaría de su colonia',
  ],
};

/** Las de siempre: para cualquier interés o cuando el interés no tiene frases. */
export const FRASES_GENERALES: readonly string[] = [
  'Cada quien dice qué haría si hoy no tuviera pendientes',
  'Cada quien cuenta qué lo animó a venir hoy',
  'Cada quien dice la mejor comida que probó esta semana',
];

/** Convierte el id del encuentro en un número estable (el mismo en todos los teléfonos). */
function numeroDeSemilla(semilla: string): number {
  let numero = 0;
  for (const letra of semilla) numero = (numero * 31 + letra.charCodeAt(0)) >>> 0;
  return numero;
}

/** Las frases que corresponden a un interés: las suyas, o las generales si no tiene. */
export function frasesPara(interes: string | null): readonly string[] {
  const propias = interes ? FRASES_POR_INTERES[interes] : undefined;
  return propias && propias.length > 0 ? propias : FRASES_GENERALES;
}

/** La frase "Para empezar" del encuentro: misma semilla → misma frase; cada "Otra" suma 1 al salto. */
export function paraEmpezar(interes: string | null, semilla: string, salto = 0): string {
  const frases = frasesPara(interes);
  return frases[(numeroDeSemilla(semilla) + Math.max(0, salto)) % frases.length];
}

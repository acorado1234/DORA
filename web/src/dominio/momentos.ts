/**
 * MOMENTOS DE GUATEMALA (s51-1): la agenda sabe en qué semana estás. Una tabla de momentos (quincena,
 * puentes, Semana Santa, barriletes, propósito de año nuevo…) con sus ventanas en hora de Guatemala y
 * hasta 3 ideas cada uno. "Ideas para esta semana" pone primero las del momento activo (dominio/ideas.ts).
 * Son ideas de DORA, no ganas de nadie: ninguna sugiere quedar a solas, ni habla de peso, cuerpo o dinero.
 * Los de colegio solo los ve un estudiante (que entra por su institución); los de adulto, solo adultos.
 * Semana Santa y los puentes cambian cada año: viven en FECHAS_DEL_ANIO y Adrián las confirma una vez al año.
 */
import type { Idea } from './ideas';
import { faltanEnNumero } from './eventos';

export type ParaQuien = 'todos' | 'adultos' | 'estudiantes';

/** Un día visto en Guatemala. */
export type DiaGuatemala = { anio: number; mes: number; dia: number; mesDia: string; fecha: string };

type Momento = {
  id: string;
  para: ParaQuien;
  nota: (dia: DiaGuatemala) => string;
  estaActivo: (dia: DiaGuatemala) => boolean;
  ideas: readonly Idea[];
};

export type MomentoActivo = { id: string; nota: string; ideas: readonly Idea[] };

/** Fechas que cambian cada año (Semana Santa, puentes por feriado). Desde y hasta incluidos, en hora de Guatemala. */
export const FECHAS_DEL_ANIO: Record<'semana-santa' | 'puente', readonly { desde: string; hasta: string; nombre: string }[]> = {
  'semana-santa': [
    { desde: '2027-03-20', hasta: '2027-03-28', nombre: 'Semana Santa' },
  ],
  puente: [
    { desde: '2027-10-27', hasta: '2027-11-01', nombre: 'Puente de Todos los Santos' },
  ],
};

const DIA_GT = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'America/Guatemala' });
const DIAS_DE_QUINCENA_DESPUES = 2;  // el día de pago y los dos que le siguen

export function diaEnGuatemala(ahora: Date): DiaGuatemala {
  const fecha = DIA_GT.format(ahora);
  const [anio, mes, dia] = fecha.split('-').map(Number);
  return { anio, mes, dia, mesDia: fecha.slice(5), fecha };
}

/** Entre dos MM-DD, incluidos; si `desde` es mayor que `hasta`, la ventana cruza el año. */
function entre(desde: string, hasta: string): (d: DiaGuatemala) => boolean {
  return ({ mesDia }) => (desde <= hasta ? mesDia >= desde && mesDia <= hasta : mesDia >= desde || mesDia <= hasta);
}

function ultimoDiaDelMes({ anio, mes }: Pick<DiaGuatemala, 'anio' | 'mes'>): number {
  return new Date(Date.UTC(anio, mes, 0)).getUTCDate();
}

/** El 15 y el último día del mes, más los dos días que les siguen. */
export function esQuincena(d: DiaGuatemala): boolean {
  if (d.dia >= 15 && d.dia <= 15 + DIAS_DE_QUINCENA_DESPUES) return true;
  return d.dia === ultimoDiaDelMes(d) || d.dia <= DIAS_DE_QUINCENA_DESPUES;
}

function fechaDelAnio(tipo: keyof typeof FECHAS_DEL_ANIO, d: DiaGuatemala) {
  return FECHAS_DEL_ANIO[tipo].find((f) => d.fecha >= f.desde && d.fecha <= f.hasta);
}

/** El año del propósito: en diciembre ya se habla del que viene. */
const anioDelProposito = ({ anio, mes }: DiaGuatemala): number => (mes === 12 ? anio + 1 : anio);

const idea = (id: string, titulo: string, dia: Idea['dia'], hora: string, duracionMin: number): Idea =>
  ({ id, area: null, titulo, dia, hora, duracionMin });

/** La tabla. Los ids de las ideas viajan en el enlace (?idea=): nunca se cambian, solo se agregan. */
export const MOMENTOS: readonly Momento[] = [
  {
    id: 'proposito', para: 'todos', estaActivo: entre('12-26', '01-20'),
    nota: (d) => `Tu propósito ${anioDelProposito(d)}, con 4 más`,
    ideas: [
      idea('proposito-correr', 'Correr 5 km los sábados', 'sabado', '07:00', 60),
      idea('proposito-ingles', 'Practicar inglés una hora por semana', 'sabado', '10:00', 60),
      idea('proposito-caminar', 'Caminar el domingo temprano', 'domingo', '07:00', 60),
      idea('proposito-leer', 'Leer un libro al mes en club', 'domingo', '16:00', 60),
      idea('proposito-guitarra', 'Aprender guitarra con otros', 'sabado', '16:00', 120),
      idea('proposito-dibujar', 'Dibujar una vez por semana', 'domingo', '10:00', 120),
      idea('proposito-escribir', 'Escribir un poco cada semana', 'sabado', '10:00', 120),
    ],
  },
  {
    id: 'quincena', para: 'adultos', estaActivo: esQuincena, nota: () => 'Es quincena',
    ideas: [
      idea('quincena-almuerzo', 'Un almuerzo de quincena con gente nueva', 'sabado', '12:00', 120),
      idea('quincena-lugar-nuevo', 'Conocer un café nuevo en grupo', 'domingo', '10:00', 60),
    ],
  },
  {
    id: 'semana-santa', para: 'todos', estaActivo: (d) => !!fechaDelAnio('semana-santa', d), nota: () => 'Semana Santa',
    ideas: [
      idea('semana-santa-alfombras', 'Ver las alfombras de Semana Santa en grupo', 'domingo', '08:00', 120),
      idea('semana-santa-juegos', 'Una mañana de juegos de mesa en vacaciones', 'sabado', '10:00', 120),
    ],
  },
  {
    id: 'puente', para: 'todos', estaActivo: (d) => !!fechaDelAnio('puente', d),
    nota: (d) => fechaDelAnio('puente', d)?.nombre ?? 'Puente',
    ideas: [
      idea('puente-caminata', 'Un día de puente: una caminata', 'domingo', '08:00', 120),
      idea('puente-se-quedaron', 'Jugar algo con gente que también se quedó', 'sabado', '16:00', 120),
    ],
  },
  {
    id: 'carino', para: 'todos', estaActivo: entre('02-07', '02-14'), nota: () => 'Semana del Cariño',
    ideas: [
      idea('carino-cartas', 'Escribir cartas a mano para tus amigos, en un café', 'sabado', '16:00', 60),
      idea('carino-libros', 'Intercambiar libros que te gustaron', 'domingo', '10:00', 120),
    ],
  },
  {
    id: 'patria', para: 'todos', estaActivo: entre('09-08', '09-15'), nota: () => 'Mes de la patria',
    ideas: [
      idea('patria-loteria', 'Jugar lotería guatemalteca en un café', 'sabado', '16:00', 120),
      idea('patria-centro', 'Recorrer el Centro Histórico en septiembre', 'domingo', '09:00', 120),
    ],
  },
  {
    id: 'barriletes', para: 'todos', estaActivo: entre('10-24', '11-01'), nota: () => 'Barriletes',
    ideas: [
      idea('barriletes-armar', 'Armar barriletes en grupo', 'sabado', '10:00', 120),
      idea('barriletes-volar', 'Volar barriletes en un parque', 'domingo', '09:00', 120),
    ],
  },
  {
    id: 'diciembre', para: 'todos', estaActivo: entre('12-07', '12-24'), nota: () => 'Diciembre',
    ideas: [
      idea('diciembre-luces', 'Caminar a ver las luces de diciembre', 'sabado', '18:00', 120),
      idea('diciembre-villancicos', 'Cantar villancicos en un parque', 'domingo', '17:00', 60),
    ],
  },
  {
    id: 'vuelta-a-clases', para: 'estudiantes', estaActivo: entre('01-04', '01-17'), nota: () => 'Antes de volver a clases',
    ideas: [
      idea('clases-ultimo-sabado', 'El último sábado antes de volver a clases', 'sabado', '10:00', 120),
      idea('clases-repasar-ingles', 'Repasar inglés antes de volver a clases', 'sabado', '15:00', 60),
    ],
  },
];

/** Todas las ideas de momentos (para encontrar la de un enlace). */
export const IDEAS_DE_MOMENTOS: readonly Idea[] = MOMENTOS.flatMap((m) => m.ideas);

function lesToca(para: ParaQuien, esAdulto: boolean): boolean {
  return para === 'todos' || para === (esAdulto ? 'adultos' : 'estudiantes');
}

/** Los momentos que están pasando ahora (en hora de Guatemala) para esta persona, en el orden de la tabla. */
export function momentosActivos(ahora: Date, esAdulto: boolean): MomentoActivo[] {
  const dia = diaEnGuatemala(ahora);
  return MOMENTOS
    .filter((m) => lesToca(m.para, esAdulto) && m.estaActivo(dia))
    .map((m) => ({ id: m.id, nota: m.nota(dia), ideas: m.ideas }));
}

/**
 * "Mi propósito 2027" (s40-2): si quien organiza comparte unas ganas que nacieron de una idea de propósito,
 * mientras dura ese momento (26 dic a 20 ene, hora de Guatemala), el mensaje lo dice. Se reconoce por el título,
 * igual al de la idea: si lo cambió, ya son sus ganas y va el texto de siempre (null). Quien no organiza, también null.
 */
export function textoMiProposito(datos: { titulo: string; faltan: number; url: string; organizo: boolean }, ahora: Date): string | null {
  const proposito = MOMENTOS.find((m) => m.id === 'proposito');
  const dia = diaEnGuatemala(ahora);
  const titulo = datos.titulo.trim();
  if (!datos.organizo || !proposito?.estaActivo(dia) || !proposito.ideas.some((i) => i.titulo === titulo)) return null;
  const meta = datos.faltan > 0 ? `${faltanEnNumero(datos.faltan)}.` : '¡Ya se armó!';
  return `Mi propósito ${anioDelProposito(dia)}: ${titulo}. ${meta} ¿Te sumás? ${datos.url}`;
}

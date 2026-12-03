/**
 * IDEAS PARA ESTA SEMANA: sugerencias honestas para que DORA no luzca vacía (pedido de Adrián, 20 nov 2026).
 * Una idea NO es una ganas: no tiene persona, ni "Faltan N", ni "Yo también", y no crea nada sola.
 * Con un toque abre "Tengo ganas de…" ya lleno; la persona elige comunidad y lugar del catálogo, y lo
 * que envía pasa por las mismas reglas de siempre. Nada de perfiles falsos: rompería la convocatoria verificada.
 */
import type { DatosEvento } from './eventos';
import { aFechaGuatemala, decisionPara } from './eventos';

export type DiaSugerido = 'sabado' | 'domingo';

export type Idea = {
  id: string;
  area: string | null;  // id de AREAS (catalogos.ts); null = idea de siempre, para cualquiera
  titulo: string;       // el título con el que arranca el formulario
  dia: DiaSugerido;
  hora: string;         // HH:MM, hora de Guatemala
  duracionMin: number;
};

export type IdeaConFecha = Idea & { fecha: string; proposito?: number };  // proposito = el año nuevo al que apunta

/** Las ideas, una por área y unas de siempre. Los ids viajan en el enlace: nunca se cambian, solo se agregan. */
export const IDEAS: readonly Idea[] = [
  { id: 'acertijos', area: 'matematica', titulo: 'Resolver acertijos en un café', dia: 'sabado', hora: '16:00', duracionMin: 120 },
  { id: 'escritura', area: 'lenguaje', titulo: 'Taller de escritura en una biblioteca', dia: 'sabado', hora: '10:00', duracionMin: 120 },
  { id: 'centro-historico', area: 'sociales', titulo: 'Caminata por el Centro Histórico', dia: 'domingo', hora: '09:00', duracionMin: 120 },
  { id: 'aves', area: 'naturales', titulo: 'Observar aves en un parque', dia: 'domingo', hora: '07:00', duracionMin: 120 },
  { id: 'universo', area: 'fisica', titulo: 'Charla sobre el universo en un café', dia: 'sabado', hora: '17:00', duracionMin: 60 },
  { id: 'catar-cafe', area: 'quimica', titulo: 'Catar café y entender por qué sabe así', dia: 'sabado', hora: '10:00', duracionMin: 60 },
  { id: 'jardin-botanico', area: 'biologia', titulo: 'Recorrer un jardín botánico', dia: 'domingo', hora: '10:00', duracionMin: 120 },
  { id: 'ingles', area: 'ingles', titulo: 'Practicar inglés tomando un café', dia: 'sabado', hora: '16:00', duracionMin: 60 },
  { id: 'ia-en-grupo', area: 'tecnologia', titulo: 'Probar herramientas de IA en grupo', dia: 'sabado', hora: '15:00', duracionMin: 120 },
  { id: 'dibujar', area: 'arte', titulo: 'Dibujar juntos en un parque', dia: 'domingo', hora: '10:00', duracionMin: 120 },
  { id: 'guitarra', area: 'musica', titulo: 'Tocar guitarra en grupo', dia: 'sabado', hora: '17:00', duracionMin: 120 },
  { id: 'salsa', area: 'baile', titulo: 'Clase de salsa para principiantes', dia: 'sabado', hora: '18:00', duracionMin: 60 },
  { id: 'club-lectura', area: 'lectura', titulo: 'Club de lectura en un café', dia: 'domingo', hora: '16:00', duracionMin: 60 },
  { id: 'correr-5k', area: 'deporte', titulo: 'Correr 5 km', dia: 'sabado', hora: '07:00', duracionMin: 60 },
  { id: 'ideas-de-negocio', area: 'emprende', titulo: 'Contar ideas de negocio con un café', dia: 'sabado', hora: '10:00', duracionMin: 60 },
  { id: 'voluntariado', area: 'comunidad', titulo: 'Voluntariado de un sábado', dia: 'sabado', hora: '08:00', duracionMin: 120 },
  { id: 'ajedrez', area: null, titulo: 'Jugar ajedrez en un café', dia: 'sabado', hora: '16:00', duracionMin: 120 },
  { id: 'fut-5', area: null, titulo: 'Fut 5', dia: 'domingo', hora: '09:00', duracionMin: 60 },
  { id: 'caminata', area: null, titulo: 'Caminata por la mañana', dia: 'sabado', hora: '08:00', duracionMin: 120 },
];

/** Ideas de propósito de año nuevo. Los ids viajan en el enlace: nunca se cambian, solo se agregan. */
export const IDEAS_DE_PROPOSITO: readonly Idea[] = [
  { id: 'proposito-correr', area: null, titulo: 'Correr 5 km los sábados', dia: 'sabado', hora: '07:00', duracionMin: 60 },
  { id: 'proposito-ingles', area: null, titulo: 'Practicar inglés una hora por semana', dia: 'sabado', hora: '10:00', duracionMin: 60 },
  { id: 'proposito-caminar', area: null, titulo: 'Caminar el domingo temprano', dia: 'domingo', hora: '07:00', duracionMin: 60 },
  { id: 'proposito-leer', area: null, titulo: 'Leer un libro al mes en club', dia: 'domingo', hora: '16:00', duracionMin: 60 },
  { id: 'proposito-guitarra', area: null, titulo: 'Aprender guitarra con otros', dia: 'sabado', hora: '16:00', duracionMin: 120 },
  { id: 'proposito-dibujar', area: null, titulo: 'Dibujar una vez por semana', dia: 'domingo', hora: '10:00', duracionMin: 120 },
  { id: 'proposito-escribir', area: null, titulo: 'Escribir un poco cada semana', dia: 'sabado', hora: '10:00', duracionMin: 120 },
];

/** Cuántas tarjetas lleva el carrusel; de tus intereses, como mucho una menos (siempre se mezcla algo distinto). */
export const IDEAS_EN_CARRUSEL = 5;
const MAXIMO_DE_TUS_INTERESES = IDEAS_EN_CARRUSEL - 1;
const MAXIMO_DE_PROPOSITO = 3;  // en temporada, las primeras tres; el resto sigue siendo de tus intereses y distintas
const PROPOSITO_DESDE = '12-26';
const PROPOSITO_HASTA = '01-20';
const NUMERO_DIA: Record<DiaSugerido, number> = { sabado: 6, domingo: 0 };
const DIA_GT = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'America/Guatemala' });
const UN_DIA = 86_400_000;
const CUANDO_GT = new Intl.DateTimeFormat('es-GT', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'America/Guatemala' });

export const buscarIdea = (id: string): Idea | undefined => [...IDEAS, ...IDEAS_DE_PROPOSITO].find((i) => i.id === id);

/** El año nuevo al que apuntan las ideas de propósito (del 26 dic al 20 ene en Guatemala), o null fuera de esas fechas. */
export function temporadaDeProposito(ahora: Date): number | null {
  const [anio, mes, dia] = DIA_GT.format(ahora).split('-');
  const mesDia = `${mes}-${dia}`;
  if (mesDia >= PROPOSITO_DESDE) return Number(anio) + 1;
  if (mesDia <= PROPOSITO_HASTA) return Number(anio);
  return null;
}

/** Las ideas de propósito con su fecha sugerida; vacío fuera de temporada. */
export function ideasDeProposito(ahora: Date): IdeaConFecha[] {
  const anio = temporadaDeProposito(ahora);
  if (anio === null) return [];
  return IDEAS_DE_PROPOSITO.map((i) => ({ ...i, fecha: fechaSugerida(i, ahora), proposito: anio }));
}

/** El próximo sábado o domingo (en Guatemala) al que todavía le da tiempo para decidir si se arma. */
export function fechaSugerida(idea: Pick<Idea, 'dia' | 'hora'>, ahora: Date): string {
  const hoy = new Date(`${DIA_GT.format(ahora)}T00:00:00Z`);
  for (let dias = 0; ; dias++) {
    const dia = new Date(hoy.getTime() + dias * UN_DIA);
    if (dia.getUTCDay() !== NUMERO_DIA[idea.dia]) continue;
    const fecha = dia.toISOString().slice(0, 10);
    const inicia = aFechaGuatemala(fecha, idea.hora);
    if (inicia && decisionPara('presencial', inicia) > ahora) return fecha;
  }
}

/** Cómo se lee el día sugerido en la tarjeta: "Sábado 28 nov. · 16:00". */
export function cuandoLaIdea(idea: Pick<IdeaConFecha, 'fecha' | 'hora'>): string {
  const inicia = aFechaGuatemala(idea.fecha, idea.hora);
  if (!inicia) return '';
  const dia = CUANDO_GT.format(inicia).replace(',', '');
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)} · ${idea.hora}`;
}

/** Las ideas del carrusel: en temporada, primero unas de propósito; después las de tus intereses (en tu orden) y distintas, sin repetir. */
export function ideasParaPersona(intereses: readonly string[], ahora: Date = new Date()): IdeaConFecha[] {
  const deProposito = ideasDeProposito(ahora).slice(0, MAXIMO_DE_PROPOSITO);
  return [...deProposito, ...ideasDeSiempre(intereses, ahora)].slice(0, IDEAS_EN_CARRUSEL);
}

function ideasDeSiempre(intereses: readonly string[], ahora: Date): IdeaConFecha[] {
  const tuyas = [...new Set(intereses)]
    .map((area) => IDEAS.find((i) => i.area === area))
    .filter((i): i is Idea => !!i)
    .slice(0, MAXIMO_DE_TUS_INTERESES);
  const distintas = [...IDEAS.filter((i) => i.area === null), ...IDEAS.filter((i) => i.area !== null)]
    .filter((i) => !tuyas.includes(i));
  return [...tuyas, ...distintas].slice(0, IDEAS_EN_CARRUSEL).map((i) => ({ ...i, fecha: fechaSugerida(i, ahora) }));
}

/** Con qué arranca "Tengo ganas de…" desde una idea: título, día y hora sugeridos. Lugar y comunidad los elige la persona. */
export function llenarDesdeIdea(idea: Idea, ahora: Date = new Date()): Partial<DatosEvento> {
  return {
    titulo: idea.titulo,
    modalidad: 'presencial',
    fecha: fechaSugerida(idea, ahora),
    hora: idea.hora,
    duracionMin: String(idea.duracionMin),
  };
}

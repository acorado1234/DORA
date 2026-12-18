/**
 * IDEAS PARA ESTA SEMANA: sugerencias honestas para que DORA no luzca vacía (pedido de Adrián, 20 nov 2026).
 * Una idea NO es una ganas: no tiene persona, ni "Faltan N", ni "Yo también", y no crea nada sola.
 * Con un toque abre "Tengo ganas de…" ya lleno; la persona elige comunidad y lugar del catálogo, y lo
 * que envía pasa por las mismas reglas de siempre. Nada de perfiles falsos: rompería la convocatoria verificada.
 */
import type { DatosEvento } from './eventos';
import { aFechaGuatemala, decisionPara } from './eventos';
import { IDEAS_DE_MOMENTOS, momentosActivos } from './momentos';

export type DiaSugerido = 'sabado' | 'domingo';

export type Idea = {
  id: string;
  area: string | null;  // id de AREAS (catalogos.ts); null = idea de siempre, para cualquiera
  titulo: string;       // el título con el que arranca el formulario
  dia: DiaSugerido;
  hora: string;         // HH:MM, hora de Guatemala
  duracionMin: number;
};

export type IdeaConFecha = Idea & { fecha: string; momento?: string };  // momento = la nota del momento de Guatemala (dominio/momentos.ts)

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

/** Cuántas tarjetas lleva el carrusel; de tus intereses, como mucho una menos (siempre se mezcla algo distinto). */
export const IDEAS_EN_CARRUSEL = 5;
const MAXIMO_DE_TUS_INTERESES = IDEAS_EN_CARRUSEL - 1;
const MAXIMO_DEL_MOMENTO = 3;  // con un momento activo, las primeras tres; el resto sigue siendo de tus intereses y distintas
const NUMERO_DIA: Record<DiaSugerido, number> = { sabado: 6, domingo: 0 };
const DIA_GT = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'America/Guatemala' });
const UN_DIA = 86_400_000;
const CUANDO_GT = new Intl.DateTimeFormat('es-GT', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'America/Guatemala' });

export const buscarIdea = (id: string): Idea | undefined => [...IDEAS, ...IDEAS_DE_MOMENTOS].find((i) => i.id === id);

/** Las ideas de los momentos activos, turnándose entre momentos (una de cada uno, después la segunda…), con su nota. */
export function ideasDelMomento(ahora: Date, esAdulto: boolean): IdeaConFecha[] {
  const activos = momentosActivos(ahora, esAdulto);
  const vueltas = Math.max(0, ...activos.map((m) => m.ideas.length));
  const turnadas = Array.from({ length: vueltas }, (_, vuelta) =>
    activos.flatMap((m) => (m.ideas[vuelta] ? [{ ...m.ideas[vuelta], momento: m.nota }] : [])));
  return turnadas.flat().slice(0, MAXIMO_DEL_MOMENTO).map((i) => ({ ...i, fecha: fechaSugerida(i, ahora) }));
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

/** Las ideas del carrusel: primero las del momento de Guatemala que está pasando; después las de tus intereses (en tu orden) y distintas, sin repetir. */
export function ideasParaPersona(intereses: readonly string[], ahora: Date = new Date(), esAdulto = true): IdeaConFecha[] {
  return [...ideasDelMomento(ahora, esAdulto), ...ideasDeSiempre(intereses, ahora)].slice(0, IDEAS_EN_CARRUSEL);
}

function ideasDeSiempre(intereses: readonly string[], ahora: Date): IdeaConFecha[] {
  return ordenarPorIntereses(IDEAS, intereses, MAXIMO_DE_TUS_INTERESES)
    .slice(0, IDEAS_EN_CARRUSEL).map((i) => ({ ...i, fecha: fechaSugerida(i, ahora) }));
}

/** Primero las de tus intereses (en tu orden, hasta `maximoTuyas`); después las que son para cualquiera y las demás. */
export function ordenarPorIntereses(ideas: readonly Idea[], intereses: readonly string[], maximoTuyas: number): Idea[] {
  const tuyas = [...new Set(intereses)]
    .map((area) => ideas.find((i) => i.area === area))
    .filter((i): i is Idea => !!i)
    .slice(0, maximoTuyas);
  const distintas = [...ideas.filter((i) => i.area === null), ...ideas.filter((i) => i.area !== null)]
    .filter((i) => !tuyas.includes(i));
  return [...tuyas, ...distintas];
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

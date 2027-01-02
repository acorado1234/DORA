/**
 * EVENTOS (reglas): en qué estado está un evento según sus inscritos y la hora.
 * Es la misma regla del prototipo (datos/eventos.js), ahora tipada y probada.
 *
 *   despegando → todavía no llega al mínimo y falta para la decisión
 *   confirmado → llegó al mínimo: se hace (y acepta tardíos hasta ultimaInscripcion)
 *   lleno      → llegó al máximo de cupos
 *   falta_uno  → ya se había armado, alguien dijo "No puedo" después de la decisión y quedó bajo el mínimo:
 *                otra persona puede tomar el lugar hasta ultimaInscripcion (s47-1, igual a la base)
 *   apagado    → llegó la hora de la decisión (cierraEn) sin haberse armado, o se quedó corto al cerrar la inscripción
 *   realizado  → terminó habiendo llegado al mínimo
 *   cancelado  → lo canceló quien organiza
 *
 * Las reglas de fuego (docs/SEGURIDAD.md) también las cumple la base:
 * migraciones 20261020160000_reglas_de_fuego_eventos.sql y 20261020190000_decision_24h_y_tardios.sql.
 */

import { esDeTuZona } from './zonas';
import { caeEnHoraDora, type HoraDora } from './horas-dora';
import { MINIMO_DESCONOCIDOS } from './minimos';
import { avisoEnEnlace, avisoEnTexto, ocultarNumeros } from './contacto';
import { esEnlaceValido, limpiarEnlace } from './enlaces';
import { esIdValido } from './ids';
import { errorDelCosto, esCostoValido } from './costo';
import { errorEnLoQueHaceFalta } from './hace-falta';

/** Mínimo al crear unas ganas: el de presencial entre desconocidos (dominio/minimos.ts, igual a la base). */
export const MINIMO_EVENTO = MINIMO_DESCONOCIDOS;

/** Un presencial decide si se hace (llegó o no al mínimo) al menos estas horas antes de empezar. */
export const HORAS_DECISION_PRESENCIAL = 24;

/** Si ya llegó al mínimo, a un presencial se suma gente hasta esta cantidad de minutos antes (a un virtual, hasta que empieza). */
export const MINUTOS_ULTIMA_INSCRIPCION_PRESENCIAL = 60;

export type EstadoEvento = 'despegando' | 'confirmado' | 'lleno' | 'falta_uno' | 'apagado' | 'realizado' | 'cancelado';

export type EventoParaReglas = {
  modalidad: 'presencial' | 'virtual';
  iniciaEn: Date;
  duracionMin: number;
  /** Hora de la decisión: si a esta hora no llegó al mínimo, se apaga. */
  cierraEn: Date;
  /** Con cuántas se arma: el mínimo según riesgo que calcula la base (minimo_efectivo), o más si quien organiza lo pidió. */
  minimo: number;
  maximo: number | null;
  cancelado: boolean;
  /** Suma de cupos de todas las inscripciones (una persona puede apartar varios). */
  inscritos: number;
  /** ¿Ya hubo "Se armó" alguna vez? (la base: se_armo(), por el aviso). Ausente = no. */
  seArmo?: boolean;
};

export function terminaEn(e: Pick<EventoParaReglas, 'iniciaEn' | 'duracionMin'>): Date {
  return new Date(e.iniciaEn.getTime() + e.duracionMin * 60_000);
}

export function estadoEvento(e: EventoParaReglas, ahora: Date = new Date()): EstadoEvento {
  if (e.cancelado) return 'cancelado';
  const llegoAlMinimo = e.inscritos >= e.minimo;
  if (ahora > terminaEn(e)) return llegoAlMinimo ? 'realizado' : 'apagado';
  if (llegoAlMinimo) return e.maximo !== null && e.inscritos >= e.maximo ? 'lleno' : 'confirmado';
  if (ahora > e.cierraEn) return e.seArmo && ahora <= ultimaInscripcion(e) ? 'falta_uno' : 'apagado';
  return 'despegando';
}

/** Un evento "vivo" todavía acepta o espera gente. */
export function estaVivo(estado: EstadoEvento): boolean {
  return estado === 'despegando' || estado === 'confirmado' || estado === 'lleno' || estado === 'falta_uno';
}

/** Hasta qué hora se puede sumar alguien a un evento que ya llegó a su mínimo (igual a la base). */
export function ultimaInscripcion(e: Pick<EventoParaReglas, 'modalidad' | 'iniciaEn'>): Date {
  const margen = e.modalidad === 'presencial' ? MINUTOS_ULTIMA_INSCRIPCION_PRESENCIAL * 60_000 : 0;
  return new Date(e.iniciaEn.getTime() - margen);
}

/** ¿Se puede inscribir alguien más? Antes de la decisión, sí; después, solo si ya se armó (aunque falte uno). */
export function aceptaInscripciones(e: EventoParaReglas, ahora: Date = new Date()): boolean {
  const estado = estadoEvento(e, ahora);
  if (estado === 'despegando' || estado === 'falta_uno') return true;
  return estado === 'confirmado' && ahora <= ultimaInscripcion(e);
}

/** Cuántos faltan para llegar al mínimo (0 si ya llegó). */
export function faltanParaDespegar(e: Pick<EventoParaReglas, 'minimo' | 'inscritos'>): number {
  return Math.max(0, e.minimo - e.inscritos);
}

/** Lo más tarde que puede ser la decisión de un presencial que empieza a esta hora. */
export function decisionMasTardePresencial(iniciaEn: Date): Date {
  return new Date(iniciaEn.getTime() - HORAS_DECISION_PRESENCIAL * 3_600_000);
}

// ===== crear un evento =====

/** Un virtual decide si se hace estas horas antes de empezar. */
export const HORAS_DECISION_VIRTUAL = 2;
export const TITULO_EVENTO_MIN = 3;
export const TITULO_EVENTO_MAX = 120;
export const DESCRIPCION_EVENTO_MAX = 2000;
export const PROPOSITO_MIN = 20;
export const PROPOSITO_MAX = 500;
export const MINIMO_EVENTO_MAX = 1000;
export const DURACIONES = [
  { minutos: 60, nombre: '1 hora' },
  { minutos: 90, nombre: '1 h 30' },
  { minutos: 120, nombre: '2 horas' },
  { minutos: 180, nombre: '3 horas' },
  { minutos: 240, nombre: '4 horas' },
] as const;

export type Modalidad = EventoParaReglas['modalidad'];

export type DatosEvento = {
  titulo: string;
  descripcion: string;
  modalidad: string;
  fecha: string;       // AAAA-MM-DD, hora de Guatemala
  hora: string;        // HH:MM
  duracionMin: string;
  minimo: string;
  maximo: string;      // vacío = sin máximo
  lugarId: string;     // presencial
  puntoEncuentro: string; // presencial, opcional: "En la entrada, mesa del fondo". Solo lo ven quienes se suman.
  enlace: string;      // virtual, opcional
  haceFalta: string;   // opcional: "balón" (dominio/hace-falta.ts). Solo lo ven quienes se suman.
  proposito: string;   // solo el primer presencial
  costo: string;       // gratis | poco | medio (dominio/costo.ts); hay que elegir
};
export type ErroresEvento = Partial<Record<keyof DatosEvento, string>>;

export const PUNTO_ENCUENTRO_MIN = 3;
export const PUNTO_ENCUENTRO_MAX = 120;

/** El punto de encuentro es opcional; si se escribe, va de 3 a 120 letras y sin chats ni grupos (igual que la base). */
export function validarPuntoEncuentro(texto: string): string | null {
  const limpio = texto.replace(/\s+/g, ' ').trim();
  if (!limpio) return null;
  if (limpio.length < PUNTO_ENCUENTRO_MIN) return 'Contalo en al menos 3 letras.';
  if (limpio.length > PUNTO_ENCUENTRO_MAX) return `Máximo ${PUNTO_ENCUENTRO_MAX} letras.`;
  return avisoEnTexto(limpio);
}

/** Lo que se guarda: sin espacios de más y con los números ocultos. Vacío = sin punto. */
export function prepararPuntoEncuentro(texto: string): string {
  return ocultarNumeros(texto.replace(/\s+/g, ' ').trim());
}

/** Guatemala no cambia de horario: siempre UTC-6. */
export function aFechaGuatemala(fecha: string, hora: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !/^\d{2}:\d{2}$/.test(hora)) return null;
  const d = new Date(`${fecha}T${hora}:00-06:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** La hora de la decisión: 24 h antes en un presencial, 2 h antes en un virtual. */
export function decisionPara(modalidad: Modalidad, iniciaEn: Date): Date {
  return modalidad === 'presencial'
    ? decisionMasTardePresencial(iniciaEn)
    : new Date(iniciaEn.getTime() - HORAS_DECISION_VIRTUAL * 3_600_000);
}

function agregar(e: ErroresEvento, campo: keyof DatosEvento, aviso: string | null) {
  if (aviso) e[campo] = aviso;
}

function aEntero(texto: string): number | null {
  return /^\d+$/.test(texto.trim()) ? Number(texto.trim()) : null;
}

/** Lo que de verdad se guarda: los números escritos salen como [número oculto] (como en el muro). */
export function prepararEvento(d: DatosEvento): DatosEvento {
  return {
    ...d,
    titulo: ocultarNumeros(d.titulo),
    descripcion: ocultarNumeros(d.descripcion),
    puntoEncuentro: ocultarNumeros(d.puntoEncuentro),
    proposito: ocultarNumeros(d.proposito),
  };
}

// ===== qué y de qué se trata (al crear y al editar) =====

/** Lo único que se edita de unas ganas ya tiradas. Fecha, lugar y mínimo no: quien se sumó dijo sí a eso. */
export type QueYDeQue = { titulo: string; descripcion: string };
export type ErroresQueYDeQue = Partial<Record<keyof QueYDeQue, string>>;

/** El nombre (3 a 120 letras) y la descripción (hasta 2000), sin chats ni grupos de afuera. */
export function validarQueYDeQue(d: QueYDeQue): ErroresQueYDeQue {
  const e: ErroresQueYDeQue = {};
  const titulo = d.titulo.replace(/\s+/g, ' ').trim();
  if (titulo.length < TITULO_EVENTO_MIN) e.titulo = 'Ponele un nombre de al menos 3 letras.';
  else if (titulo.length > TITULO_EVENTO_MAX) e.titulo = `Máximo ${TITULO_EVENTO_MAX} letras.`;
  if (d.descripcion.trim().length > DESCRIPCION_EVENTO_MAX) e.descripcion = `Máximo ${DESCRIPCION_EVENTO_MAX} letras.`;
  else agregar(e, 'descripcion', avisoEnTexto(d.descripcion));
  agregar(e, 'titulo', e.titulo ? null : avisoEnTexto(titulo));
  return e;
}

/** Lo que se guarda al editar: espacios limpios y los números como [número oculto]. */
export function prepararQueYDeQue(d: QueYDeQue): { titulo: string; descripcion: string | null } {
  return {
    titulo: ocultarNumeros(d.titulo.replace(/\s+/g, ' ').trim()),
    descripcion: ocultarNumeros(d.descripcion.trim()) || null,
  };
}

/**
 * Revisa lo que escribió quien organiza. `pideProposito` es true en su primer presencial
 * (la base lo deja esperando revisión y necesita saber por qué y para quién es).
 * `lugarDelMapa` es true si eligió un lugar nuevo del mapa (todavía no tiene id del catálogo).
 */
export function validarEvento(d: DatosEvento, opciones: { pideProposito: boolean; lugarDelMapa?: boolean; ahora?: Date }): ErroresEvento {
  const ahora = opciones.ahora ?? new Date();
  const e: ErroresEvento = validarQueYDeQue(d);

  const modalidad = d.modalidad === 'presencial' || d.modalidad === 'virtual' ? d.modalidad : null;
  if (!modalidad) e.modalidad = 'Elegí si es presencial o virtual.';

  const inicia = aFechaGuatemala(d.fecha, d.hora);
  if (!inicia) e.fecha = 'Elegí el día y la hora.';
  else if (modalidad && decisionPara(modalidad, inicia) <= ahora) {
    e.fecha = modalidad === 'presencial'
      ? 'Un presencial se arma con más de un día de anticipación: así hay tiempo de llegar a 5.'
      : 'Un virtual se arma con más de 2 horas de anticipación.';
  }

  if (!DURACIONES.some((x) => String(x.minutos) === d.duracionMin)) e.duracionMin = 'Elegí cuánto dura.';
  agregar(e, 'costo', errorDelCosto(d.costo));

  const minimo = aEntero(d.minimo);
  if (minimo === null || minimo < MINIMO_EVENTO) e.minimo = `El mínimo es ${MINIMO_EVENTO}: todo arranca con ${MINIMO_EVENTO}.`;
  else if (minimo > MINIMO_EVENTO_MAX) e.minimo = `Máximo ${MINIMO_EVENTO_MAX}.`;
  if (d.maximo.trim()) {
    const maximo = aEntero(d.maximo);
    if (maximo === null || (minimo !== null && maximo < minimo)) e.maximo = 'El cupo tiene que ser igual o mayor que el mínimo.';
  }

  agregar(e, 'haceFalta', errorEnLoQueHaceFalta(d.haceFalta));

  if (modalidad === 'virtual') {
    const enlace = limpiarEnlace(d.enlace);
    if (enlace && !esEnlaceValido(enlace)) e.enlace = 'Ese enlace no se ve bien. Probá copiarlo otra vez.';
    else if (enlace) agregar(e, 'enlace', avisoEnEnlace(enlace));
  }

  if (modalidad === 'presencial') {
    if (!esIdValido(d.lugarId) && !opciones.lugarDelMapa) e.lugarId = 'Buscá y elegí un lugar público de la lista.';
    agregar(e, 'puntoEncuentro', validarPuntoEncuentro(d.puntoEncuentro));
    const proposito = d.proposito.trim();
    if (opciones.pideProposito && proposito.length < PROPOSITO_MIN) {
      e.proposito = 'Contanos en una o dos frases por qué y para quién es (es tu primer presencial).';
    } else if (proposito.length > PROPOSITO_MAX) e.proposito = `Máximo ${PROPOSITO_MAX} letras.`;
  }
  return e;
}

const FORMATO_FECHA = new Intl.DateTimeFormat('es-GT', {
  weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guatemala',
});

const FORMATO_HORA = new Intl.DateTimeFormat('es-GT', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guatemala' });

/** "10:00", en hora de Guatemala. */
export function horaCorta(fecha: Date): string {
  return FORMATO_HORA.format(fecha);
}

/** "sáb 25 oct · 10:00" */
function partesDeFecha(fecha: Date): Record<string, string> {
  return Object.fromEntries(FORMATO_FECHA.formatToParts(fecha).map((p) => [p.type, p.value.replace('.', '')]));
}

export function fechaCorta(fecha: Date): string {
  const partes = partesDeFecha(fecha);
  return `${diaDeFecha(fecha)} · ${partes.hour}:${partes.minute}`;
}

/** "sáb 14 nov": el día, sin la hora (hora de Guatemala). */
export function diaDeFecha(fecha: Date): string {
  const partes = partesDeFecha(fecha);
  return `${partes.weekday} ${partes.day} ${partes.month}`;
}

/** Regla de fuego 3: el primer presencial de cada organizador lo revisa una persona, en menos de 24 h. */
export const HORAS_PROMESA_REVISION = 24;

export type EsperaRevision = { horas: number; vencida: boolean; texto: string };

/** Cuánto lleva esperando una revisión y si ya se pasó de la promesa de 24 h. */
export function esperaDeRevision(creado: Date, ahora: Date = new Date()): EsperaRevision {
  const horas = Math.max(0, Math.floor((ahora.getTime() - creado.getTime()) / 3_600_000));
  const vencida = horas >= HORAS_PROMESA_REVISION;
  if (vencida) return { horas, vencida, texto: `Esperando ${horas} h · ya pasó de 24 h` };
  const lleva = horas === 0 ? 'Recién llegó' : `Esperando ${horas} h`;
  return { horas, vencida, texto: `${lleva} · quedan ${HORAS_PROMESA_REVISION - horas} h` };
}

// ===== Mi semana =====

const DIA_GUATEMALA = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'America/Guatemala' });

function diaEnGuatemala(fecha: Date): string {
  return DIA_GUATEMALA.format(fecha);
}

/** "Hoy a las 10:00", "Mañana a las 15:30" o "sáb 25 oct · 10:00", en hora de Guatemala. */
export function cuandoEs(iniciaEn: Date, ahora: Date = new Date()): string {
  const dia = diaEnGuatemala(iniciaEn);
  if (dia === diaEnGuatemala(ahora)) return `Hoy a las ${horaCorta(iniciaEn)}`;
  if (dia === diaEnGuatemala(new Date(ahora.getTime() + 24 * 3_600_000))) return `Mañana a las ${horaCorta(iniciaEn)}`;
  return fechaCorta(iniciaEn);
}

/** Unas ganas se ven (y se pueden guardar o compartir) si no necesitaban revisión o ya la aprobaron. */
export function estaPublicada(revision: string): boolean {
  return revision === 'no_requiere' || revision === 'aprobada';
}

export type MiSemana<T> = { seArmo: T[]; porArmarse: T[] };

/**
 * Las ganas de una persona desde ahora: las que ya se armaron y las que todavía esperan
 * (incluidas las que están en revisión). Las apagadas, canceladas o ya terminadas no salen.
 */
export function agruparMiSemana<T extends EventoParaReglas>(eventos: T[], ahora: Date = new Date()): MiSemana<T> {
  const enOrden = [...eventos].sort((a, b) => a.iniciaEn.getTime() - b.iniciaEn.getTime());
  const seArmo: T[] = [];
  const porArmarse: T[] = [];
  for (const e of enOrden) {
    const estado = estadoEvento(e, ahora);
    if (estado === 'confirmado' || estado === 'lleno') seArmo.push(e);
    else if (estado === 'despegando' || estado === 'falta_uno') porArmarse.push(e);
  }
  return { seArmo, porArmarse };
}

// ===== Cerca: ganas por armarse que te pueden gustar =====

export const CERCA_MAXIMO = 10;
/** De cada 10, 2 son "algo distinto": ni de tus comunidades ni de tus intereses. */
export const CERCA_DISTINTAS = 2;

/** `zona`: la del lugar de las ganas (si se sabe). */
export type GanasParaCerca = EventoParaReglas & { comunidadId: string | null; area: string | null; zona?: string | null };
/** `zona`: la que la persona eligió en su perfil (opcional). */
/** horasDora: las horas de DORA de tu zona; entre las de tu zona, las que caen en una van primero (s7-3). */
export type AfinidadCerca = { misComunidades: Set<string>; intereses: string[]; zona?: string | null; horasDora?: HoraDora[] };

/** Cuánto te puede interesar: tu comunidad pesa más que tu interés, y ambos más que la fecha. */
export function puntajeCerca(e: GanasParaCerca, afinidad: AfinidadCerca, ahora: Date = new Date()): number {
  const tuya = e.comunidadId !== null && afinidad.misComunidades.has(e.comunidadId);
  const teInteresa = e.area !== null && afinidad.intereses.includes(e.area);
  const dias = Math.max(0, (e.iniciaEn.getTime() - ahora.getTime()) / 86_400_000);
  const pronto = Math.max(0, 14 - dias);
  const faltan = faltanParaDespegar(e);
  const casiSeArma = faltan <= 2 ? 6 : 0;
  return (tuya ? 100 : 0) + (teInteresa ? 50 : 0) + pronto * 2 + casiSeArma;
}

/** Las ganas que todavía se pueden armar: por armarse y con inscripciones abiertas. */
function sePuedenArmar<T extends EventoParaReglas>(ganas: T[], ahora: Date): T[] {
  return ganas.filter((e) => estadoEvento(e, ahora) === 'despegando' && aceptaInscripciones(e, ahora));
}

/**
 * Las ganas de Cerca: solo las que todavía se pueden armar, hasta 10, ~8 de lo tuyo y 2 distintas.
 * Si no hay suficientes de un lado, se completa con el otro. Dentro de cada lado, las de tu zona van primero
 * y, entre esas, las que caen en una hora de DORA (sin esconder las demás; sin horas, igual que siempre).
 */
export function elegirCerca<T extends GanasParaCerca>(ganas: T[], afinidad: AfinidadCerca, ahora: Date = new Date()): T[] {
  const conPuntaje = sePuedenArmar(ganas, ahora)
    .map((e) => ({ e, p: puntajeCerca(e, afinidad, ahora) }))
    .map((x) => ({ ...x, z: esDeTuZona(x.e.zona, afinidad.zona) ? 1 : 0 }))
    .map((x) => ({ ...x, h: x.z === 1 && caeEnHoraDora(x.e.iniciaEn, afinidad.horasDora ?? []) ? 1 : 0 }))
    .sort((a, b) => b.z - a.z || b.h - a.h || b.p - a.p || a.e.iniciaEn.getTime() - b.e.iniciaEn.getTime());
  const esCercana = (e: T) => (e.comunidadId !== null && afinidad.misComunidades.has(e.comunidadId)) || (e.area !== null && afinidad.intereses.includes(e.area));
  const cercanas = conPuntaje.filter((x) => esCercana(x.e)).map((x) => x.e);
  const distintas = conPuntaje.filter((x) => !esCercana(x.e)).map((x) => x.e);
  const cuantasDistintas = Math.min(CERCA_DISTINTAS, distintas.length, CERCA_MAXIMO);
  const elegidas = [...cercanas.slice(0, CERCA_MAXIMO - cuantasDistintas), ...distintas.slice(0, cuantasDistintas)];
  const faltan = CERCA_MAXIMO - elegidas.length;
  if (faltan > 0) elegidas.push(...distintas.slice(cuantasDistintas, cuantasDistintas + faltan));
  return elegidas;
}

// ===== Primeras ganas de tu zona: para quien todavía no tiene ganas =====

/** Cuántas ganas de tu zona se muestran arriba de Cerca a quien recién llega. */
export const PRIMERAS_DE_TU_ZONA = 3;

/**
 * Para quien llega sin ganas: entre las que se pueden armar, primero las de su zona;
 * dentro de eso, las más cerca de armarse (le faltan menos) y, si empatan, la más próxima.
 */
export function ordenParaRecienLlegado<T extends GanasParaCerca>(ganas: T[], zona: string | null | undefined, ahora: Date = new Date()): T[] {
  const enTuZona = (e: T) => (esDeTuZona(e.zona, zona) ? 0 : 1);
  return [...sePuedenArmar(ganas, ahora)].sort((a, b) =>
    enTuZona(a) - enTuZona(b) || faltanParaDespegar(a) - faltanParaDespegar(b) || a.iniciaEn.getTime() - b.iniciaEn.getTime());
}

/** Las que van en el bloque "ya están esperando gente en tu zona": solo de tu zona, hasta 3. Sin zona, ninguna. */
export function primerasDeTuZona<T extends GanasParaCerca>(ganas: T[], zona: string | null | undefined, ahora: Date = new Date()): T[] {
  return ordenParaRecienLlegado(ganas, zona, ahora).filter((e) => esDeTuZona(e.zona, zona)).slice(0, PRIMERAS_DE_TU_ZONA);
}

// ===== Cuando faltan pocas =====

/** Si a quien ya va le conviene traer a alguien: faltan 1 o 2 (armándose o tras un "No puedo") y todavía se puede sumar gente. Devuelve cuántas faltan. */
export function tarjetaFaltanPocas(e: EventoParaReglas, inscrito: boolean, ahora: Date = new Date()): number | null {
  const estado = estadoEvento(e, ahora);
  if (!inscrito || (estado !== 'despegando' && estado !== 'falta_uno') || !aceptaInscripciones(e, ahora)) return null;
  const faltan = faltanParaDespegar(e);
  return faltan === 1 || faltan === 2 ? faltan : null;
}

/** El mensaje para WhatsApp: qué, cuándo y la zona (nunca el lugar exacto) y el enlace a las ganas. */
export function textoTraeAAlguien(datos: { titulo: string; iniciaEn: Date; zona: string | null; faltan: number; url: string }): string {
  const donde = datos.zona ? ` en ${datos.zona}` : '';
  return `${faltanEnNumero(datos.faltan)} para armar ${datos.titulo} el ${fechaCorta(datos.iniciaEn)}${donde}. ¿Te sumás? ${datos.url}`;
}

// ===== Se liberó un lugar (s47-2) =====

/**
 * Unas ganas que ya se armaron y quedaron cortas por un "No puedo" después de la decisión: cuántos lugares
 * hay que tomar y hasta qué hora (la última inscripción). Nunca dice quién se bajó: solo recibe el evento.
 */
export function lugarLiberado(e: EventoParaReglas, ahora: Date = new Date()): { faltan: number; hasta: Date } | null {
  if (estadoEvento(e, ahora) !== 'falta_uno') return null;
  return { faltan: faltanParaDespegar(e), hasta: ultimaInscripcion(e) };
}

/** "Falta 1: se liberó un lugar" o "Faltan 2: se liberaron 2 lugares". */
export function textoSeLiberoUnLugar(faltan: number): string {
  return faltan === 1 ? 'Falta 1: se liberó un lugar' : `Faltan ${faltan}: se liberaron ${faltan} lugares`;
}

/** La hora límite, clara y sin rodeos: así nadie sale de su casa a unas ganas que todavía no son seguras. */
export function textoSiNoSeCompleta(hasta: Date): string {
  return `Si no se completa antes de las ${horaCorta(hasta)}, no se hace.`;
}

// ===== Avisale al lugar =====

/** Solo quien organiza, en persona y ya armadas (5 o más, sin cancelar ni terminar): ahí vale guardar una mesa. */
export function puedeAvisarAlLugar(e: EventoParaReglas, organizo: boolean, ahora: Date = new Date()): boolean {
  if (!organizo || e.modalidad !== 'presencial') return false;
  const estado = estadoEvento(e, ahora);
  return estado === 'confirmado' || estado === 'lleno';
}

/**
 * El mensaje al café o parque: cuántos, qué día, a qué hora y dónde. Nunca nombres ni datos de personas,
 * por eso solo recibe estos cuatro datos. Cuántos = quienes siguen apuntados (quien dijo "No puedo" ya salió).
 */
export function textoAvisoLugar(datos: { cantidad: number; iniciaEn: Date; lugar: string }): string {
  return `Hola, somos ${datos.cantidad} personas de DORA y nos vamos a juntar el ${diaDeFecha(datos.iniciaEn)} a las ${horaCorta(datos.iniciaEn)} en ${datos.lugar.replace(/\s+/g, ' ').trim()}. ¿Nos pueden guardar una mesa? Gracias.`;
}

// ===== ¿Repetimos? =====

/** Se vota "¿Repetimos?" solo si llegaste ("Ya llegué"), las ganas ya terminaron y no se cancelaron (igual que la base). */
export function puedeVotarRepetir(e: Pick<EventoParaReglas, 'iniciaEn' | 'duracionMin' | 'cancelado'>, llegue: boolean, ahora: Date = new Date()): boolean {
  return llegue && !e.cancelado && ahora >= terminaEn(e);
}

/** "1 persona quiere repetir" / "3 quieren repetir"; nada si nadie. */
export function textoQuierenRepetir(cuantos: number): string | null {
  if (cuantos <= 0) return null;
  return cuantos === 1 ? '1 persona quiere repetir' : `${cuantos} quieren repetir`;
}

/** Con 3 o más "Repetimos", a quien organiza se le propone armarlas otra vez. */
export const UMBRAL_REPETIR = 3;

export function debeProponerRepetir(quierenRepetir: number | null): boolean {
  return quierenRepetir !== null && quierenRepetir >= UMBRAL_REPETIR;
}

/** En qué momento están unas ganas para su portada "Noche viva": armándose, ya armadas o ninguno (portada de siempre). */
export type MomentoDeGanas = 'armandose' | 'armada' | null;

/** Solo las publicadas se encienden: armándose mientras faltan, armadas con el mínimo o llenas. */
export function momentoDeGanas(estado: EstadoEvento, publicado: boolean): MomentoDeGanas {
  if (!publicado) return null;
  if (estado === 'despegando') return 'armandose';
  if (estado === 'confirmado' || estado === 'lleno') return 'armada';
  return null;
}

/** "Café Barista · Zona 10", "Virtual" o "Lugar por confirmar": dónde es, sin dirección. */
export function dondeEs(evento: { modalidad: string }, lugar: { nombre: string; zona: string | null } | null): string {
  if (evento.modalidad === 'virtual') return 'Virtual';
  if (!lugar) return 'Lugar por confirmar';
  return lugar.zona ? `${lugar.nombre} · ${lugar.zona}` : lugar.nombre;
}

const DIA_SEMANA = new Intl.DateTimeFormat('es-GT', { weekday: 'long', timeZone: 'America/Guatemala' });
/** "sábado": el día de la semana de una fecha, en hora de Guatemala. */
export const diaDeLaSemana = (fecha: Date): string => DIA_SEMANA.format(fecha);
export const FECHA_GT = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'America/Guatemala' });
export const HORA_GT = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guatemala' });

/** "Varios quieren repetir. ¿Lo armamos el próximo sábado a la misma hora?" */
export function textoPropuestaRepetir(iniciaEn: Date): string {
  return `Varios quieren repetir. ¿Lo armamos el próximo ${diaDeLaSemana(iniciaEn)} a la misma hora?`;
}

/**
 * Lo que se copia para repetir: qué, dónde, cuánto dura, desde cuántos y la misma hora, una semana
 * después (o la siguiente semana que deje tiempo para decidir). Pasa por las reglas de fuego de siempre.
 */
export function copiarGanasParaRepetir(e: GanasParaCopiar, ahora: Date = new Date()): Partial<DatosEvento> {
  const semana = 7 * 24 * 3_600_000;
  let nueva = new Date(e.iniciaEn.getTime() + semana);
  while (decisionPara(e.modalidad, nueva) <= ahora) nueva = new Date(nueva.getTime() + semana);
  return copiarGanasEn(e, nueva);
}

/** Lo que se copia de unas ganas: todo lo de ellas, en la fecha y hora que se le pida. */
type GanasParaCopiar = Pick<EventoParaReglas, 'modalidad' | 'iniciaEn' | 'duracionMin' | 'minimo' | 'maximo'>
  & { titulo: string; descripcion: string | null; lugarId: string | null; costo?: string | null };

function copiarGanasEn(e: GanasParaCopiar, nueva: Date): Partial<DatosEvento> {
  return {
    titulo: e.titulo,
    descripcion: e.descripcion ?? '',
    modalidad: e.modalidad,
    fecha: FECHA_GT.format(nueva),
    hora: HORA_GT.format(nueva),
    duracionMin: String(e.duracionMin),
    // El formulario pide desde MINIMO_EVENTO; si se armó con menos (según riesgo), se repite pidiendo lo de siempre.
    minimo: String(Math.max(e.minimo, MINIMO_EVENTO)),
    maximo: e.maximo === null ? '' : String(e.maximo),
    // Las ganas viejas no tienen costo: el formulario lo pide de nuevo.
    ...(esCostoValido(e.costo) ? { costo: e.costo } : {}),
    lugarId: e.lugarId ?? '',
  };
}

// ===== "Se llenó. Armá otra igual" (la segunda mesa) =====

/**
 * Unas ganas llenas ofrecen armar otras iguales a quien se quedó afuera: publicadas, de una comunidad, llenas,
 * y con tiempo para que las nuevas junten su propio mínimo antes de su decisión. Quien va u organiza no lo ve.
 */
export function puedeArmarOtraIgual(
  e: EventoParaReglas & { revision: string; comunidadId: string | null },
  persona: { voy: boolean; organizo: boolean },
  ahora: Date = new Date(),
): boolean {
  if (persona.voy || persona.organizo || !e.comunidadId || !estaPublicada(e.revision)) return false;
  return estadoEvento(e, ahora) === 'lleno' && decisionPara(e.modalidad, e.iniciaEn) > ahora;
}

/**
 * El borrador de la segunda mesa: lo mismo, el mismo día y a la misma hora. Son unas ganas nuevas (su propio mínimo,
 * lugar del catálogo y revisión del primer presencial de quien las arma). Si el lugar ya no está en el catálogo, va sin lugar.
 */
export function borradorDeOtraMesa(e: GanasParaCopiar, lugaresDelCatalogo: ReadonlySet<string>): Partial<DatosEvento> {
  const datos = copiarGanasEn(e, e.iniciaEn);
  if (e.lugarId && !lugaresDelCatalogo.has(e.lugarId)) datos.lugarId = '';
  return datos;
}

/**
 * Con qué llenar "Tengo ganas de…" a partir de unas ganas anteriores de la misma comunidad:
 * "repetir" si las organizaste vos; "armar-el-proximo" si llegaste y no las organizaste (pasar la batuta).
 * Solo llena el formulario: lo nuevo pasa por todas las reglas de siempre.
 */
export function comoLlenarDesde(
  anterior: { organizadorId: string; comunidadId: string | null },
  persona: { perfilId: string; comunidadId: string; llego: boolean },
): 'repetir' | 'armar-el-proximo' | null {
  if (anterior.comunidadId !== persona.comunidadId) return null;
  if (anterior.organizadorId === persona.perfilId) return 'repetir';
  return persona.llego ? 'armar-el-proximo' : null;
}

// ===== "Ya hay unas ganas así" =====

export const DIAS_PARECIDAS = 7;
export const MAXIMO_PARECIDAS = 2;

/**
 * Ganas de la misma comunidad que todavía se pueden armar (no llegaron al mínimo y aceptan gente),
 * a ±7 días de la fecha elegida. Las más cercanas a esa fecha primero; máximo 2. Recorte v1: sin "tema".
 */
export function ganasParecidas<T extends EventoParaReglas & { id: string; comunidadId: string | null }>(
  ganas: T[], comunidadId: string, fecha: Date, ahora: Date = new Date(),
): T[] {
  const ventana = DIAS_PARECIDAS * 24 * 3_600_000;
  return ganas
    .filter((e) => e.comunidadId === comunidadId
      && Math.abs(e.iniciaEn.getTime() - fecha.getTime()) <= ventana
      && estadoEvento(e, ahora) === 'despegando' && aceptaInscripciones(e, ahora))
    .sort((a, b) => Math.abs(a.iniciaEn.getTime() - fecha.getTime()) - Math.abs(b.iniciaEn.getTime() - fecha.getTime()))
    .slice(0, MAXIMO_PARECIDAS);
}

// ===== Vista previa sin cuenta =====

const DIA_CORTO = new Intl.DateTimeFormat('es-GT', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

/** "2026-11-07" → "sáb 7 nov" (solo el día: la hora se ve al sumarse). */
export function diaCorto(fecha: string): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return '';
  const partes = Object.fromEntries(DIA_CORTO.formatToParts(d).map((p) => [p.type, p.value.replace('.', '')]));
  return `${partes.weekday} ${partes.day} ${partes.month}`;
}

// ===== Vista pública y tarjeta para WhatsApp (sin cuenta: nunca lugar exacto ni hora) =====

/** "Zona 10", "Virtual" o "Lugar público" si no hay zona. */
export function dondeEnVistaPublica(v: { modalidad: string; zona: string | null }): string {
  if (v.modalidad === 'virtual') return 'Virtual';
  return v.zona ?? 'Lugar público';
}

/** "Faltan 3 personas", "Falta 1 persona" o "Se armó". */
export function textoFaltanPersonas(minimo: number, van: number): string {
  const faltan = Math.max(0, minimo - van);
  if (faltan === 0) return 'Se armó';
  return `${faltanEnNumero(faltan)} ${faltan === 1 ? 'persona' : 'personas'}`;
}

/** "Falta 1" o "Faltan 4". */
export function faltanEnNumero(faltan: number): string {
  return faltan === 1 ? 'Falta 1' : `Faltan ${faltan}`;
}

/** El contador grande para quien llega sin cuenta (pantalla e imagen del enlace): "Faltan 4" + "personas para que se arme", o "¡Se armó!" + "Ya van 6". */
export function contadorGrande(minimo: number, van: number): { grande: string; chico: string } {
  const faltan = Math.max(0, minimo - van);
  if (faltan === 0) return { grande: '¡Se armó!', chico: `Ya van ${van}` };
  return { grande: faltanEnNumero(faltan), chico: `${faltan === 1 ? 'persona' : 'personas'} para que se arme` };
}

/** El resultado de unas ganas que ya pasaron, para quien abre el enlace sin cuenta. `llegaron` es null si no hay suficientes llegadas verificadas para decirlo. */
export function resultadoGrande(r: { minimo: number; sumados: number; seArmo: boolean; llegaron: number | null }): { grande: string; chico: string } {
  if (r.seArmo) return { grande: '¡Se armó!', chico: r.llegaron ? `Llegaron ${r.llegaron} personas` : `Se sumaron ${r.sumados} personas` };
  const faltaron = r.minimo - r.sumados;
  return { grande: 'No se armó', chico: faltaron === 1 ? 'Esta vez faltó 1 persona' : `Esta vez faltaron ${faltaron} personas` };
}

/** Lo que dice el contador junto a "Yo también": cuenta a quien acaba de tocar antes de que responda el servidor. */
export function contadorAlSumarte(minimo: number, van: number, recienSumada: boolean): string {
  return textoFaltanPersonas(minimo, van + (recienSumada ? 1 : 0));
}

/** Antes de sumarse solo se sabe cuántos van: los nombres los ven quienes ya van. */
export function textoCuantosVan(van: number): string {
  const cuantos = van === 1 ? 'Va 1 persona' : `Van ${van} personas`;
  return `${cuantos}. Los nombres se ven al sumarse.`;
}

/** Lo que dice la tarjeta al pegar el enlace en WhatsApp: quién invita, día, zona y cuánto falta. */
export function descripcionParaCompartir(v: {
  dia: string; zona: string | null; modalidad: string; minimo: number; van: number; invita: string | null;
}): string {
  const invita = v.invita ? `Te invitó ${v.invita} · ` : '';
  return `${invita}${diaCorto(v.dia)} · ${dondeEnVistaPublica(v)} · ${textoFaltanPersonas(v.minimo, v.van)} (se arma con ${v.minimo}).`;
}

// ===== Resultados (para admins y quien organiza) =====

/** "3 de 5 llegaron" / "Nadie marcó Ya llegué". La parte verificada va aparte, con ✓. */
export function textoLlegaron(llegaron: number, sumados: number): string {
  if (llegaron === 0) return 'Nadie marcó "Ya llegué"';
  return `${llegaron} de ${sumados} llegaron`;
}

/** Qué tanto de lo prometido se cumplió: llegaron / sumados, en porcentaje entero. */
export function tasaDeLlegada(llegaron: number, sumados: number): number | null {
  return sumados > 0 ? Math.round((llegaron / sumados) * 100) : null;
}

/**
 * Con cuenta, ¿se le muestra "Estas ganas ya no están abiertas" en vez del detalle?
 * Sí, si se cancelaron y no iba ni organizaba: no se revela nada de un encuentro cancelado
 * (pudo ser por seguridad). Quien iba u organizaba sigue viendo su detalle.
 */
export function ganasCerradasParaMi(e: Pick<EventoParaReglas, 'cancelado'>, voy: boolean, organizo: boolean): boolean {
  return e.cancelado && !voy && !organizo;
}

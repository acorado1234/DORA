/**
 * LLEGADAS (reglas): cuándo se puede marcar "Ya llegué" y cómo se muestra quién está.
 * También el aviso a un contacto de confianza (solo un mensaje de WhatsApp: DORA no guarda nada)
 * y el "¿Todo bien?" privado de después (migración 20261101160000_todo_bien.sql).
 * La base revisa la misma ventana (migración 20261101040000_llegadas.sql).
 * Nunca hay coordenadas aquí: si se verifica con el GPS, el cálculo vive en el teléfono.
 */

import { enlaceWhatsApp } from './enlaces';
import { fechaCorta, horaCorta, terminaEn } from './eventos';

export const MINUTOS_ANTES_DE_LLEGAR = 30;
export const MINUTOS_DESPUES_DE_EMPEZAR = 60;

/** "Ya llegué" se puede tocar desde 30 min antes hasta 1 h después de la hora. */
export function estaEnVentanaDeLlegada(iniciaEn: Date, ahora: Date = new Date()): boolean {
  const desde = iniciaEn.getTime() - MINUTOS_ANTES_DE_LLEGAR * 60_000;
  const hasta = iniciaEn.getTime() + MINUTOS_DESPUES_DE_EMPEZAR * 60_000;
  return ahora.getTime() >= desde && ahora.getTime() <= hasta;
}

/** "Ana M.": nombre y la inicial del último apellido. Nunca el nombre completo. */
export function nombreConInicial(nombre: string): string {
  const partes = nombre.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (partes.length === 0) return 'Alguien';
  if (partes.length === 1) return partes[0];
  return `${partes[0]} ${partes[partes.length - 1].charAt(0).toUpperCase()}.`;
}

/** "Ya están aquí: Ana M. ✓, Luis R." (o "Ya está aquí: Ana M."). ✓ = llegó verificada por su teléfono. */
export function textoYaEstanAqui(llegadas: { nombre: string; verificada?: boolean }[]): string | null {
  if (llegadas.length === 0) return null;
  const lista = llegadas.map((l) => nombreDeLlegada(l.nombre, l.verificada ?? false)).join(', ');
  return llegadas.length === 1 ? `Ya está aquí: ${lista}` : `Ya están aquí: ${lista}`;
}

/* ===== Verificación en el teléfono (c02) =====
 * Estas cuentas corren en el navegador de la persona. A la base solo llega el resultado (sí/no). */

export const RADIO_LLEGADA_METROS = 150;
const RADIO_TIERRA_METROS = 6_371_000;

/** Distancia entre dos puntos (fórmula del haversine), en metros. */
export function distanciaEnMetros(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * RADIO_TIERRA_METROS * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** ¿El teléfono está a 150 m o menos del lugar? */
export function estaCercaDelLugar(lat: number, lon: number, lugarLat: number, lugarLon: number): boolean {
  return distanciaEnMetros(lat, lon, lugarLat, lugarLon) <= RADIO_LLEGADA_METROS;
}

/** "Ana P. ✓" si llegó verificada; solo "Ana P." si no. Sin conteos ni notas. */
export function nombreDeLlegada(nombre: string, verificada: boolean): string {
  return verificada ? `${nombreConInicial(nombre)} ✓` : nombreConInicial(nombre);
}

/* ===== "Te recibe Luis" (s3-5) ===== */

/** Cerca de la hora: desde 2 h antes de que empiece hasta 1 h después de que termina. */
export function estaCercaDeLaHora(iniciaEn: Date, duracionMin: number, ahora: Date = new Date()): boolean {
  const desde = iniciaEn.getTime() - 2 * 3_600_000;
  const hasta = iniciaEn.getTime() + duracionMin * 60_000 + 3_600_000;
  return ahora.getTime() >= desde && ahora.getTime() <= hasta;
}

/** Primera vez en una comunidad = ningún encuentro anterior de esa comunidad donde se haya sumado. */
export function esPrimeraVez(encuentrosAnteriores: number): boolean {
  return encuentrosAnteriores === 0;
}

export function textoTeRecibe(organizador: string): string {
  return `Te recibe ${nombreConInicial(organizador)}`;
}

/** "Es tu primera vez: Luis sabe que venís." (solo el nombre de pila de quien organiza). */
export function textoPrimeraVez(organizador: string): string {
  const pila = organizador.replace(/\s+/g, ' ').trim().split(' ')[0] || 'Quien organiza';
  return `Es tu primera vez: ${pila} sabe que venís.`;
}

/* ===== Seña para encontrarse (s3-4) ===== */

export const SENA_MIN = 3;
export const SENA_MAX = 80;

/** La seña es opcional; si se escribe, va de 3 a 80 letras (igual que la base). */
export function validarSena(texto: string): string | null {
  const limpio = texto.replace(/\s+/g, ' ').trim();
  if (!limpio) return null;
  if (limpio.length < SENA_MIN) return 'Contala en al menos 3 letras.';
  if (limpio.length > SENA_MAX) return `Máximo ${SENA_MAX} letras.`;
  return null;
}

// ===== Contacto de confianza =====

export const MINUTOS_DE_MARGEN_PARA_CONTACTO = 30;

/**
 * El mensaje para alguien de confianza: qué, dónde (el lugar público), a qué hora termina
 * y, al pie, el enlace a /familias (cómo cuida DORA) para quien lo recibe.
 * Lo manda la persona por WhatsApp a quien quiera; DORA no guarda ni el contacto ni el mensaje.
 */
export function textoParaContactoDeConfianza(datos: {
  titulo: string; lugar: string; direccion: string | null; iniciaEn: Date; duracionMin: number; enlaceFamilias?: string;
}): string {
  const termina = terminaEn(datos);
  const margen = new Date(termina.getTime() + MINUTOS_DE_MARGEN_PARA_CONTACTO * 60_000);
  const donde = datos.direccion ? `${datos.lugar}, ${datos.direccion}` : datos.lugar;
  return `Voy a ${datos.titulo} (DORA) el ${fechaCorta(datos.iniciaEn)} en ${donde}. Termina a las ${horaCorta(termina)}. `
    + `Si no te escribo para las ${horaCorta(margen)}, llamame.`
    + (datos.enlaceFamilias ? ` Así cuida DORA: ${datos.enlaceFamilias}` : '');
}

/**
 * El WhatsApp para el contacto de confianza de un encuentro (el mismo antes y en "Me quiero ir").
 * `enlaceFamilias` es la dirección completa de /familias. Sin lugar no hay a dónde avisar: null.
 */
export function enlaceParaContactoDeConfianza(
  evento: { titulo: string; iniciaEn: Date; duracionMin: number },
  lugar: { nombre: string; direccion: string | null } | null,
  enlaceFamilias: string,
): string | null {
  if (!lugar) return null;
  return enlaceWhatsApp(textoParaContactoDeConfianza({
    titulo: evento.titulo, lugar: lugar.nombre, direccion: lugar.direccion,
    iniciaEn: evento.iniciaEn, duracionMin: evento.duracionMin, enlaceFamilias,
  }));
}

// ===== ¿Todo bien? =====

export const DIAS_PARA_TODO_BIEN = 7;
export const DETALLE_TODO_BIEN_MAX = 600;

/**
 * "¿Todo bien?" se contesta desde que empiezan unas ganas en persona (publicadas, sin cancelar)
 * hasta 7 días después de que terminan, si ibas o las organizás. Igual que la base.
 */
export function puedeDecirTodoBien(
  e: { iniciaEn: Date; duracionMin: number; cancelado: boolean; modalidad: string; revision: string },
  vaOOrganiza: boolean,
  ahora: Date = new Date(),
): boolean {
  if (!vaOOrganiza || e.cancelado || e.modalidad !== 'presencial' || !['no_requiere', 'aprobada'].includes(e.revision)) return false;
  const hasta = e.iniciaEn.getTime() + e.duracionMin * 60_000 + DIAS_PARA_TODO_BIEN * 24 * 3_600_000;
  return ahora >= e.iniciaEn && ahora.getTime() <= hasta;
}

/** El detalle es opcional; sin espacios de más y hasta 600 letras. */
export function prepararDetalleTodoBien(texto: string): { detalle: string | null; error: string | null } {
  const limpio = texto.replace(/[ \t]+/g, ' ').trim();
  if (limpio.length > DETALLE_TODO_BIEN_MAX) return { detalle: null, error: `Máximo ${DETALLE_TODO_BIEN_MAX} letras.` };
  return { detalle: limpio || null, error: null };
}

// ===== ¿Ya estás en casa? (calculado al leer: sin tabla nueva) =====

export const MINUTOS_PARA_YA_EN_CASA = 30;
export const HORAS_PARA_SIN_CONFIRMAR = 12;

type EncuentroParaCasa = { iniciaEn: Date; duracionMin: number; modalidad: string };

/** ¿Ya pasaron estas horas desde que terminó? */
function pasaronHorasDelFin(e: EncuentroParaCasa, horas: number, ahora: Date): boolean {
  return ahora.getTime() >= terminaEn(e).getTime() + horas * 3_600_000;
}

/**
 * "¿Ya estás en casa?": solo en persona y si todavía no contestaste "¿Todo bien?", hasta 12 h después del fin.
 * Si te fuiste temprano ("Me voy, todo bien"), desde la hora en que te fuiste; si no, si marcaste "Ya llegué",
 * desde 30 min después de que termina.
 */
export function tocaPreguntarSiYaEnCasa(
  e: EncuentroParaCasa,
  ahora: Date,
  persona: { llegue: boolean; yaContesto: boolean; salioTempranoEn?: Date | null },
): boolean {
  if (e.modalidad !== 'presencial' || persona.yaContesto || pasaronHorasDelFin(e, HORAS_PARA_SIN_CONFIRMAR, ahora)) return false;
  if (persona.salioTempranoEn) return ahora.getTime() >= persona.salioTempranoEn.getTime();
  return persona.llegue && pasaronHorasDelFin(e, MINUTOS_PARA_YA_EN_CASA / 60, ahora);
}

/** Para el equipo: un encuentro en persona ya cuenta en "Sin confirmar a las 12 h" cuando pasaron 12 h del fin. */
export function yaPasaronLas12Horas(e: EncuentroParaCasa, ahora: Date): boolean {
  return e.modalidad === 'presencial' && pasaronHorasDelFin(e, HORAS_PARA_SIN_CONFIRMAR, ahora);
}

/** Cuántas personas marcaron "Ya llegué" y no contestaron "¿Todo bien?". */
export function contarSinConfirmar(llegaron: string[], contestaron: Set<string>): number {
  return new Set(llegaron.filter((id) => !contestaron.has(id))).size;
}

/** El mensaje que la persona manda a quien quiera. Corto y sin prometer nada que DORA no hace. */
export function textoYaEnCasa(titulo: string): string {
  return `Ya llegué a casa de «${titulo.replace(/\s+/g, ' ').trim()}», todo bien.`;
}

/** El enlace de WhatsApp con ese mensaje: la persona elige a quién mandarlo. DORA no ve ni guarda el chat. */
export function enlaceYaEnCasa(titulo: string): string {
  return enlaceWhatsApp(textoYaEnCasa(titulo));
}

/**
 * Mi semana: de los encuentros sin "¿Todo bien?", cuáles preguntan "¿Ya estás en casa?" (llegaste y es la hora)
 * y cuáles quedan con el "¿Todo bien?" de siempre. Nunca las dos preguntas por el mismo encuentro.
 * `salidas`: a qué hora me fui temprano de cada encuentro (si me fui).
 */
export function repartirDespuesDelEncuentro<T extends EncuentroParaCasa & { id: string }>(
  sinContestar: T[], llegue: Set<string>, ahora: Date, salidas: Map<string, Date> = new Map(),
): { yaEnCasa: T[]; todoBien: T[] } {
  const toca = (e: T) => tocaPreguntarSiYaEnCasa(e, ahora, { llegue: llegue.has(e.id), yaContesto: false, salioTempranoEn: salidas.get(e.id) });
  return { yaEnCasa: sinContestar.filter(toca), todoBien: sinContestar.filter((e) => !toca(e)) };
}

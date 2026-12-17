/**
 * COMUNIDADES (reglas): cuándo una comunidad "nace" y cuánto le falta.
 * Funciones puras: no saben de pantallas ni de base de datos, por eso se prueban solas.
 * La misma regla vive en la base (vista comunidades_resumen) para que nadie la salte.
 */
import { buscarArea, COLORES_COMUNIDAD, NACE } from './catalogos';
import { avisoEnTexto, ocultarNumeros } from './contacto';

export type TipoComunidad = 'institucion' | 'abierta';

export type ComunidadParaReglas = {
  tipo: TipoComunidad;
  miembros: number;
};

/** Las instituciones existen desde el inicio; las abiertas nacen al llegar a NACE miembros. */
export function nacio(c: ComunidadParaReglas): boolean {
  return c.tipo === 'institucion' || c.miembros >= NACE;
}

/** Cuántas personas le faltan para nacer (0 si ya nació). */
export function faltanParaNacer(c: ComunidadParaReglas): number {
  return nacio(c) ? 0 : NACE - c.miembros;
}

/** True justo cuando la persona que se une es la que la hace nacer. */
export function nacioConEsteMiembro(c: ComunidadParaReglas): boolean {
  return c.tipo === 'abierta' && c.miembros + 1 === NACE;
}

// ===== crear una comunidad abierta =====

export const NOMBRE_COMUNIDAD_MIN = 3;
export const NOMBRE_COMUNIDAD_MAX = 80;
export const DESCRIPCION_MAX = 600;

export type DatosComunidad = { nombre: string; area: string; descripcion: string; color: string; formaDeEntrar: string };
export type ErroresComunidad = Partial<Record<keyof DatosComunidad, string>>;

/** Lo que de verdad se guarda: nombre y descripción con los números ocultos. */
export function prepararComunidad(d: DatosComunidad): DatosComunidad {
  return { ...d, nombre: ocultarNumeros(d.nombre), descripcion: ocultarNumeros(d.descripcion) };
}

function agregarAviso(errores: ErroresComunidad, campo: keyof DatosComunidad, aviso: string | null) {
  if (aviso) errores[campo] = aviso;
}

export function validarComunidad(d: DatosComunidad): ErroresComunidad {
  const errores: ErroresComunidad = {};
  const nombre = d.nombre.replace(/\s+/g, ' ').trim();
  if (nombre.length < NOMBRE_COMUNIDAD_MIN) errores.nombre = 'Ponele un nombre de al menos 3 letras.';
  else if (nombre.length > NOMBRE_COMUNIDAD_MAX) errores.nombre = `Máximo ${NOMBRE_COMUNIDAD_MAX} letras.`;
  else agregarAviso(errores, 'nombre', avisoEnTexto(nombre));
  if (!buscarArea(d.area)) errores.area = 'Elegí de qué se trata.';
  if (d.descripcion.trim().length > DESCRIPCION_MAX) errores.descripcion = `Máximo ${DESCRIPCION_MAX} letras.`;
  else agregarAviso(errores, 'descripcion', avisoEnTexto(d.descripcion));
  if (!(COLORES_COMUNIDAD as readonly string[]).includes(d.color)) errores.color = 'Elegí un color.';
  if (!esFormaDeEntrar(d.formaDeEntrar)) errores.formaDeEntrar = 'Elegí cómo se entra.';
  return errores;
}

/** "Matemáticos de Xela!" → "matematicos-de-xela". Solo letras sin tilde, números y guiones. */
export function crearSlug(nombre: string): string {
  const base = nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
  return base || 'comunidad';
}

/** Si el slug ya existe, se le agrega una cola corta: "baile-gt" → "baile-gt-4k2". */
export function slugConCola(slug: string, aleatorio: () => number = Math.random): string {
  const cola = Math.floor(aleatorio() * 36 ** 3).toString(36).padStart(3, '0');
  return `${slug}-${cola}`;
}

/** Iniciales de una comunidad sin palabras de relleno: "Colegio de La Salle" → "LS". */
export function inicialesComunidad(nombre: string): string {
  const limpio = nombre.replace(/^(colegio|liceo|instituto|universidad|escuela|comunidad)( del| de)?\s+/i, '');
  const partes = limpio.split(/\s+/).filter((p) => p.length > 2 || /^[A-ZÁÉÍÓÚÑ0-9]/.test(p));
  const letras = (partes.length > 1 ? [partes[0], partes[partes.length - 1]] : partes).map((p) => p[0] ?? '');
  return letras.join('').toUpperCase() || '?';
}

/* ===== Cómo se entra (decisión de Adrián del 31 oct: lo elige quien crea la comunidad) ===== */

export const FORMAS_DE_ENTRAR = [
  { id: 'abierta', nombre: 'Abierta', detalle: 'Cualquiera entra.' },
  { id: 'primer_encuentro', nombre: 'Al primer encuentro', detalle: 'Sos parte cuando vas a unas ganas y te reciben.' },
  { id: 'invitacion', nombre: 'Con invitación', detalle: 'Solo con el enlace de alguien que ya está.' },
] as const;

export type FormaDeEntrar = (typeof FORMAS_DE_ENTRAR)[number]['id'];

export function esFormaDeEntrar(valor: string): valor is FormaDeEntrar {
  return FORMAS_DE_ENTRAR.some((f) => f.id === valor);
}

/** ¿Se entra con "Unirme"? En abiertas siempre; en las demás, solo mientras no nace (fundadores). Igual que la base. */
export function puedeUnirseDirecto(c: { tipo: TipoComunidad; miembros: number; formaDeEntrar: string }): boolean {
  return c.formaDeEntrar === 'abierta' || !nacio(c);
}

/** Cuántas comunidades se le ofrecen a quien llega sin ninguna y quiere armar unas ganas. */
export const COMUNIDADES_PARA_ARMAR = 5;

/**
 * Dónde puede armar YA quien todavía no tiene comunidad: abiertas, nacidas y con entrada libre (no basta
 * puedeUnirseDirecto: en una por nacer se entra, pero no se arma). Primero las del área de la idea, después
 * las de sus intereses y después las de más miembros. Estudiantes, ninguna: lo suyo va por su institución.
 */
export function comunidadesParaArmar<T extends ComunidadParaReglas & { area: string | null; formaDeEntrar: string }>(
  comunidades: T[], quien: { areaDeLaIdea: string | null; intereses: readonly string[]; esAdulto: boolean },
): T[] {
  if (!quien.esAdulto) return [];
  const cercania = (c: T) => (c.area === null ? 2 : c.area === quien.areaDeLaIdea ? 0 : quien.intereses.includes(c.area) ? 1 : 2);
  return comunidades
    .filter((c) => c.tipo === 'abierta' && nacio(c) && c.formaDeEntrar === 'abierta')
    .sort((a, b) => cercania(a) - cercania(b) || b.miembros - a.miembros)
    .slice(0, COMUNIDADES_PARA_ARMAR);
}

/** ¿Se entra con el enlace de un miembro? Solo comunidades abiertas ya nacidas que eligieron "Con invitación". */
export function seEntraConInvitacion(c: { tipo: TipoComunidad; miembros: number; formaDeEntrar: string }): boolean {
  return c.tipo === 'abierta' && c.formaDeEntrar === 'invitacion' && nacio(c);
}

/** ¿Ve "Enlace para la bio" (enlace + QR)? Solo quien creó una comunidad abierta; nunca en una institución. */
export function puedeLlevarEnlaceABio(c: { tipo: TipoComunidad; creadaPor: string | null }, perfilId: string): boolean {
  return c.tipo === 'abierta' && c.creadaPor === perfilId;
}

/** El botón de /admin/creadores: lo que hará al tocarlo, según tenga o no la marca. */
export function textoBotonCreador(deCreador: boolean): string {
  return deCreador ? 'Quitar Creador' : 'Marcar Creador';
}

/** Las comunidades abiertas que creó esta persona (las que enlaza su perfil). Nunca instituciones. */
export function abiertasQueCreo<T extends { tipo: TipoComunidad; creadaPor: string | null }>(comunidades: T[], perfilId: string): T[] {
  return comunidades.filter((c) => puedeLlevarEnlaceABio(c, perfilId));
}

/** Nombre del archivo del QR: "dora-club-de-ajedrez-qr.png". */
export function nombreArchivoQr(slug: string): string {
  return `dora-${slug}-qr.png`;
}

/** El camino para entrar cuando no hay "Unirme": nunca un "no" pelado. */
export function textoFormaDeEntrar(forma: string): string | null {
  if (forma === 'primer_encuentro') return 'Vení a unas ganas para entrar: ahí te reciben.';
  if (forma === 'invitacion') return 'Entrás con el enlace de alguien que ya está.';
  return null;
}

/** "Son 6" / "Son 2 · nace con 3": cuántos son, sin decir quiénes. */
export function textoCuantosSon(c: { miembros: number; nacio: boolean }): string {
  const son = c.miembros === 1 ? 'Es 1 persona' : `Son ${c.miembros}`;
  return c.nacio ? son : `${son} · nace con ${NACE}`;
}

const LARGO_DESCRIPCION_COMPARTIR = 140;

/** Lo que dice la tarjeta al pegar el enlace en WhatsApp: quién invita, cuántos son y de qué se trata. Nunca quiénes son. */
export function descripcionDeComunidadParaCompartir(c: { descripcion: string | null; miembros: number; nacio: boolean; invita: string | null }): string {
  const invita = c.invita ? `Te invitó ${c.invita} · ` : '';
  const sobre = c.descripcion?.trim() ?? '';
  const corta = sobre.length > LARGO_DESCRIPCION_COMPARTIR ? `${sobre.slice(0, LARGO_DESCRIPCION_COMPARTIR - 1).trimEnd()}…` : sobre;
  return `${invita}${textoCuantosSon(c)}${corta ? ` · ${corta}` : ''}`;
}

// ===== Pasar la batuta =====

/** Con cuántas llegadas verificadas en una comunidad DORA te invita a armar el próximo encuentro. */
export const LLEGADAS_PARA_INVITAR_A_ORGANIZAR = 2;

export type DatosInvitarAOrganizar = {
  llegadasVerificadasEnComunidad: number;
  organizoEnComunidad: boolean;
  /** Hasta cuándo dijo "Ahora no" (null = nunca lo dijo). */
  ocultaHasta: Date | null;
  ahora: Date;
  umbral?: number;
};

/** "¿Armás el próximo?": a quien ya llegó varias veces, nunca organizó ahí y no dijo "Ahora no" hace poco. */
export function tocaInvitarAOrganizar(d: DatosInvitarAOrganizar): boolean {
  const umbral = d.umbral ?? LLEGADAS_PARA_INVITAR_A_ORGANIZAR;
  if (d.organizoEnComunidad || d.llegadasVerificadasEnComunidad < umbral) return false;
  return d.ocultaHasta === null || d.ocultaHasta <= d.ahora;
}

/** Cuántas "¿Armás el próximo?" caben en Mi semana, para no llenar la pantalla. */
export const MAXIMO_ARMAR_EN_SEMANA = 2;

/** Una comunidad donde la persona llegó, con las últimas ganas a las que llegó ahí (de esas arranca el formulario). */
export type CandidataArmarElProximo = Omit<DatosInvitarAOrganizar, 'ahora' | 'umbral'> & {
  comunidadId: string;
  eventoId: string;
  esInstitucion: boolean;
};

/**
 * "Para armar" en Mi semana: las comunidades donde toca invitar a organizar, una vez cada una y como mucho 2.
 * Nunca en una institución, y si esa comunidad ya tiene "Para repetir", gana esa propuesta.
 */
export function elegirParaArmarElProximo<T extends CandidataArmarElProximo>(
  candidatas: T[], conParaRepetir: ReadonlySet<string>, ahora: Date, maximo = MAXIMO_ARMAR_EN_SEMANA,
): T[] {
  const vistas = new Set<string>();
  const elegidas: T[] = [];
  for (const c of candidatas) {
    if (elegidas.length >= maximo) break;
    if (vistas.has(c.comunidadId) || c.esInstitucion || conParaRepetir.has(c.comunidadId)) continue;
    vistas.add(c.comunidadId);
    if (tocaInvitarAOrganizar({ ...c, ahora })) elegidas.push(c);
  }
  return elegidas;
}

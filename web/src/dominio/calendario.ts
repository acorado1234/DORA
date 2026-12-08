/**
 * GUARDAR EN MI CALENDARIO (reglas): quién puede bajar el encuentro y cómo se arma el archivo .ics.
 * Solo quien está apuntada (o organiza) y solo cuando ya se armó. El archivo lleva lo justo:
 * qué, cuándo, el lugar público del catálogo, con cuántas se arma y el enlace a DORA.
 * Nunca la seña, el punto de encuentro, nombres de otras personas ni el contacto de confianza.
 * armarCalendario junta todos los encuentros de una persona en un calendario al que se suscribe (s39-1);
 * mostrarTodoEnCalendario decide quién ve el renglón para suscribirse en Mi semana (s39-2).
 */
import { costoParaCalendario } from './costo';
import { estadoEvento, terminaEn, type EventoParaReglas } from './eventos';

/** Guatemala no cambia de hora: siempre UTC−6. */
export const DESFASE_GUATEMALA_MS = -6 * 3_600_000;
const ZONA = 'America/Guatemala';
const LARGO_MAXIMO_LINEA = 75;

export const TEXTO_BOTON_CALENDARIO = 'Guardar en mi calendario';
export const NOTA_CALENDARIO = 'Tu teléfono te avisa 2 horas antes. Si algo cambia, lo vigente está en DORA.';

/** true solo si la persona está apuntada (u organiza) y las ganas ya se armaron y no han terminado. */
export function puedeGuardarEnCalendario(e: EventoParaReglas, apuntada: boolean, ahora: Date = new Date()): boolean {
  if (!apuntada) return false;
  const estado = estadoEvento(e, ahora);
  return estado === 'confirmado' || estado === 'lleno';
}

export type EventoParaCalendario = Pick<EventoParaReglas, 'modalidad' | 'iniciaEn' | 'duracionMin' | 'minimo'> & {
  id: string;
  titulo: string;
  /** ¿Cuánto gasto? (dominio/costo.ts); null o ausente en ganas viejas. */
  costo?: string | null;
};
export type LugarParaCalendario = { nombre: string; direccion: string } | null;

/** Escapa texto para iCalendar (RFC 5545, 3.3.11): barra, punto y coma, coma y saltos de línea. */
export function escaparTextoIcs(texto: string): string {
  return texto.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

const codificador = new TextEncoder();

/** Corta una línea larga en pedazos de 75 bytes (las tildes pesan más); los que siguen empiezan con un espacio. */
export function doblarLinea(linea: string): string {
  const pedazos: string[] = [];
  let actual = '';
  let bytes = 0;
  for (const letra of linea) {
    const peso = codificador.encode(letra).length;
    const tope = pedazos.length === 0 ? LARGO_MAXIMO_LINEA : LARGO_MAXIMO_LINEA - 1;
    if (bytes + peso > tope) {
      pedazos.push(actual);
      actual = '';
      bytes = 0;
    }
    actual += letra;
    bytes += peso;
  }
  pedazos.push(actual);
  return pedazos.join('\r\n ');
}

function dosDigitos(n: number): string {
  return String(n).padStart(2, '0');
}

/** 20261121T183000: la hora local de Guatemala, para usar con TZID. */
export function horaLocalIcs(fecha: Date): string {
  const d = new Date(fecha.getTime() + DESFASE_GUATEMALA_MS);
  return `${d.getUTCFullYear()}${dosDigitos(d.getUTCMonth() + 1)}${dosDigitos(d.getUTCDate())}`
    + `T${dosDigitos(d.getUTCHours())}${dosDigitos(d.getUTCMinutes())}00`;
}

/** 20261121T003000Z: la hora en UTC, para DTSTAMP. */
function horaUtcIcs(fecha: Date): string {
  return fecha.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function dondeParaCalendario(e: EventoParaCalendario, lugar: LugarParaCalendario): string {
  if (e.modalidad === 'virtual') return 'Virtual';
  return lugar ? `${lugar.nombre}, ${lugar.direccion}` : '';
}

const ENCABEZADO_CALENDARIO = [
  'VERSION:2.0',
  'PRODID:-//DORA//Encuentros//ES',
  'CALSCALE:GREGORIAN',
  'METHOD:PUBLISH',
  'BEGIN:VTIMEZONE',
  `TZID:${ZONA}`,
  'BEGIN:STANDARD',
  'DTSTART:19700101T000000',
  'TZOFFSETFROM:-0600',
  'TZOFFSETTO:-0600',
  'TZNAME:CST',
  'END:STANDARD',
  'END:VTIMEZONE',
];

type OpcionesDelEvento = { avisoAntes: string; descripcion: string; cancelado: boolean };

/** Un VEVENT con UID estable por encuentro: así el calendario lo actualiza en vez de duplicarlo. */
function lineasDelEvento(
  e: EventoParaCalendario, lugar: LugarParaCalendario, enlace: string, ahora: Date, opciones: OpcionesDelEvento,
): string[] {
  return [
    'BEGIN:VEVENT',
    `UID:${e.id}@dora`,
    `DTSTAMP:${horaUtcIcs(ahora)}`,
    `DTSTART;TZID=${ZONA}:${horaLocalIcs(e.iniciaEn)}`,
    `DTEND;TZID=${ZONA}:${horaLocalIcs(terminaEn(e))}`,
    `SUMMARY:${escaparTextoIcs(e.titulo)}`,
    `LOCATION:${escaparTextoIcs(dondeParaCalendario(e, lugar))}`,
    `DESCRIPTION:${escaparTextoIcs(opciones.descripcion)}`,
    `URL:${enlace}`,
    ...(opciones.cancelado ? ['STATUS:CANCELLED'] : []),
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escaparTextoIcs(e.titulo)}`,
    `TRIGGER:${opciones.avisoAntes}`,
    'END:VALARM',
    'END:VEVENT',
  ];
}

function cerrarCalendario(lineas: string[]): string {
  return lineas.map(doblarLinea).join('\r\n') + '\r\n';
}

/** El archivo .ics del encuentro (RFC 5545), con aviso 2 horas antes. */
export function armarIcs(e: EventoParaCalendario, lugar: LugarParaCalendario, enlace: string, ahora: Date = new Date()): string {
  const costo = costoParaCalendario(e.costo);
  const descripcion = `Encuentro armado en DORA${costo ? ` · ${costo}` : ''} · Si algo cambia, lo vigente está aquí: ${enlace}`;
  return cerrarCalendario([
    'BEGIN:VCALENDAR',
    ...ENCABEZADO_CALENDARIO,
    ...lineasDelEvento(e, lugar, enlace, ahora, { avisoAntes: '-PT2H', descripcion, cancelado: false }),
    'END:VCALENDAR',
  ]);
}

/** Lo que necesita cada encuentro del calendario completo (s39-1). Ya viene filtrado: solo donde la persona está apuntada. */
export type EncuentroDelCalendario = {
  evento: EventoParaCalendario;
  lugar: LugarParaCalendario;
  enlace: string;
  cancelado: boolean;
};

export const NOMBRE_CALENDARIO = 'DORA';
export const LINEA_CONFIRMA_EN_DORA = 'Confirmá en DORA';

/**
 * Todos los encuentros de una persona en un solo calendario, para suscribirse desde el teléfono.
 * Aviso 1 hora antes; si se cayó, STATUS:CANCELLED (el teléfono lo tacha en vez de borrarlo sin avisar).
 * Lleva lo mismo que el archivo de un encuentro: nunca seña, punto de encuentro ni la lista de gente.
 */
export function armarCalendario(encuentros: EncuentroDelCalendario[], ahora: Date = new Date()): string {
  const eventos = encuentros.flatMap(({ evento, lugar, enlace, cancelado }) => lineasDelEvento(evento, lugar, enlace, ahora, {
    avisoAntes: '-PT1H',
    descripcion: `${LINEA_CONFIRMA_EN_DORA}: ${enlace}`,
    cancelado,
  }));
  return cerrarCalendario([
    'BEGIN:VCALENDAR',
    ...ENCABEZADO_CALENDARIO,
    `X-WR-CALNAME:${NOMBRE_CALENDARIO}`,
    `X-WR-TIMEZONE:${ZONA}`,
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
    'X-PUBLISHED-TTL:PT1H',
    ...eventos,
    'END:VCALENDAR',
  ]);
}

/**
 * La clave de calendario que viene en /calendario/<clave>.ics (el ".ics" es opcional).
 * Igual a la base: 64 letras hexadecimales. Cualquier otra cosa = null (y la ruta responde 404).
 */
export function claveDeLaRuta(segmento: string): string | null {
  const clave = segmento.replace(/\.ics$/i, '');
  return /^[0-9a-f]{64}$/.test(clave) ? clave : null;
}

/** "Todo en tu calendario" aparece después del 2.º "Yo también": a la persona nueva no le cargamos la pantalla. */
export const YO_TAMBIEN_PARA_TODO_EN_CALENDARIO = 2;
export const TEXTOS_TODO_EN_CALENDARIO = {
  titulo: 'Todo en tu calendario',
  texto: 'Tus encuentros armados aparecen solos en el calendario de tu teléfono.',
  agregar: 'Agregar',
  cambiar: 'Cambiar enlace',
  nota: 'Es tuyo: no lo compartás.',
  cambiado: 'Listo: el enlace viejo ya no sirve. Tocá «Agregar» otra vez.',
  error: 'No pudimos cambiar el enlace. Probá otra vez en un momento.',
} as const;

/** true solo a cuentas adultas (18+) con 2 o más "Yo también". Estudiantes, nunca: su calendario lo maneja su institución. */
export function mostrarTodoEnCalendario({ yoTambien, esAdulta }: { yoTambien: number; esAdulta: boolean }): boolean {
  return esAdulta && yoTambien >= YO_TAMBIEN_PARA_TODO_EN_CALENDARIO;
}

/** El enlace para suscribirse: el teléfono abre webcal:// en su app de calendario (http(s):// → webcal://). */
export function enlaceWebcal(direccion: string): string {
  return direccion.replace(/^https?:\/\//, 'webcal://');
}

/** Nombre del archivo: dora-<id corto>.ics. */
export function nombreArchivoIcs(eventoId: string): string {
  return `dora-${eventoId.slice(0, 8)}.ics`;
}

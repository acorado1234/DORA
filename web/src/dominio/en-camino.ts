/**
 * VOY EN CAMINO (reglas): avisos de un toque antes de un encuentro presencial.
 * Tres botones, sin campo de texto ni teléfonos (sin mensajes privados):
 *
 *   voy     → "Voy en camino"
 *   tarde   → "Llego un poco tarde"
 *   perdido → "No encuentro el lugar" (le avisa a quien recibe)
 *
 * Solo puede avisar quien está apuntada y confirmó, de 2 h antes a 1 h después de la hora.
 * "Llego un poco tarde" NO cuenta como confirmación: no quita a nadie de "Sin confirmar".
 * La base revisa lo mismo (tabla en_camino y avisar_en_camino(), migración 20261130090000_en_camino.sql).
 */

export const HORAS_ANTES_DE_EN_CAMINO = 2;
export const HORAS_DESPUES_DE_EN_CAMINO = 1;

export const ESTADOS_EN_CAMINO = ['voy', 'tarde', 'perdido'] as const;
export type EstadoEnCamino = (typeof ESTADOS_EN_CAMINO)[number];

export const BOTONES_EN_CAMINO: Record<EstadoEnCamino, string> = {
  voy: 'Voy en camino',
  tarde: 'Llego un poco tarde',
  perdido: 'No encuentro el lugar',
};

/** ¿Es un estado válido? (para leer lo que venga de un formulario sin confiar en él). */
export function esEstadoEnCamino(valor: unknown): valor is EstadoEnCamino {
  return typeof valor === 'string' && (ESTADOS_EN_CAMINO as readonly string[]).includes(valor);
}

export type EventoEnCamino = { modalidad: 'presencial' | 'virtual'; iniciaEn: Date; cancelado: boolean };
export type PersonaEnCamino = { apuntada: boolean; confirmada: boolean };

/** Dentro de la ventana: de 2 h antes a 1 h después de la hora del encuentro (bordes incluidos). */
export function estaEnVentanaDeEnCamino(iniciaEn: Date, ahora: Date): boolean {
  const desde = iniciaEn.getTime() - HORAS_ANTES_DE_EN_CAMINO * 3_600_000;
  const hasta = iniciaEn.getTime() + HORAS_DESPUES_DE_EN_CAMINO * 3_600_000;
  return ahora.getTime() >= desde && ahora.getTime() <= hasta;
}

/** Los botones salen solo en un presencial vigente, a quien está apuntada y confirmó, dentro de la ventana. */
export function puedeAvisarEnCamino(evento: EventoEnCamino, persona: PersonaEnCamino, ahora: Date): boolean {
  if (evento.modalidad !== 'presencial' || evento.cancelado) return false;
  if (!persona.apuntada || !persona.confirmada) return false;
  return estaEnVentanaDeEnCamino(evento.iniciaEn, ahora);
}

/** Solo "voy" cuenta como que sigue yendo; "tarde" y "perdido" no cambian la confirmación. */
export function cuentaComoConfirmacion(estado: EstadoEnCamino): boolean {
  return estado === 'voy';
}

export type ConteoEnCamino = Partial<Record<EstadoEnCamino, number>>;

const FRASES_EN_CAMINO: Record<EstadoEnCamino, [uno: string, varios: string]> = {
  voy: ['1 ya va en camino', 'ya van en camino'],
  tarde: ['1 llega un poco tarde', 'llegan un poco tarde'],
  perdido: ['1 no encuentra el lugar', 'no encuentran el lugar'],
};

function fraseDeEstado(estado: EstadoEnCamino, cantidad: number): string {
  const [uno, varios] = FRASES_EN_CAMINO[estado];
  return cantidad === 1 ? uno : `${cantidad} ${varios}`;
}

/** "3 ya van en camino · 1 llega un poco tarde". Solo cantidades, sin nombres. Nada que decir → null. */
export function resumenEnCamino(conteo: ConteoEnCamino): string | null {
  const partes = ESTADOS_EN_CAMINO.filter((e) => (conteo[e] ?? 0) > 0).map((e) => fraseDeEstado(e, conteo[e] ?? 0));
  return partes.length === 0 ? null : partes.join(' · ');
}

/** Lo que entrega la base (resumen_en_camino): cantidades para todos; nombres solo a quien organiza. */
export type FilaEnCamino = { estado: EstadoEnCamino; cantidad: number; nombres: string[] | null };

/** Las filas de la base, como conteo para resumenEnCamino. */
export function conteoDeFilas(filas: FilaEnCamino[]): ConteoEnCamino {
  return Object.fromEntries(filas.map((f) => [f.estado, f.cantidad]));
}

const ETIQUETAS_PARA_QUIEN_RECIBE: Record<EstadoEnCamino, string> = {
  voy: 'En camino',
  tarde: 'Un poco tarde',
  perdido: 'No encuentran el lugar',
};

/** Para quien organiza o recibe: "No encuentran el lugar · Ana R." (primero quien se perdió). Sin nombres → nada. */
export function listaParaQuienRecibe(filas: FilaEnCamino[]): string[] {
  const orden: EstadoEnCamino[] = ['perdido', 'tarde', 'voy'];
  return orden.flatMap((estado) => {
    const nombres = filas.find((f) => f.estado === estado)?.nombres ?? [];
    return nombres.length > 0 ? [`${ETIQUETAS_PARA_QUIEN_RECIBE[estado]} · ${nombres.join(', ')}`] : [];
  });
}

/** Lo que se dice debajo de los botones según el último toque. */
export const NOTAS_EN_CAMINO: Record<EstadoEnCamino | 'ninguno', string> = {
  ninguno: 'Un toque y el grupo sabe. Se puede cambiar.',
  voy: 'Listo, el grupo sabe que vas en camino.',
  tarde: 'Listo, el grupo sabe que llegás un poco tarde.',
  perdido: 'Ya le avisamos a quien recibe. Esto ayuda a encontrarse:',
};

/**
 * EN CAMINO (reglas): los avisos de un toque antes del encuentro (ítem s21-2, parte sin SQL).
 * Tres botones: "Voy en camino", "Llego unos 10 min tarde" y "No encuentro el lugar".
 * Sin texto libre ni teléfonos: solo el estado, y el último toque reemplaza al anterior.
 * La base revisará la misma ventana cuando llegue su migración (tabla en_camino).
 * Un aviso nunca cambia la confirmación: "tarde" no confirma ni quita "Sin confirmar".
 */

export const ESTADOS_EN_CAMINO = ['voy', 'tarde', 'perdido'] as const;
export type EstadoEnCamino = (typeof ESTADOS_EN_CAMINO)[number];

export const MINUTOS_ANTES_PARA_AVISAR = 120;
export const MINUTOS_DESPUES_PARA_AVISAR = 60;

/** Lo que dice cada botón. */
export const BOTONES_EN_CAMINO: Record<EstadoEnCamino, string> = {
  voy: 'Voy en camino',
  tarde: 'Llego unos 10 min tarde',
  perdido: 'No encuentro el lugar',
};

export type PersonaEnEncuentro = { apuntada: boolean; confirmada: boolean };

/** De 2 h antes a 1 h después de la hora del encuentro (bordes incluidos). */
export function estaEnVentanaParaAvisar(iniciaEn: Date, ahora: Date = new Date()): boolean {
  const desde = iniciaEn.getTime() - MINUTOS_ANTES_PARA_AVISAR * 60_000;
  const hasta = iniciaEn.getTime() + MINUTOS_DESPUES_PARA_AVISAR * 60_000;
  return ahora.getTime() >= desde && ahora.getTime() <= hasta;
}

/** Solo quien está apuntada y confirmó, y solo dentro de la ventana. */
export function puedeAvisarEnCamino(iniciaEn: Date, persona: PersonaEnEncuentro, ahora: Date = new Date()): boolean {
  return persona.apuntada && persona.confirmada && estaEnVentanaParaAvisar(iniciaEn, ahora);
}

/** ¿Es un estado válido? (para leer lo que venga de un formulario sin confiar en él). */
export function esEstadoEnCamino(valor: unknown): valor is EstadoEnCamino {
  return typeof valor === 'string' && (ESTADOS_EN_CAMINO as readonly string[]).includes(valor);
}

export type ConteosEnCamino = Partial<Record<EstadoEnCamino, number>>;

/** "3 ya van en camino · 1 llega un poco tarde · 1 no encuentra el lugar". Null si nadie avisó. */
export function resumenEnCamino(conteos: ConteosEnCamino): string | null {
  const partes = [
    frase(conteos.voy, 'ya va en camino', 'ya van en camino'),
    frase(conteos.tarde, 'llega un poco tarde', 'llegan un poco tarde'),
    frase(conteos.perdido, 'no encuentra el lugar', 'no encuentran el lugar'),
  ].filter((parte): parte is string => parte !== null);
  return partes.length === 0 ? null : partes.join(' · ');
}

function frase(cantidad: number | undefined, singular: string, plural: string): string | null {
  if (!cantidad || cantidad < 1) return null;
  return cantidad === 1 ? `1 ${singular}` : `${cantidad} ${plural}`;
}

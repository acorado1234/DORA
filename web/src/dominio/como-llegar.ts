/**
 * CÓMO LLEGAR (reglas): quién ve los botones que abren Maps o Waze y cómo se arman esos enlaces.
 * Solo quien está apuntada (u organiza) a unas ganas presenciales en un lugar aprobado del catálogo,
 * mientras el encuentro no haya terminado (y no si se liberó un lugar y falta completarlo). El enlace lleva solo el lugar público: nunca la seña,
 * el punto de encuentro ni datos de personas. DORA no pide la ubicación de nadie ni calcula la salida.
 */
import { estadoEvento, terminaEn, type EventoParaReglas } from './eventos';

export const TEXTO_ABRIR_EN_MAPS = 'Abrir en Maps';
export const TEXTO_ABRIR_EN_WAZE = 'Abrir en Waze';
export const NOTA_COMO_LLEGAR = 'Salí con tiempo: en Guatemala el tráfico cambia.';

export type LugarParaLlegar = {
  nombre: string;
  direccion: string;
  estado: string;
  latitud: number | null;
  longitud: number | null;
};

export type EnlacesParaLlegar = { maps: string; waze: string | null };

/** true solo si la persona va (u organiza), es presencial en un lugar aprobado del catálogo, no ha terminado y no le falta gente tras un "No puedo". */
export function puedeVerComoLlegar(
  e: EventoParaReglas,
  lugar: Pick<LugarParaLlegar, 'estado'> | null,
  apuntada: boolean,
  ahora: Date = new Date(),
): boolean {
  if (!apuntada || !lugar || e.modalidad !== 'presencial' || e.cancelado) return false;
  // Si se liberó un lugar, todavía no es seguro que se haga: nadie sale de su casa hasta que se complete.
  return lugar.estado === 'aprobado' && ahora < terminaEn(e) && estadoEvento(e, ahora) !== 'falta_uno';
}

function tieneCoordenadas(l: LugarParaLlegar): boolean {
  return l.latitud !== null && l.longitud !== null && Number.isFinite(l.latitud) && Number.isFinite(l.longitud);
}

/** Con coordenadas: Maps y Waze directo al punto. Sin ellas: Maps busca nombre y dirección, y no hay Waze. */
export function enlacesParaLlegar(l: LugarParaLlegar): EnlacesParaLlegar {
  if (tieneCoordenadas(l)) {
    const punto = `${l.latitud},${l.longitud}`;
    return {
      maps: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(punto)}`,
      waze: `https://waze.com/ul?ll=${encodeURIComponent(punto)}&navigate=yes`,
    };
  }
  const busqueda = [l.nombre, l.direccion].filter(Boolean).join(', ');
  return { maps: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(busqueda)}`, waze: null };
}

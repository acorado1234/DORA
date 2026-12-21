/**
 * PUNTO DE ENCUENTRO Y ENLACE: a quién le toca verlos, igual a lo que entrega la base (puntos_ver y puede_ver_enlace()).
 * Sirve para decir "No pudimos cargar…" solo a quien lo tendría que estar viendo. Los permisos los cuida la base.
 */
import { faltanParaDespegar, type EventoParaReglas } from './eventos';

export type QuienMira = { voy: boolean; organizo: boolean; soyAdmin: boolean };

/** El punto de encuentro: quien va, quien organiza y el equipo de DORA, en ganas en persona. */
export function leTocaElPunto(e: Pick<EventoParaReglas, 'modalidad' | 'cancelado'>, quien: QuienMira): boolean {
  return e.modalidad === 'presencial' && !e.cancelado && (quien.voy || quien.organizo || quien.soyAdmin);
}

/** El enlace de un virtual: quien organiza, siempre; quien va, cuando ya se armó. Antes, que no salga no es una falla. */
export function leTocaElEnlace(e: Pick<EventoParaReglas, 'modalidad' | 'cancelado' | 'minimo' | 'inscritos'>, quien: QuienMira): boolean {
  if (e.modalidad !== 'virtual' || e.cancelado) return false;
  return quien.organizo || (quien.voy && faltanParaDespegar(e) === 0);
}

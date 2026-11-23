/**
 * AHORA (reglas): qué momento del encuentro le toca a la persona, para poner arriba de Mi semana
 * UNA acción grande (Cómo llegar o Ya llegué). Sin ubicación en segundo plano: solo la hora.
 * La ventana de "Ya llegué" es la misma de siempre (estaEnVentanaDeLlegada).
 * "Voy en camino" y "¿Ya estás en casa?" se suman aquí cuando entre s21-3.
 */
import { estaEnVentanaDeLlegada, MINUTOS_ANTES_DE_LLEGAR } from './llegadas';

export const HORAS_ANTES_PARA_AHORA = 2;

export type MomentoDelEncuentro = 'antes' | 'en la ventana';

type EncuentroParaAhora = { iniciaEn: Date; modalidad: string; cancelado: boolean };

/** 'antes': de 2 h antes hasta que abre "Ya llegué" (30 min antes). 'en la ventana': la de "Ya llegué". Si no, null. */
export function momentoDelEncuentro(ahora: Date, e: EncuentroParaAhora): MomentoDelEncuentro | null {
  if (e.modalidad !== 'presencial' || e.cancelado) return null;
  if (estaEnVentanaDeLlegada(e.iniciaEn, ahora)) return 'en la ventana';
  const faltan = e.iniciaEn.getTime() - ahora.getTime();
  const enCuantoAbre = MINUTOS_ANTES_DE_LLEGAR * 60_000;
  return faltan > enCuantoAbre && faltan <= HORAS_ANTES_PARA_AHORA * 3_600_000 ? 'antes' : null;
}

/** De todos los encuentros, el que va en "Ahora": el más cercano a la hora que tenga momento. */
export function encuentroDeAhora<T extends EncuentroParaAhora>(
  encuentros: T[], ahora: Date,
): { encuentro: T; momento: MomentoDelEncuentro } | null {
  const distancia = (e: T) => Math.abs(e.iniciaEn.getTime() - ahora.getTime());
  const conMomento = encuentros
    .map((encuentro) => ({ encuentro, momento: momentoDelEncuentro(ahora, encuentro) }))
    .filter((x): x is { encuentro: T; momento: MomentoDelEncuentro } => x.momento !== null)
    .sort((a, b) => distancia(a.encuentro) - distancia(b.encuentro));
  return conMomento[0] ?? null;
}

/** "Ya van 5 de 8" (o "Ya van 5" si no hay tope). */
export function textoYaVan(van: number, maximo: number | null): string {
  return maximo ? `Ya van ${van} de ${maximo}` : `Ya van ${van}`;
}

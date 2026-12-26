/**
 * PANTALLA DEL TALLER (reglas): lo que se proyecta en el salón en /taller/CODIGO/pantalla.
 * Solo números y el título de las ganas, nunca personas. La base ya esconde los entrados
 * con menos de 5 (migración 20270103030000, pantalla_taller): aquí llega null y se invita a escanear.
 * La pantalla se refresca sola cada 10 s leyendo /taller/CODIGO/pantalla/datos.
 */
import { faltanEnNumero } from './eventos';

export const CADA_CUANTO_SE_REFRESCA_MS = 10_000;

export type PantallaDelTaller = {
  nombre: string;
  entrados: number | null;
  titulo: string;
  iniciaEn: string;
  faltan: number | null;
  seArmo: boolean;
};

/** "Escaneá el QR" mientras la base no da número (menos de 5); "Ya entró 1" / "Ya entraron N" con número. */
export function textoDelContador(entrados: number | null): string {
  if (entrados === null || !Number.isInteger(entrados) || entrados < 1) return 'Escaneá el QR';
  return entrados === 1 ? 'Ya entró 1' : `Ya entraron ${entrados}`;
}

/** Lo grande de abajo: "Faltan 3" / "Falta 1" mientras se arma; "Se armó" cuando ya llegó al mínimo. */
export function textoDeLoQueFalta(p: Pick<PantallaDelTaller, 'faltan' | 'seArmo'>): string {
  if (p.seArmo || p.faltan === null || !Number.isInteger(p.faltan) || p.faltan < 1) return 'Se armó';
  return faltanEnNumero(p.faltan);
}

function esNumeroONulo(v: unknown): v is number | null {
  return v === null || (typeof v === 'number' && Number.isFinite(v));
}

/**
 * Lee la respuesta de /taller/CODIGO/pantalla/datos: la pantalla, 'apagado' si el taller ya no está activo,
 * o null si la respuesta no tiene la forma esperada (entonces la pantalla deja lo último y dice "Esperando…").
 */
export function leerPantallaDelTaller(valor: unknown): PantallaDelTaller | 'apagado' | null {
  if (typeof valor !== 'object' || valor === null || !('pantalla' in valor)) return null;
  const p = (valor as { pantalla: unknown }).pantalla;
  if (p === null) return 'apagado';
  if (typeof p !== 'object') return null;
  const c = p as Record<string, unknown>;
  if (typeof c.nombre !== 'string' || typeof c.titulo !== 'string' || typeof c.iniciaEn !== 'string') return null;
  if (!esNumeroONulo(c.entrados) || !esNumeroONulo(c.faltan) || typeof c.seArmo !== 'boolean') return null;
  return { nombre: c.nombre, entrados: c.entrados, titulo: c.titulo, iniciaEn: c.iniciaEn, faltan: c.faltan, seArmo: c.seArmo };
}

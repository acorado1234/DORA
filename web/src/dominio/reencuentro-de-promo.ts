/**
 * REENCUENTRO DE PROMO (reglas): una plantilla en "Tengo ganas de…" para volver a verse con la promo.
 * Solo para mayores de 18 y en la DORA abierta: nunca a cuentas de estudiante ni dentro de una comunidad de institución,
 * para no meter adultos en la puerta de los menores. La promo y el colegio son texto que la persona declara, no un dato verificado.
 * La plantilla solo arma el título y deja "En persona": el mínimo, el lugar del catálogo y la revisión del primer presencial
 * siguen siendo los de siempre (compartir colegio NO cuenta como "ya coincidieron").
 * El texto no sugiere bares ni tragos.
 */
import { TITULO_EVENTO_MAX } from './eventos';

export const PROMO_MAX = 40;
export const COLEGIO_MAX = 60;

export const TEXTOS_PROMO = {
  abrir: '¿Reencuentro de promo?',
  nota: 'Para volver a verse con tu promo. Se arma como todas: en un lugar público y desde 5.',
  promo: 'Tu promo',
  colegio: 'Colegio',
  ejemploPromo: 'Ej. Promo 2014',
  ejemploColegio: 'Ej. Colegio X',
  usar: 'Usar este nombre',
} as const;

type Quien = { esAdulto: boolean; tipoDeComunidad: string };

/** true solo para una persona adulta armando en una comunidad abierta. */
export function puedeUsarPlantillaDePromo({ esAdulto, tipoDeComunidad }: Quien): boolean {
  return esAdulto && tipoDeComunidad === 'abierta';
}

const limpiar = (texto: string) => texto.replace(/\s+/g, ' ').trim();

/** "promo 2014", "Promo 2014" o "2014" → "promo 2014", para que el título no repita la palabra. */
function soloLaPromo(promo: string): string {
  return limpiar(promo).replace(/^promo(ci[oó]n)?\s*/i, '');
}

/**
 * El título armado: "Reencuentro promo 2014 · Colegio X". Sin colegio, solo la promo.
 * null si falta la promo. Nunca pasa del largo máximo del título.
 */
export function tituloDeReencuentro(promo: string, colegio: string): string | null {
  const cual = soloLaPromo(promo).slice(0, PROMO_MAX);
  if (!cual) return null;
  const donde = limpiar(colegio).slice(0, COLEGIO_MAX);
  const titulo = donde ? `Reencuentro promo ${cual} · ${donde}` : `Reencuentro promo ${cual}`;
  return titulo.slice(0, TITULO_EVENTO_MAX).trim();
}

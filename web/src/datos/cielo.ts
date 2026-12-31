/**
 * TU CIELO (acceso a datos, s18-1 parte 2): junta tus comunidades con su brillo y sus lazos.
 * La base da solo conteos (brillo_de_mis_comunidades, lazos_de_mis_comunidades): nunca quiénes.
 * Si alguna de las dos falla, el cielo se dibuja igual, tenue y sin líneas. Las reglas viven en `dominio/cielo.ts`.
 */
import 'server-only';
import { armarCielo, type Cielo, type LazoDelCielo } from '@/dominio/cielo';
import { misComunidades } from './comunidades';
import { crearClienteServidor } from './supabase/servidor';

/** Hasta cuántas estrellas entran en el cielo del perfil. */
const ESTRELLAS_MAX = 12;

type FilaBrillo = { comunidad_id: string; llegaron: number };
type FilaLazo = { comunidad_a: string; comunidad_b: string; en_comun: number };

async function brilloPorComunidad(): Promise<Map<string, number>> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('brillo_de_mis_comunidades');
  if (error || !Array.isArray(data)) return new Map();
  return new Map((data as FilaBrillo[]).map((f) => [f.comunidad_id, f.llegaron]));
}

async function lazosDeMisComunidades(): Promise<LazoDelCielo[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('lazos_de_mis_comunidades');
  if (error || !Array.isArray(data)) return [];
  return (data as FilaLazo[]).map((f) => ({ a: f.comunidad_a, b: f.comunidad_b, enComun: f.en_comun }));
}

export async function miCielo(perfilId: string): Promise<Cielo> {
  const [comunidades, brillo, lazos] = await Promise.all([
    misComunidades(perfilId, ESTRELLAS_MAX), brilloPorComunidad(), lazosDeMisComunidades(),
  ]);
  return armarCielo(comunidades.map((c) => ({ id: c.id, nombre: c.nombre, llegaronEstaSemana: brillo.get(c.id) ?? 0 })), lazos);
}

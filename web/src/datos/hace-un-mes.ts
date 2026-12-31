/**
 * HACE UN MES (acceso a datos, s77-1): junta lo que la base ya me deja ver (mis llegadas, las fotos
 * visibles y las llegadas verificadas de esos encuentros, mis tarjetas cerradas) y deja que
 * dominio/hace-un-mes.ts decida si vuelve un recuerdo. Cerrar la tarjeta guarda una fila en
 * tarjetas_cerradas (migración 20270109030000_tarjetas_cerradas.sql). La tarjeta: componentes/recuerdos/HaceUnMes.tsx.
 */
import 'server-only';
import { DIAS_HASTA, recuerdoDeHaceUnMes, type LlegadaParaRecuerdo, type TipoDeTarjeta } from '@/dominio/hace-un-mes';
import { unido, type Unido } from './eventos';
import { fallo } from './fallo';
import { crearClienteServidor } from './supabase/servidor';

type Supabase = Awaited<ReturnType<typeof crearClienteServidor>>;
type FilaDeLlegada = {
  evento_id: string;
  verificada: boolean;
  eventos: Unido<{
    titulo: string;
    inicia_en: string;
    cancelado: boolean;
    lugar: string | null;
    lugares: Unido<{ nombre: string }>;
    comunidades: Unido<{ slug: string; tipo: string; verificada: boolean }>;
  }>;
};

/** Cuántas filas hay por encuentro en una lista de evento_id. */
function contarPorEncuentro(filas: { evento_id: string }[] | null): Map<string, number> {
  const cuenta = new Map<string, number>();
  for (const f of filas ?? []) cuenta.set(f.evento_id, (cuenta.get(f.evento_id) ?? 0) + 1);
  return cuenta;
}

/** Las claves de mis tarjetas cerradas con la X de ese tipo ("Hace un mes", "Tu segunda vez"). Si falla, ninguna. */
export async function cerradasDe(tipo: TipoDeTarjeta, supabase?: Supabase): Promise<Set<string>> {
  const { data } = await (supabase ?? (await crearClienteServidor())).from('tarjetas_cerradas').select('clave').eq('tipo', tipo);
  return new Set((data ?? []).map((f) => f.clave));
}

/** Mis llegadas recientes con lo que el dominio necesita. Las fotos y llegadas se cuentan solo de la ventana. */
async function misLlegadasParaRecuerdo(supabase: Supabase, perfilId: string, ahora: Date): Promise<LlegadaParaRecuerdo[]> {
  const { data, error } = await supabase
    .from('llegadas')
    .select('evento_id, verificada, eventos(titulo, inicia_en, cancelado, lugar, lugares(nombre), comunidades(slug, tipo, verificada))')
    .eq('perfil_id', perfilId).order('creada', { ascending: false }).limit(30);
  if (error || !data) return [];
  const llegadas = (data as FilaDeLlegada[]).flatMap((f) => {
    const e = unido(f.eventos);
    if (!e) return [];
    const comunidad = unido(e.comunidades);
    return [{
      eventoId: f.evento_id,
      titulo: e.titulo,
      lugar: unido(e.lugares)?.nombre ?? e.lugar,
      comunidadSlug: comunidad?.slug ?? null,
      iniciaEn: new Date(e.inicia_en),
      verificada: f.verificada,
      cancelado: e.cancelado,
      deColegio: comunidad?.tipo === 'institucion' && comunidad.verificada,
      fotosVisibles: 0,
      llegaron: 0,
    }];
  });
  const limite = ahora.getTime() - (DIAS_HASTA + 1) * 86_400_000;
  const enVentana = llegadas.filter((l) => l.iniciaEn.getTime() >= limite).map((l) => l.eventoId);
  if (enVentana.length === 0) return llegadas;
  const [fotos, verificadas] = await Promise.all([
    supabase.from('recuerdos').select('evento_id').in('evento_id', enVentana).eq('oculta', false),
    supabase.from('llegadas').select('evento_id').in('evento_id', enVentana).eq('verificada', true),
  ]);
  const fotosDe = contarPorEncuentro(fotos.data);
  const llegaronA = contarPorEncuentro(verificadas.data);
  return llegadas.map((l) => ({ ...l, fotosVisibles: fotosDe.get(l.eventoId) ?? 0, llegaron: llegaronA.get(l.eventoId) ?? 0 }));
}

/** El recuerdo de hace un mes que vuelve a mi Inicio, o null. Si algo no se puede leer, null (nunca rompe el Inicio). */
export async function miRecuerdoDeHaceUnMes(perfilId: string, ahora: Date = new Date()): Promise<LlegadaParaRecuerdo | null> {
  const supabase = await crearClienteServidor();
  const [llegadas, cerradas] = await Promise.all([
    misLlegadasParaRecuerdo(supabase, perfilId, ahora),
    cerradasDe('hace_un_mes', supabase),
  ]);
  return recuerdoDeHaceUnMes(llegadas, cerradas, ahora);
}

/** La X: no volver a mostrar esa tarjeta. Si ya estaba cerrada, no pasa nada. */
export async function cerrarTarjeta(tipo: TipoDeTarjeta, clave: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('tarjetas_cerradas').insert({ tipo, clave });
  if (error && error.code !== '23505') fallo('cerrar la tarjeta', error);
}

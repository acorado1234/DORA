/**
 * TEXTOS REVISADOS (acceso a datos, solo admin): las ganas en persona ya aprobadas a las que después les cambiaron
 * el título o la descripción, con el texto que sí se revisó al lado del de hoy, y lo que un admin decide.
 * La base vuelve a revisar que quien pide sea admin.
 */
import 'server-only';
import { unido } from './eventos';
import { fallo } from './fallo';
import { crearClienteServidor } from './supabase/servidor';

export type TextoDeGanas = { titulo: string; descripcion: string | null };
/** cambiadoEn va tal cual llega de la base: pasarlo por Date le corta decimales y aceptar_texto ya no lo reconoce. */
export type TextoCambiado = { eventoId: string; cambiadoEn: string; iniciaEn: Date; organizador: string; revisado: TextoDeGanas; hoy: TextoDeGanas };

/** Solo encuentros que vienen y no están cancelados; el que cambió primero, primero. */
export async function textosQueCambiaron(limite = 50): Promise<TextoCambiado[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from('textos_revisados')
    .select('evento_id, titulo, descripcion, cambiado_en, hoy:evento_id!inner(titulo, descripcion, inicia_en, perfiles!organizador_id(nombre))')
    .eq('hoy.cancelado', false).gte('hoy.inicia_en', new Date().toISOString())
    .order('cambiado_en', { ascending: true }).limit(limite);
  if (error) fallo('leer los textos que cambiaron', error);
  type Organiza = { nombre: string };
  type Hoy = TextoDeGanas & { inicia_en: string; perfiles: Organiza | Organiza[] | null };
  type F = TextoDeGanas & { evento_id: string; cambiado_en: string; hoy: Hoy | Hoy[] | null };
  return (data as F[]).flatMap((f) => {
    const hoy = unido(f.hoy);
    if (!hoy) return [];
    return [{
      eventoId: f.evento_id, cambiadoEn: f.cambiado_en, iniciaEn: new Date(hoy.inicia_en), organizador: unido(hoy.perfiles)?.nombre ?? 'Alguien',
      revisado: { titulo: f.titulo, descripcion: f.descripcion }, hoy: { titulo: hoy.titulo, descripcion: hoy.descripcion },
    }];
  });
}

/** false si ese texto ya no esperaba o cambió otra vez (lo dice la base): hay que volver a leerlo. */
function seDecidio(que: string, error: { message: string } | null): boolean {
  if (!error) return true;
  if (error.message.startsWith('Ese texto ya no está esperando')) return false;
  return fallo(que, error);
}

/** El texto de hoy queda como revisado, solo si es el mismo que el admin leyó. */
export async function aceptarTexto(eventoId: string, cambiadoEn: string): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('aceptar_texto', { p_evento: eventoId, p_cambiado_en: cambiadoEn });
  return seDecidio('aceptar el texto', error);
}

export async function volverAlTextoRevisado(eventoId: string): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('volver_al_texto_revisado', { p_evento: eventoId });
  return seDecidio('volver al texto revisado', error);
}

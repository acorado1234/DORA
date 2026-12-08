/**
 * BLOQUEOS (datos, s46-2): bloquear y desbloquear a una persona, saber si la bloqueaste vos,
 * si hay un bloqueo entre las dos (sin decir quién lo puso), de una lista, con quiénes hay bloqueo,
 * y de una lista, a quiénes bloqueaste vos (para la línea privada de un presencial, s46-3).
 * La base decide quién puede ver qué (tabla bloqueos y funciones hay_bloqueo y con_bloqueo, s46-1).
 * Regla de fuego: nada de esto se usa en "Quiénes van" ni saca a nadie de unas ganas.
 */
import 'server-only';
import { primerNombre } from '@/dominio/perfiles';
import { fallo } from './fallo';
import { crearClienteServidor } from './supabase/servidor';

const YA_ESTABA_BLOQUEADA = '23505';

export type PersonaBloqueada = { id: string; nombre: string };

/** Bloquea a esa persona. Si ya estaba bloqueada, no pasa nada. */
export async function bloquear(personaId: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('bloqueos').insert({ bloqueada: personaId });
  if (error && error.code !== YA_ESTABA_BLOQUEADA) fallo('bloquear', error);
}

/** Quita tu bloqueo a esa persona. */
export async function desbloquear(personaId: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('bloqueos').delete().eq('bloqueada', personaId);
  if (error) fallo('desbloquear', error);
}

/** ¿La bloqueaste vos? (La base solo te deja leer tus propios bloqueos.) */
export async function laBloqueeYo(personaId: string): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('bloqueos').select('bloqueada').eq('bloqueada', personaId).maybeSingle();
  if (error) fallo('leer tus bloqueos', error);
  return data !== null;
}

/** ¿Hay un bloqueo entre vos y esa persona, en cualquier dirección? */
export async function hayBloqueoCon(miId: string, personaId: string): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('hay_bloqueo', { p_a: miId, p_b: personaId });
  if (error) fallo('leer los bloqueos', error);
  return data === true;
}

/** Las personas que bloqueaste, con su primer nombre, de la más nueva a la más vieja. */
export async function misBloqueadas(): Promise<PersonaBloqueada[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('bloqueos')
    .select('bloqueada, perfiles!bloqueada(nombre)').order('creado_en', { ascending: false });
  if (error) fallo('leer tus bloqueos', error);
  type F = { bloqueada: string; perfiles: { nombre: string } | { nombre: string }[] | null };
  return (data as F[]).map((f) => {
    const perfil = Array.isArray(f.perfiles) ? f.perfiles[0] : f.perfiles;
    return { id: f.bloqueada, nombre: perfil ? primerNombre(perfil.nombre) : 'Alguien' };
  });
}

/** De esas personas, las que tienen un bloqueo con vos (para filtrar Cerca). */
export async function conBloqueo(personas: string[]): Promise<Set<string>> {
  if (personas.length === 0) return new Set();
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('con_bloqueo', { p_personas: [...new Set(personas)] });
  if (error) fallo('leer los bloqueos', error);
  return new Set(data as string[]);
}

/** De esas personas, las que bloqueaste vos (la base solo te deja leer tus propios bloqueos). */
export async function bloqueadasPorMiEntre(personas: string[]): Promise<Set<string>> {
  if (personas.length === 0) return new Set();
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('bloqueos').select('bloqueada').in('bloqueada', [...new Set(personas)]);
  if (error) fallo('leer tus bloqueos', error);
  return new Set((data as { bloqueada: string }[]).map((f) => f.bloqueada));
}

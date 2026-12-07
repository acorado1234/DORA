'use server';
/**
 * BLOQUEAR A UNA PERSONA (acciones, s46-2): bloquear desde su perfil y desbloquear desde su perfil o desde
 * "Personas que bloqueaste". Nunca saca a nadie de unas ganas (regla de fuego).
 */
import { refresh } from 'next/cache';
import { bloquear, desbloquear } from '@/datos/bloqueos';
import { exigirPerfil } from '@/datos/sesion';
import { esIdValido } from '@/dominio/ids';

export async function bloquearPersona(personaId: string): Promise<void> {
  const { perfil } = await exigirPerfil();
  if (!esIdValido(personaId) || personaId === perfil.id) return;
  await bloquear(personaId);
  refresh();
}

export async function desbloquearPersona(personaId: string): Promise<void> {
  await exigirPerfil();
  if (!esIdValido(personaId)) return;
  await desbloquear(personaId);
  refresh();
}

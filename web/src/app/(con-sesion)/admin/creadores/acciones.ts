'use server';
/**
 * ADMIN · CREADORES (acción): poner o quitar la marca "Creador" a una comunidad abierta.
 * Antes se revisa que sea admin; la base lo vuelve a revisar (marcar_creador).
 */
import { refresh } from 'next/cache';
import { marcarCreador } from '@/datos/comunidades';
import { soyAdmin } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { esIdValido } from '@/dominio/ids';

export async function marcarCreadorAccion(comunidadId: string, valor: boolean): Promise<void> {
  await exigirPerfil();
  if (!(await soyAdmin()) || !esIdValido(comunidadId)) return;
  await marcarCreador(comunidadId, valor).catch(() => undefined);
  refresh();
}

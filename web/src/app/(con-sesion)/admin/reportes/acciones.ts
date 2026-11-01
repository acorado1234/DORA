'use server';
/**
 * ADMIN · REPORTES (acción): dejar visible u ocultar una publicación reportada.
 * Cierra todos sus reportes abiertos. Antes se revisa que sea admin; la base lo vuelve a revisar.
 */
import { refresh } from 'next/cache';
import { soyAdmin } from '@/datos/lugares';
import { resolverReporte } from '@/datos/publicaciones';
import { exigirPerfil } from '@/datos/sesion';
import { esIdValido } from '@/dominio/ids';

export async function resolverReporteAccion(publicacionId: string, ocultar: boolean): Promise<void> {
  await exigirPerfil();
  if (!(await soyAdmin()) || !esIdValido(publicacionId)) return;
  await resolverReporte(publicacionId, ocultar).catch(() => undefined);
  refresh();
}

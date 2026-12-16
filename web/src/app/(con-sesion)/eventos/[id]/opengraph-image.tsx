/**
 * IMAGEN AL COMPARTIR UNAS GANAS (convención opengraph-image de Next): WhatsApp, TikTok e Instagram la piden sin cuenta.
 * Lee solo la vista pública, así que respeta su regla: canceladas, pasadas o de estudiantes dan la imagen general.
 * No se guarda en caché: el contador cambia con cada "Yo también".
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { ImagenDeGanas, MEDIDAS_IMAGEN } from '@/componentes/compartir/ImagenDeGanas';
import { vistaPublicaDeGanas } from '@/datos/publico';
import { esIdValido } from '@/dominio/ids';

export const alt = 'Unas ganas en DORA: qué, qué día, en qué zona y cuántas personas faltan';
export const size = MEDIDAS_IMAGEN;
export const contentType = 'image/png';

async function palabraDora(): Promise<string> {
  const svg = await readFile(path.join(process.cwd(), 'public/marca/dora-palabra-actual.svg'));
  return `data:image/svg+xml;base64,${svg.toString('base64')}`;
}

export default async function Imagen({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [vista, palabra] = await Promise.all([esIdValido(id) ? vistaPublicaDeGanas(id, null) : null, palabraDora()]);
  return new ImageResponse(<ImagenDeGanas vista={vista} palabra={palabra} />, { ...size, headers: { 'Cache-Control': 'private, no-store' } });
}

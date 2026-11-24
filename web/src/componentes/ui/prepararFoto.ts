'use client';
/**
 * PREPARAR UNA FOTO EN EL TELÉFONO: antes de subir, la foto se vuelve a dibujar en un lienzo
 * y se guarda como JPEG de 1 MB o menos (dominio/recuerdos.ts decide los tamaños).
 * Al volver a dibujarla se pierde todo el EXIF, también la ubicación GPS: lo que viaja es solo la imagen.
 * La usan Recuerdos y, cuando llegue, 'Mis salidas' (s26-2), que sube varias de una vez.
 */
import { comprimirRecuerdo, medidasParaRecuerdo } from '@/dominio/recuerdos';

/** Dibuja la foto con el lado largo en `lado` y la guarda como JPEG con esa calidad. */
function codificarJpeg(imagen: ImageBitmap, lado: number, calidad: number): Promise<Blob> {
  const { ancho, alto } = medidasParaRecuerdo(imagen.width, imagen.height, lado);
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  lienzo.getContext('2d')!.drawImage(imagen, 0, 0, ancho, alto);
  return new Promise((listo, falla) => lienzo.toBlob((b) => (b ? listo(b) : falla(new Error('Sin foto'))), 'image/jpeg', calidad));
}

/**
 * La foto lista para subir, sin EXIF ni GPS, o null si ni achicada baja de 1 MB.
 * Si el archivo no es una imagen que el teléfono pueda abrir, falla (quien llama muestra el error).
 */
export async function prepararFotoParaSubir(archivo: Blob): Promise<Blob | null> {
  const imagen = await createImageBitmap(archivo, { imageOrientation: 'from-image' });
  try {
    return await comprimirRecuerdo((lado, calidad) => codificarJpeg(imagen, lado, calidad));
  } finally {
    imagen.close();
  }
}

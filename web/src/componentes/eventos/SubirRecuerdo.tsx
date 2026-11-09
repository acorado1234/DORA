'use client';
/**
 * SUBIR UNA FOTO A RECUERDOS: se elige del teléfono, se achica ahí mismo a 1 MB o menos
 * (dominio/recuerdos.ts decide cómo) y recién entonces viaja. La base revisa quién puede.
 */
import { startTransition, useActionState, useState, type ChangeEvent } from 'react';
import { subirRecuerdoAccion, type EstadoRecuerdo } from '@/app/(con-sesion)/eventos/acciones';
import { comprimirRecuerdo, medidasParaRecuerdo } from '@/dominio/recuerdos';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

const INICIAL: EstadoRecuerdo = {};

/** Dibuja la foto con el lado largo en `lado` y la guarda como JPEG con esa calidad. */
function codificarJpeg(imagen: ImageBitmap, lado: number, calidad: number): Promise<Blob> {
  const { ancho, alto } = medidasParaRecuerdo(imagen.width, imagen.height, lado);
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  lienzo.getContext('2d')!.drawImage(imagen, 0, 0, ancho, alto);
  return new Promise((listo, falla) => lienzo.toBlob((b) => (b ? listo(b) : falla(new Error('Sin foto'))), 'image/jpeg', calidad));
}

export function SubirRecuerdo({ eventoId, quedan }: { eventoId: string; quedan: number }) {
  const [{ error, subida }, accion, subiendo] = useActionState(subirRecuerdoAccion, INICIAL);
  const [preparando, setPreparando] = useState(false);
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const ocupado = preparando || subiendo;

  async function alElegir(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;
    setErrorLocal(null);
    setPreparando(true);
    try {
      const imagen = await createImageBitmap(archivo, { imageOrientation: 'from-image' });
      const foto = await comprimirRecuerdo((lado, calidad) => codificarJpeg(imagen, lado, calidad));
      imagen.close();
      if (!foto) {
        setErrorLocal('Esa foto es muy pesada aun achicada. Probá con otra.');
        return;
      }
      const datos = new FormData();
      datos.set('eventoId', eventoId);
      datos.set('foto', foto, 'foto.jpg');
      startTransition(() => accion(datos));
    } catch {
      setErrorLocal('No pudimos abrir esa foto. Probá con otra.');
    } finally {
      setPreparando(false);
    }
  }

  return (
    <div className={estilos.punto}>
      <label className={`${ui.boton} ${ui.primario} ${ui.bloque} ${estilos.subirFoto}`} aria-disabled={ocupado}>
        {preparando ? 'Preparando la foto…' : subiendo ? 'Subiendo…' : 'Subir foto'}
        <input type="file" accept="image/*" className={estilos.archivoOculto} onChange={alElegir} disabled={ocupado} />
      </label>
      <p className={ui.nota} role="status">
        {subida && !error ? '¡Listo! Ya la ven quienes se apuntaron. ' : ''}
        {quedan === 1 ? 'Podés subir 1 más.' : `Podés subir ${quedan} más.`}
      </p>
      {(errorLocal ?? error) && <p className={ui.error} role="alert">{errorLocal ?? error}</p>}
    </div>
  );
}

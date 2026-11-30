'use client';
/**
 * SUBIR UNA FOTO A RECUERDOS: se elige del teléfono, se prepara ahí mismo (1 MB o menos, sin EXIF
 * ni ubicación: componentes/ui/prepararFoto.ts) y recién entonces viaja. La base revisa quién puede.
 */
import { startTransition, useActionState, useState, type ChangeEvent } from 'react';
import { subirRecuerdoAccion, type EstadoRecuerdo } from '@/app/(con-sesion)/eventos/acciones';
import { prepararFotoParaSubir } from '@/componentes/ui/prepararFoto';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

const INICIAL: EstadoRecuerdo = {};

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
      const foto = await prepararFotoParaSubir(archivo);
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

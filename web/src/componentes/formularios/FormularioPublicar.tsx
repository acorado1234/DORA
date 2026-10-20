'use client';
/**
 * FORMULARIO PUBLICAR: escribir en el muro de la comunidad, con enlace opcional.
 * Si algo falla, lo escrito se queda en su lugar para no perderlo.
 */
import { useActionState, useState } from 'react';
import { publicarAccion, type EstadoPublicar } from '@/app/(con-sesion)/comunidades/acciones';
import { TEXTO_PUBLICACION_MAX } from '@/dominio/publicaciones';
import ui from '@/componentes/ui/ui.module.css';
import estilos from '@/componentes/comunidades/nacimiento.module.css';

const INICIAL: EstadoPublicar = { errores: {} };

export function FormularioPublicar({ slug }: { slug: string }) {
  const [{ errores, datos, general }, accion, publicando] = useActionState(publicarAccion, INICIAL);
  const [largo, setLargo] = useState(0);
  const [conEnlace, setConEnlace] = useState(false);

  return (
    <form action={accion} className={estilos.publicar} noValidate onReset={() => setLargo(0)}>
      <input type="hidden" name="slug" value={slug} />
      <label className={ui.etiqueta} htmlFor="texto">Escribile a la comunidad</label>
      <textarea id="texto" name="texto" className={ui.entrada} maxLength={TEXTO_PUBLICACION_MAX} rows={3}
        placeholder="Un aviso, una idea, algo que encontraste…" defaultValue={datos?.texto}
        onChange={(e) => setLargo(e.target.value.length)} aria-invalid={!!errores.texto} />
      {errores.texto && <p className={ui.error}>{errores.texto}</p>}

      {(conEnlace || datos?.enlace) && (
        <div className={ui.campo}>
          <label className={ui.etiqueta} htmlFor="enlace">Enlace</label>
          <input id="enlace" name="enlace" className={ui.entrada} inputMode="url" placeholder="youtube.com/…"
            defaultValue={datos?.enlace} aria-invalid={!!errores.enlace} />
          {errores.enlace && <p className={ui.error}>{errores.enlace}</p>}
        </div>
      )}

      {general && <p className={ui.error} role="alert">{general}</p>}
      <div className={estilos.pie}>
        {!conEnlace && !datos?.enlace
          ? <button type="button" className={`${ui.boton} ${ui.suave}`} onClick={() => setConEnlace(true)}>+ Enlace</button>
          : <span />}
        <span className={estilos.contador} aria-live="polite">{largo > TEXTO_PUBLICACION_MAX - 100 ? `${largo}/${TEXTO_PUBLICACION_MAX}` : ''}</span>
        <button type="submit" className={`${ui.boton} ${ui.primario}`} disabled={publicando}>
          {publicando ? 'Publicando…' : 'Publicar'}
        </button>
      </div>
    </form>
  );
}

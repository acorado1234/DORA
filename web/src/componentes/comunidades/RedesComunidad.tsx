'use client';
/**
 * REDES DE LA COMUNIDAD: el formulario (Instagram, TikTok, web) para quien la creó, en Editar comunidad.
 * Los avisos vienen de dominio/redes (nunca un número ni un chat privado); la base revisa lo mismo.
 */
import { useActionState } from 'react';
import { guardarRedesAccion, type EstadoRedes } from '@/app/(con-sesion)/comunidades/acciones';
import type { Red, RedesDeComunidad } from '@/dominio/redes';
import ui from '@/componentes/ui/ui.module.css';

const CAMPOS: { red: Red; etiqueta: string; ejemplo: string }[] = [
  { red: 'instagram', etiqueta: 'Instagram', ejemplo: '@tucomunidad' },
  { red: 'tiktok', etiqueta: 'TikTok', ejemplo: '@tucomunidad' },
  { red: 'web', etiqueta: 'Web', ejemplo: 'tucomunidad.com' },
];

const SIN_CAMBIO: EstadoRedes = {};

export function FormularioRedes({ comunidadId, actuales }: { comunidadId: string; actuales: RedesDeComunidad }) {
  const [{ errores, error, guardado, datos }, accion, guardando] = useActionState(guardarRedesAccion, SIN_CAMBIO);
  return (
    <form action={accion} className={ui.tarjeta} aria-labelledby="redes-titulo">
      <input type="hidden" name="comunidadId" value={comunidadId} />
      <h2 id="redes-titulo" className={ui.titulo}>Redes de la comunidad</h2>
      <p className={ui.nota}>Opcional. Se ven en la página de la comunidad.</p>
      {CAMPOS.map(({ red, etiqueta, ejemplo }) => (
        <div key={red} className={ui.campo}>
          <label className={ui.etiqueta} htmlFor={`red-${red}`}>{etiqueta}</label>
          <input className={ui.entrada} id={`red-${red}`} name={red} defaultValue={datos?.[red] ?? actuales[red] ?? ''} placeholder={ejemplo}
            autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-invalid={Boolean(errores?.[red])} />
          {errores?.[red] && <p className={ui.error} role="alert">{errores[red]}</p>}
        </div>
      ))}
      <button type="submit" className={`${ui.boton} ${ui.suave} ${ui.bloque}`} disabled={guardando}>
        {guardando ? 'Guardando…' : 'Guardar redes'}
      </button>
      {guardado && !error && !errores && <p className={ui.nota} role="status">Listo, ya se ven en la comunidad.</p>}
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}

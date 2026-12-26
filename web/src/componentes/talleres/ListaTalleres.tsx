'use client';
/**
 * LISTA DE TALLERES (admin): cada taller con sus ganas, su enlace para copiar y el botón para apagarlo o encenderlo.
 * Activo, "Proyectar" abre la pantalla para el proyector del salón (/taller/CODIGO/pantalla).
 * Apagado, su enlace dice "Este enlace de taller ya no está activo" y ya no anota de dónde llegó nadie.
 */
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { cambiarTallerAccion, type EstadoCambiarTaller } from '@/app/(con-sesion)/admin/talleres/acciones';
import type { TallerDeAdmin } from '@/datos/talleres';
import { rutaDePantallaDelTaller } from '@/dominio/talleres';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './talleres.module.css';

export type TallerConEnlace = TallerDeAdmin & { enlace: string };

const INICIAL: EstadoCambiarTaller = {};

function CopiarEnlace({ taller }: { taller: TallerConEnlace }) {
  const [copiado, setCopiado] = useState(false);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(taller.enlace);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  }
  return (
    <button type="button" className={`${ui.boton} ${ui.suave}`} onClick={copiar} aria-label={`Copiar el enlace de ${taller.nombre}`}>
      {copiado ? 'Copiado' : 'Copiar enlace'}
    </button>
  );
}

function BotonActivo({ taller }: { taller: TallerConEnlace }) {
  const [{ error }, accion, enviando] = useActionState(cambiarTallerAccion, INICIAL);
  return (
    <form action={accion}>
      <input type="hidden" name="tallerId" value={taller.id} />
      <input type="hidden" name="activo" value={taller.activo ? 'no' : 'si'} />
      <button type="submit" className={`${ui.boton} ${ui.suave}`} disabled={enviando}
        aria-label={`${taller.activo ? 'Apagar' : 'Encender'} ${taller.nombre}`}>
        {taller.activo ? 'Apagar' : 'Encender'}
      </button>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}

export function ListaTalleres({ talleres }: { talleres: TallerConEnlace[] | null }) {
  if (talleres === null) return <div className={ui.tarjeta}><p className={ui.nota}>No pudimos leer los talleres. Probá de nuevo en un momento.</p></div>;
  if (talleres.length === 0) {
    return (
      <div className={ui.tarjeta}>
        <p className={ui.titulo}>Todavía no hay talleres</p>
        <p className={ui.nota}>Creá el primero aquí abajo y compartí su enlace en el taller.</p>
      </div>
    );
  }
  return (
    <ul className={estilos.lista} aria-label="Talleres">
      {talleres.map((t) => (
        <li key={t.id} className={ui.tarjeta} data-activo={t.activo}>
          <div>
            <p className={ui.titulo}>{t.nombre}</p>
            <p className={ui.nota}>{t.activo ? 'Activo' : 'Apagado'} · lleva a «{t.ganas}»</p>
          </div>
          <p className={estilos.enlace}>{t.enlace}</p>
          <div className={estilos.acciones}>
            {t.activo && <CopiarEnlace taller={t} />}
            {t.activo && (
              <Link className={`${ui.boton} ${ui.suave}`} href={rutaDePantallaDelTaller(t.codigo)} target="_blank"
                aria-label={`Proyectar ${t.nombre}`}>Proyectar</Link>
            )}
            <BotonActivo taller={t} />
          </div>
        </li>
      ))}
    </ul>
  );
}

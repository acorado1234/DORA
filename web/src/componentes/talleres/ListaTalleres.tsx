'use client';
/**
 * LISTA DE TALLERES (admin): cada taller con sus ganas, su enlace para copiar y el botón para apagarlo o encenderlo.
 * Activo, "Proyectar" abre la pantalla para el proyector del salón (/taller/CODIGO/pantalla), "Imprimir hoja" la hoja
 * para pegar en el salón (/taller/CODIGO/hoja) y "Copiar mensaje para el colegio" copia los dos enlaces para quien coordina.
 * Apagado, su enlace dice "Este enlace de taller ya no está activo" y ya no anota de dónde llegó nadie.
 */
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { cambiarTallerAccion, type EstadoCambiarTaller } from '@/app/(con-sesion)/admin/talleres/acciones';
import type { TallerDeAdmin } from '@/datos/talleres';
import { rutaDeHojaDelTaller, rutaDePantallaDelTaller } from '@/dominio/talleres';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './talleres.module.css';

export type TallerConEnlace = TallerDeAdmin & { enlace: string; mensaje: string };

const INICIAL: EstadoCambiarTaller = {};

/** Copia un texto al portapapeles y dice "Copiado" cuando lo logra. */
function BotonCopiar({ texto, etiqueta, descripcion }: { texto: string; etiqueta: string; descripcion: string }) {
  const [copiado, setCopiado] = useState(false);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  }
  return (
    <button type="button" className={`${ui.boton} ${ui.suave}`} onClick={copiar} aria-label={descripcion}>
      {copiado ? 'Copiado' : etiqueta}
    </button>
  );
}

/** Lo que solo tiene sentido con el taller activo: copiar, proyectar, imprimir y el mensaje para el colegio. */
function AccionesDeTallerActivo({ taller }: { taller: TallerConEnlace }) {
  return (
    <>
      <BotonCopiar texto={taller.enlace} etiqueta="Copiar enlace" descripcion={`Copiar el enlace de ${taller.nombre}`} />
      <Link className={`${ui.boton} ${ui.suave}`} href={rutaDePantallaDelTaller(taller.codigo)} target="_blank"
        aria-label={`Proyectar ${taller.nombre}`}>Proyectar</Link>
      <Link className={`${ui.boton} ${ui.suave}`} href={rutaDeHojaDelTaller(taller.codigo)} target="_blank"
        aria-label={`Imprimir la hoja de ${taller.nombre}`}>Imprimir hoja</Link>
      <BotonCopiar texto={taller.mensaje} etiqueta="Copiar mensaje para el colegio"
        descripcion={`Copiar el mensaje para el colegio de ${taller.nombre}`} />
    </>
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
            {t.activo && <AccionesDeTallerActivo taller={t} />}
            <BotonActivo taller={t} />
          </div>
        </li>
      ))}
    </ul>
  );
}

'use client';
/**
 * BOTONES DE COMUNIDAD: unirme / salir (con estado "cargando") e invitar por WhatsApp.
 */
import { useFormStatus } from 'react-dom';
import { salirAccion, unirmeAccion } from '@/app/(con-sesion)/comunidades/acciones';
import ui from '@/componentes/ui/ui.module.css';

function BotonEnvio({ texto, cargando, suave }: { texto: string; cargando: string; suave?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`${ui.boton} ${suave ? ui.suave : ui.primario} ${ui.bloque}`} disabled={pending}>
      {pending ? cargando : texto}
    </button>
  );
}

export function BotonMembresia({ comunidadId, soyMiembro }: { comunidadId: string; soyMiembro: boolean }) {
  return (
    <form action={soyMiembro ? salirAccion : unirmeAccion}>
      <input type="hidden" name="comunidadId" value={comunidadId} />
      {soyMiembro ? <BotonEnvio texto="Salir" cargando="Saliendo…" suave /> : <BotonEnvio texto="Unirme" cargando="Uniéndote…" />}
    </form>
  );
}

export function BotonInvitar({ nombre, url, faltan }: { nombre: string; url: string; faltan: number }) {
  const texto = faltan > 0
    ? `Estoy armando "${nombre}" en DORA y nace cuando llegamos a 5. Faltan ${faltan}, ¿te sumás? ${url}`
    : `Sumate a "${nombre}" en DORA: ${url}`;
  return (
    <a className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer">
      Invitar por WhatsApp
    </a>
  );
}

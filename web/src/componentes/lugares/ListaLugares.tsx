'use client';
/**
 * LISTA DE LUGARES (admin): el catálogo con su estado, un botón para apagar o encender cada uno y el interruptor
 * "Techado" (un lugar techado se puede ofrecer como plan B "Si llueve", ver dominio/si-llueve.ts).
 * Apagado = ya no aparece al armar un encuentro. De a 30, el más nuevo primero; "Ver más" trae los anteriores.
 */
import Link from 'next/link';
import { useActionState } from 'react';
import { cambiarLugarAccion, cambiarTechadoAccion, type EstadoCambiarLugar } from '@/app/(con-sesion)/admin/lugares/acciones';
import type { LugarConEstado } from '@/datos/lugares';
import { nombreDeTipo } from '@/dominio/lugares';
import { cursorATexto, type Pagina } from '@/dominio/paginas';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './lugares.module.css';

const INICIAL: EstadoCambiarLugar = {};

function BotonActivo({ lugar }: { lugar: LugarConEstado }) {
  const [{ error }, accion, enviando] = useActionState(cambiarLugarAccion, INICIAL);
  return (
    <form action={accion} className={estilos.accion}>
      <input type="hidden" name="lugarId" value={lugar.id} />
      <input type="hidden" name="activo" value={lugar.activo ? 'no' : 'si'} />
      <button type="submit" className={`${ui.boton} ${ui.suave}`} disabled={enviando}
        aria-label={`${lugar.activo ? 'Apagar' : 'Encender'} ${lugar.nombre}`}>
        {lugar.activo ? 'Apagar' : 'Encender'}
      </button>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}

function InterruptorTechado({ lugar }: { lugar: LugarConEstado }) {
  const [{ error }, accion, enviando] = useActionState(cambiarTechadoAccion, INICIAL);
  return (
    <form action={accion} className={estilos.techado}>
      <input type="hidden" name="lugarId" value={lugar.id} />
      <input type="hidden" name="techado" value={lugar.techado ? 'no' : 'si'} />
      <button type="submit" role="switch" aria-checked={lugar.techado} className={estilos.interruptor} disabled={enviando}
        aria-label={`Techado: ${lugar.nombre}`}>
        <span className={estilos.perilla} aria-hidden="true" />
        Techado
      </button>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}

export function ListaLugares({ pagina, desdeElPrincipio }: { pagina: Pagina<LugarConEstado>; desdeElPrincipio: boolean }) {
  const { filas: lugares, siguiente } = pagina;
  if (lugares.length === 0 && desdeElPrincipio) {
    return (
      <div className={ui.tarjeta}>
        <p className={ui.titulo}>Todavía no hay lugares</p>
        <p className={ui.nota}>Sin lugares no hay presenciales. Agregá el primero aquí abajo.</p>
      </div>
    );
  }
  return (
    <>
      <ul className={estilos.lista} aria-label="Lugares del catálogo">
        {lugares.map((l) => (
          <li key={l.id} className={estilos.fila} data-activo={l.activo}>
            <div className={estilos.info}>
              <b>{l.nombre}</b>
              <span>{nombreDeTipo(l.tipo)}{l.zona ? ` · ${l.zona}` : ''}{l.seConsume ? ' · se consume' : ''}</span>
              <span>{l.direccion}</span>
              {!l.activo && <span className={estilos.apagado}>Apagado</span>}
              <InterruptorTechado lugar={l} />
            </div>
            <BotonActivo lugar={l} />
          </li>
        ))}
      </ul>
      {siguiente ? (
        <Link href={`/admin/lugares?antes=${encodeURIComponent(cursorATexto(siguiente))}`} className={`${ui.boton} ${ui.suave}`}>Ver más</Link>
      ) : !desdeElPrincipio && (
        <p className={ui.nota}>Ya viste todos los lugares.</p>
      )}
    </>
  );
}

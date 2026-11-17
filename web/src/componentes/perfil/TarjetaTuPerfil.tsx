/**
 * TARJETA "TU PERFIL": los 4 logros de arranque (dominio/perfiles.ts), hechos o por hacer.
 * Cada pendiente lleva a donde se cumple. Desaparece cuando están los 4.
 */
import Link from 'next/link';
import { cuantosLogros, type Logro } from '@/dominio/perfiles';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './perfil.module.css';

function Contenido({ logro }: { logro: Logro }) {
  return (
    <>
      <i className={estilos.marca} aria-hidden="true">✓</i>
      <div>
        <b>{logro.titulo}</b>
        <span>{logro.pista}</span>
      </div>
      {!logro.hecho && logro.enlace && <i className={estilos.ir} aria-hidden="true">›</i>}
    </>
  );
}

export function TarjetaTuPerfil({ logros }: { logros: readonly Logro[] }) {
  return (
    <section className={`${ui.tarjeta} ${estilos.logros}`} aria-labelledby="tu-perfil" data-logros={cuantosLogros(logros)}>
      <div className={estilos.cabeza}>
        <h2 id="tu-perfil" className={ui.titulo}>Tu perfil</h2>
        <span className={estilos.avance}>{cuantosLogros(logros)} de {logros.length}</span>
      </div>
      <ul className={estilos.lista} aria-label="Logros de arranque">
        {logros.map((l) => {
          const clase = `${estilos.logro} ${l.hecho ? estilos.hecho : ''}`;
          return (
            <li key={l.id} data-logro={l.id} data-hecho={l.hecho}>
              {!l.hecho && l.enlace
                ? <Link className={clase} href={l.enlace}><Contenido logro={l} /></Link>
                : <div className={clase}><Contenido logro={l} /></div>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

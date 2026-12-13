/**
 * GANAS DE OTROS LUGARES (s50-4): cuando se acaba lo cercano, Para vos sigue con unas pocas ganas de otras zonas
 * para inspirar. Solo qué, en qué zona y "Faltan N": sin caras, sin nombres y sin el lugar exacto.
 * "Armalas aquí" abre "Tengo ganas de…" con el título y la modalidad (?inspirada=<id>); el lugar lo elegís vos.
 * Al final, siempre un cierre amable en vez de pantalla en blanco.
 */
import Link from 'next/link';
import type { GanasDeParaVos } from '@/datos/feed';
import { numerosDeGanas } from '@/dominio/para-vos';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './feed.module.css';

function TarjetaDeOtroLugar({ g }: { g: GanasDeParaVos }) {
  return (
    <article className={`${ui.tarjeta} ${estilos.inspiracion}`} aria-label={`Ganas de otro lugar: ${g.titulo}`}>
      <span className={ui.nota}>En {g.zonaDelLugar}</span>
      <b className={ui.titulo}>{g.titulo}</b>
      <span className={ui.nota}>{numerosDeGanas(g)}</span>
      <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href={`/ganas/nueva?inspirada=${g.id}`}>Armalas aquí</Link>
    </article>
  );
}

export function GanasDeOtrosLugares({ ganas }: { ganas: GanasDeParaVos[] }) {
  return (
    <section className={estilos.inspiraciones} aria-label="Ganas de otros lugares">
      {ganas.length > 0 && (
        <>
          <p className={ui.eyebrow}>Ganas de otros lugares</p>
          <p className={ui.nota}>Se están armando en otras zonas. Si te dan ganas, armalas en la tuya.</p>
          {ganas.map((g) => <TarjetaDeOtroLugar key={g.id} g={g} />)}
        </>
      )}
      <div className={`${ui.tarjeta} ${estilos.inspiracion}`}>
        <b className={ui.titulo}>Por ahora es todo.</b>
        <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href="/ganas/nueva">¿Tirás unas ganas?</Link>
      </div>
    </section>
  );
}

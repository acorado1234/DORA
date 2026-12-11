/**
 * LO QUE QUIERO HACER (s26-4, perfil): las ganas abiertas que tiró la persona, 5 y "Ver más" (?ganas=todas), sin JavaScript.
 * En tu perfil: "Agregar" abre "Tengo ganas de…" (las ganas se crean con las reglas de siempre); sin ninguna, una nota.
 * En el de otra persona: cada una trae "Yo también" (el flujo de siempre); sin ninguna, nada.
 * Qué ganas llegan aquí lo decide dominio/lo-que-quiero-hacer.ts.
 */
import Link from 'next/link';
import { BotonVoy } from '@/componentes/eventos/BotonesEvento';
import { TarjetaEvento } from '@/componentes/eventos/PiezasEvento';
import type { Evento } from '@/datos/eventos';
import type { Lugar } from '@/datos/lugares';
import { tituloLoQueQuiere } from '@/dominio/lo-que-quiero-hacer';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './perfil.module.css';

type Props = {
  esLaMismaPersona: boolean;
  ganas: Evento[];
  lugares: Map<string, Lugar>;
  hayMas: boolean;
  rutaBase: string;
  /** Las ganas a las que ya dijiste "Yo también": en vez del botón, "Ya vas". */
  yaVoy?: Set<string>;
};

export function LoQueQuieroHacer({ esLaMismaPersona, ganas, lugares, hayMas, rutaBase, yaVoy }: Props) {
  if (!esLaMismaPersona && ganas.length === 0) return null;
  return (
    <section className={ui.tarjeta} aria-labelledby="quiero-titulo">
      <p className={ui.eyebrow} id="quiero-titulo">{tituloLoQueQuiere(esLaMismaPersona)}</p>
      {ganas.length === 0
        ? <p className={ui.nota}>Lo que tirés con “Tengo ganas de…” aparece aquí, para que otras personas se sumen.</p>
        : (
          <ul className={estilos.lista}>
            {ganas.map((g) => (
              <li key={g.id} className={estilos.ganasDelPerfil}>
                <TarjetaEvento evento={g} lugar={g.lugarId ? lugares.get(g.lugarId) ?? null : null} />
                {!esLaMismaPersona && (yaVoy?.has(g.id)
                  ? <p className={ui.nota} style={{ textAlign: 'center' }}>Ya vas</p>
                  : <BotonVoy eventoId={g.id} contador={{ minimo: g.minimo, van: g.inscritos }} />)}
              </li>
            ))}
          </ul>
        )}
      {hayMas && <Link href={`${rutaBase}?ganas=todas#quiero-titulo`} scroll={false} className={estilos.salidasVerMas}>Ver más</Link>}
      {esLaMismaPersona && <Link className={`${ui.boton} ${ui.suave} ${ui.bloque} ${estilos.agregarGanas}`} href="/ganas/nueva">Agregar</Link>}
    </section>
  );
}

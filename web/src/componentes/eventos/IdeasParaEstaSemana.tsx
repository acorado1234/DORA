/**
 * IDEAS PARA ESTA SEMANA: carrusel en Cerca con sugerencias de DORA (dominio/ideas.ts), marcadas "Idea".
 * Nunca llevan persona, foto, "Faltan N" ni "Yo también": no son ganas de nadie todavía.
 * "Armarlas" abre "Tengo ganas de…" ya lleno (?idea=<id>); nada se crea hasta que la persona envía.
 * Con un momento de Guatemala activo (quincena, puente, propósito de año nuevo… dominio/momentos.ts), sus ideas van
 * primero y dicen de qué momento son.
 * "Hay mesa" (s36-2) va primero: una mesa que un lugar del catálogo le guarda a DORA. "Lo armo" abre
 * "Tengo ganas de…" con lugar, día y hora puestos (?hueco=<id>); si otras ganas ya la tomaron, lleva a sumarse.
 */
import Link from 'next/link';
import type { HuecoDeLaSemana } from '@/datos/huecos';
import { cuandoEs } from '@/dominio/eventos';
import { notaDelHueco, queHacerConElHueco } from '@/dominio/huecos';
import { cuandoLaIdea, type IdeaConFecha } from '@/dominio/ideas';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './ideas.module.css';

function TarjetaMesa({ mesa, ahora }: { mesa: HuecoDeLaSemana; ahora: Date }) {
  const que = queHacerConElHueco(mesa);
  const donde = mesa.zona ? `${mesa.lugar} · ${mesa.zona}` : mesa.lugar;
  return (
    <li className={estilos.tarjeta}>
      <span className={`${estilos.marca} ${estilos.mesa}`}>Hay mesa</span>
      <p className={estilos.pregunta}>{donde}</p>
      <p className={ui.nota}>{cuandoEs(mesa.iniciaEn, ahora)} · hasta {mesa.cupo} personas</p>
      <p className={ui.nota}>{notaDelHueco(mesa.nota)}</p>
      {que.tipo === 'armar' ? (
        <Link className={`${ui.boton} ${ui.primario}`} href={`/ganas/nueva?hueco=${mesa.id}`}
          aria-label={`Lo armo: mesa en ${mesa.lugar}`}>Lo armo</Link>
      ) : (
        <Link className={`${ui.boton} ${ui.suave}`} href={`/eventos/${que.eventoId}`}
          aria-label={`Ya hay unas ganas así en ${mesa.lugar}`}>Ya hay unas ganas así</Link>
      )}
    </li>
  );
}

export function IdeasParaEstaSemana({ ideas, mesas = [], ahora = new Date() }: { ideas: IdeaConFecha[]; mesas?: HuecoDeLaSemana[]; ahora?: Date }) {
  if (ideas.length === 0 && mesas.length === 0) return null;
  return (
    <section className={estilos.ideas} aria-label="Ideas para esta semana">
      <div>
        <h2 className={estilos.titulo}>Ideas para esta semana</h2>
        <p className={ui.nota}>Sugerencias de DORA. Se arman cuando alguien las tira.</p>
      </div>
      <ul className={estilos.carrusel}>
        {mesas.map((mesa) => <TarjetaMesa key={mesa.id} mesa={mesa} ahora={ahora} />)}
        {ideas.map((idea) => (
          <li key={idea.id} className={estilos.tarjeta}>
            <span className={estilos.marca}>Idea</span>
            <p className={estilos.pregunta}>¿{idea.titulo}?</p>
            {idea.momento && <p className={ui.nota}>{idea.momento}</p>}
            <p className={ui.nota}>{cuandoLaIdea(idea)}</p>
            <Link className={`${ui.boton} ${ui.primario}`} href={`/ganas/nueva?idea=${idea.id}`}
              aria-label={`Armarlas: ${idea.titulo}`}>Armarlas</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

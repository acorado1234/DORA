/**
 * IDEAS PARA ESTA SEMANA: carrusel en Cerca con sugerencias de DORA (dominio/ideas.ts), marcadas "Idea".
 * Nunca llevan persona, foto, "Faltan N" ni "Yo también": no son ganas de nadie todavía.
 * "Armarlas" abre "Tengo ganas de…" ya lleno (?idea=<id>); nada se crea hasta que la persona envía.
 * Del 26 dic al 20 ene, las de propósito dicen a qué año nuevo apuntan.
 */
import Link from 'next/link';
import { cuandoLaIdea, type IdeaConFecha } from '@/dominio/ideas';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './ideas.module.css';

export function IdeasParaEstaSemana({ ideas }: { ideas: IdeaConFecha[] }) {
  if (ideas.length === 0) return null;
  return (
    <section className={estilos.ideas} aria-label="Ideas para esta semana">
      <div>
        <h2 className={estilos.titulo}>Ideas para esta semana</h2>
        <p className={ui.nota}>Sugerencias de DORA. Se arman cuando alguien las tira.</p>
      </div>
      <ul className={estilos.carrusel}>
        {ideas.map((idea) => (
          <li key={idea.id} className={estilos.tarjeta}>
            <span className={estilos.marca}>Idea</span>
            <p className={estilos.pregunta}>¿{idea.titulo}?</p>
            {idea.proposito && <p className={ui.nota}>Tu propósito {idea.proposito}, con 4 más</p>}
            <p className={ui.nota}>{cuandoLaIdea(idea)}</p>
            <Link className={`${ui.boton} ${ui.primario}`} href={`/ganas/nueva?idea=${idea.id}`}
              aria-label={`Armarlas: ${idea.titulo}`}>Armarlas</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

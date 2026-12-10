/**
 * "SE LLENÓ. ARMÁ OTRA IGUAL" (la segunda mesa): en unas ganas llenas, a quien se quedó afuera.
 * Si ya hay unas ganas parecidas armándose en la comunidad, primero ofrece sumarse a esas ("Ya hay unas ganas así").
 * "Armá otra igual" abre "Tengo ganas de…" ya lleno (?otra=<id>); nada se crea hasta que la persona publica.
 */
import Link from 'next/link';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

export type ParecidaAbierta = { id: string; titulo: string; cuando: string };

export function OtraMesa({ eventoId, slug, parecida }: { eventoId: string; slug: string; parecida: ParecidaAbierta | null }) {
  const armar = `/comunidades/${slug}/eventos/nuevo?otra=${eventoId}`;
  return (
    <section className={estilos.repetimos} aria-label="Se llenó">
      <p className={ui.nota}><b>Se llenó.</b> Armá otra igual: mismo plan, mismo día; se arma con su propia gente.</p>
      {parecida && (
        <>
          <p className={ui.nota}><b>Ya hay unas ganas así:</b> {parecida.titulo} · {parecida.cuando}</p>
          <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href={`/eventos/${parecida.id}`}>Ver y sumarme</Link>
        </>
      )}
      <Link className={`${ui.boton} ${parecida ? ui.suave : ui.primario} ${ui.bloque}`} href={armar}>Armá otra igual</Link>
    </section>
  );
}

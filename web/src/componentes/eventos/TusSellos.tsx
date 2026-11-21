/**
 * TUS SELLOS (s28-1): al fondo de Mi semana, un sello por cada "Ya llegué", del más nuevo al más viejo.
 * Cada uno lleva al encuentro (ahí siguen sus recuerdos). Vacío: el primero te espera, con botón a Cerca.
 * Sin rankings, rachas ni metas.
 */
import Link from 'next/link';
import { detalleDeSello, SELLOS_VACIO, textoSello, type Sello } from '@/dominio/sellos';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

export function TusSellos({ sellos }: { sellos: Sello[] }) {
  return (
    <section className={ui.tarjeta} aria-label={SELLOS_VACIO.titulo}>
      <h2 className={ui.titulo}>{SELLOS_VACIO.titulo}</h2>
      {sellos.length === 0 ? (
        <div className={estilos.lista}>
          <p className={ui.nota}>{SELLOS_VACIO.texto}</p>
          <Link className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href="/inicio">Ver Cerca</Link>
        </div>
      ) : (
        <ul className={estilos.sellos}>
          {sellos.map((s) => (
            <li key={s.eventoId}>
              <Link className={estilos.sello} href={`/eventos/${s.eventoId}`}>
                <span className={estilos.selloNumero}>{textoSello(s.numero)}</span>
                <span className={estilos.titulo}>{s.titulo}</span>
                <span className={ui.nota}>{detalleDeSello(s)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

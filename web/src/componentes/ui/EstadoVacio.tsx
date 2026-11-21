/**
 * ESTADO VACÍO: lo que se ve cuando una pantalla todavía no tiene nada. Nunca un hueco:
 * siempre un título, una línea que dice qué va a aparecer ahí y un botón que lleva a hacer algo
 * (con un segundo botón si hay dos caminos). Lo usan Cerca, Mi semana, avisos y comunidades.
 */
import Link from 'next/link';
import ui from './ui.module.css';

export type AccionVacio = { texto: string; href: string };

export function EstadoVacio({ titulo, texto, principal, secundaria }: {
  titulo: string;
  texto: string;
  principal: AccionVacio;
  secundaria?: AccionVacio;
}) {
  return (
    <div className={ui.vacio} data-vacio="">
      <p className={ui.titulo}>{titulo}</p>
      <p className={ui.nota}>{texto}</p>
      {secundaria ? (
        <div className={ui.dos}>
          <Link className={`${ui.boton} ${ui.primario}`} href={principal.href}>{principal.texto}</Link>
          <Link className={`${ui.boton} ${ui.suave}`} href={secundaria.href}>{secundaria.texto}</Link>
        </div>
      ) : (
        <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href={principal.href}>{principal.texto}</Link>
      )}
    </div>
  );
}

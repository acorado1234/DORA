/**
 * ESTADO VACÍO: lo que se ve cuando una sección todavía no tiene nada. Nunca un hueco ni un título pelado:
 * la monja blanca (marca/), un título, una frase con voseo de qué va a aparecer ahí y UN solo botón
 * al siguiente paso. Si de verdad hay otro camino, va como segundo botón, más suave (`otra`). Lo usan Cerca, Mi semana (y Tus sellos), "+", avisos y comunidades.
 */
import Image from 'next/image';
import Link from 'next/link';
import ui from './ui.module.css';

export type AccionVacio = { texto: string; href: string };

export function EstadoVacio({ titulo, texto, accion, otra }: { titulo: string; texto: string; accion: AccionVacio; otra?: AccionVacio }) {
  return (
    <section className={ui.vacio} aria-label={titulo} data-vacio="">
      <Image className={ui.vacioIcono} src="/marca/isotipo-original.png" alt="" width={36} height={40} />
      <h2 className={ui.titulo}>{titulo}</h2>
      <p className={ui.nota}>{texto}</p>
      <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href={accion.href}>{accion.texto}</Link>
      {otra && <Link className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={otra.href}>{otra.texto}</Link>}
    </section>
  );
}

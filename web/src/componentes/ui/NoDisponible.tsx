/**
 * NO DISPONIBLE: lo que ve quien abre una página del equipo de DORA (/admin/…) sin serlo.
 * No da pistas de qué hay detrás, pero tampoco deja a nadie en un callejón: ofrece volver a Inicio.
 * La usan las páginas de app/(con-sesion)/admin/.
 */
import Link from 'next/link';
import ui from './ui.module.css';

export function NoDisponible() {
  return (
    <div className={ui.vacio} role="status">
      <h1 className={ui.titulo}>Esta página no está disponible</h1>
      <p className={ui.nota}>Desde Inicio ves lo que se está armando.</p>
      <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href="/inicio">Ir a Inicio</Link>
    </div>
  );
}

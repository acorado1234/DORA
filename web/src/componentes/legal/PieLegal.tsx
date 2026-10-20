/**
 * PIE LEGAL: enlaces a Privacidad y Condiciones. Va en la portada y en Entrar
 * (Google pide que la página principal enlace a la política de privacidad).
 */
import Link from 'next/link';
import estilos from './legal.module.css';

export function PieLegal() {
  return (
    <nav className={estilos.pie} aria-label="Información legal">
      <Link href="/privacidad">Privacidad</Link>
      <span aria-hidden="true">·</span>
      <Link href="/condiciones">Condiciones</Link>
    </nav>
  );
}

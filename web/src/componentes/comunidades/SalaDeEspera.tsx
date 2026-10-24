/**
 * SALA DE ESPERA: antes de nacer, muestra lo que se abre cuando lleguen a 5.
 * Así invitar tiene una meta clara: no es "faltan 2", es "faltan 2 para abrir el muro".
 */
import { NACE } from '@/dominio/catalogos';
import estilos from './nacimiento.module.css';

function IconoMuro() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" /><path d="M7.5 9.5h9M7.5 13.5h6" />
    </svg>
  );
}

function IconoEventos() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <rect x="3.5" y="5.5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3.5v4M16 3.5v4" />
    </svg>
  );
}

export function SalaDeEspera({ faltan }: { faltan: number }) {
  return (
    <section className={estilos.sala} aria-label="Lo que se abre al nacer">
      <p className={estilos.salaTitulo}>
        Cuando sean {NACE} se abre la comunidad · {faltan === 1 ? 'falta 1' : `faltan ${faltan}`}
      </p>
      <div className={estilos.desbloqueo}>
        <IconoMuro />
        <div><b>El muro</b><span>Avisos, ideas y enlaces, solo entre ustedes.</span></div>
        <span className={estilos.candado}>Al nacer</span>
      </div>
      <div className={estilos.desbloqueo}>
        <IconoEventos />
        <div><b>Encuentros</b><span>Juntarse de verdad, en un lugar público.</span></div>
        <span className={estilos.candado}>Al nacer</span>
      </div>
    </section>
  );
}

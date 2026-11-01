'use client';
/**
 * BARRA INFERIOR: la navegación principal de DORA, fija abajo como en las apps grandes.
 * Tres lugares: Cerca (lo que se está armando), + (Tengo ganas de…, la acción más importante)
 * y Mi semana (lo tuyo). Comunidades se llega desde Cerca y desde el perfil.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import estilos from './navegacion.module.css';

const PESTANAS = [
  { href: '/inicio', nombre: 'Cerca', icono: 'pin' },
  { href: '/semana', nombre: 'Mi semana', icono: 'calendario' },
] as const;

const ICONOS: Record<string, string> = {
  pin: 'M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  calendario: 'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm-1 5h16M8 3v4M16 3v4',
  mas: 'M12 5v14M5 12h14',
};

function Icono({ nombre }: { nombre: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONOS[nombre]} />
    </svg>
  );
}

/** La barra sin saber dónde estás: se muestra al instante mientras carga la dirección. */
export function BarraInferiorBase({ ruta }: { ruta: string | null }) {
  const activa = (href: string) => ruta === href;
  return (
    <nav className={estilos.barra} aria-label="Principal">
      <div className={estilos.fila}>
        <Link href={PESTANAS[0].href} className={estilos.pestana} aria-current={activa(PESTANAS[0].href) ? 'page' : undefined}>
          <Icono nombre={PESTANAS[0].icono} />{PESTANAS[0].nombre}
        </Link>
        <Link href="/ganas/nueva" className={estilos.crear} aria-label="Tengo ganas de…" aria-current={activa('/ganas/nueva') ? 'page' : undefined}>
          <Icono nombre="mas" />
        </Link>
        <Link href={PESTANAS[1].href} className={estilos.pestana} aria-current={activa(PESTANAS[1].href) ? 'page' : undefined}>
          <Icono nombre={PESTANAS[1].icono} />{PESTANAS[1].nombre}
        </Link>
      </div>
    </nav>
  );
}

/** La barra completa: marca la pestaña donde estás. Va dentro de <Suspense> (lee la dirección). */
export function BarraInferior() {
  return <BarraInferiorBase ruta={usePathname()} />;
}

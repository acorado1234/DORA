'use client';
/**
 * BARRA INFERIOR: la navegación principal de DORA, fija abajo como en las apps grandes.
 * El botón central (+) es la acción más importante: crear.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import estilos from './navegacion.module.css';

const PESTANAS = [
  { href: '/inicio', nombre: 'Para vos', icono: 'casa' },
  { href: '/comunidades', nombre: 'Comunidades', icono: 'brujula' },
] as const;

const ICONOS: Record<string, string> = {
  casa: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  brujula: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm3.5-12.5-2 5-5 2 2-5z',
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
  const activa = (href: string) =>
    ruta !== null && (ruta === href || (href !== '/inicio' && ruta.startsWith(href + '/') && !ruta.endsWith('/nueva')));
  return (
    <nav className={estilos.barra} aria-label="Principal">
      <div className={estilos.fila}>
        <Link href={PESTANAS[0].href} className={estilos.pestana} aria-current={activa(PESTANAS[0].href) ? 'page' : undefined}>
          <Icono nombre={PESTANAS[0].icono} />{PESTANAS[0].nombre}
        </Link>
        <Link href="/comunidades/nueva" className={estilos.crear} aria-label="Crear una comunidad">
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

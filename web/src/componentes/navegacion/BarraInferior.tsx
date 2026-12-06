'use client';
/**
 * BARRA INFERIOR: la navegación principal de DORA, fija abajo como en las apps grandes.
 * Para vos (lo primero al abrir, 5 dic), Cerca (lo que se está armando), + (Tengo ganas de…, la acción
 * más importante), Mi semana (lo tuyo) y tu perfil. Comunidades se llega desde Cerca y desde el perfil.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import estilos from './navegacion.module.css';

const IZQUIERDA = [
  { href: '/', nombre: 'Para vos', icono: 'casa' },
  { href: '/inicio', nombre: 'Cerca', icono: 'pin' },
] as const;
const DERECHA = [
  { href: '/semana', nombre: 'Mi semana', icono: 'calendario' },
  { href: '/perfil', nombre: 'Perfil', icono: 'persona' },
] as const;

const ICONOS: Record<string, string> = {
  pin: 'M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  calendario: 'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm-1 5h16M8 3v4M16 3v4',
  mas: 'M12 5v14M5 12h14',
  casa: 'M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z',
  persona: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 8.5c.8-3.4 3.6-5.5 7-5.5s6.2 2.1 7 5.5',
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
  const pestana = (p: { href: string; nombre: string; icono: string }) => (
    <Link key={p.href} href={p.href} className={estilos.pestana} aria-current={ruta === p.href ? 'page' : undefined}>
      <Icono nombre={p.icono} />{p.nombre}
    </Link>
  );
  return (
    <nav className={estilos.barra} aria-label="Principal">
      <div className={estilos.fila}>
        {IZQUIERDA.map(pestana)}
        <Link href="/ganas/nueva" className={estilos.crear} aria-label="Tengo ganas de…" aria-current={ruta === '/ganas/nueva' ? 'page' : undefined}>
          <Icono nombre="mas" />
        </Link>
        {DERECHA.map(pestana)}
      </div>
    </nav>
  );
}

/** La barra completa: marca la pestaña donde estás. Va dentro de <Suspense> (lee la dirección). */
export function BarraInferior() {
  return <BarraInferiorBase ruta={usePathname()} />;
}

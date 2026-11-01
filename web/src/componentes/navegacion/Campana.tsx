/**
 * CAMPANA: arriba a la derecha, con cuántos avisos sin leer hay. Lleva a /avisos.
 * Lee la sesión: va dentro de un <Suspense> en el marco con sesión.
 */
import Link from 'next/link';
import { contarSinLeer } from '@/datos/avisos';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { numeroDeCampana } from '@/dominio/avisos';
import estilos from './navegacion.module.css';

export function CampanaBase({ numero }: { numero: string | null }) {
  return (
    <Link href="/avisos" className={estilos.campana} aria-label={numero ? `Avisos, ${numero} sin leer` : 'Avisos'}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0" />
      </svg>
      {numero && <span className={estilos.numero} aria-hidden="true">{numero}</span>}
    </Link>
  );
}

export async function Campana() {
  if (!leerConfigSupabase()) return <CampanaBase numero={null} />;
  return <CampanaBase numero={numeroDeCampana(await contarSinLeer())} />;
}

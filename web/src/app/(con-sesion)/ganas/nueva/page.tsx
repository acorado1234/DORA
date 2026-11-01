/**
 * PÁGINA "+" · TENGO GANAS DE…: la entrada principal para tirar unas ganas desde cualquier lado.
 * Primero se elige con qué comunidad (las ganas viven dentro de una) y después sigue el
 * formulario de siempre (comunidades/[slug]/eventos/nuevo). Sin comunidades, dice cómo empezar.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { misComunidades, type Comunidad } from '@/datos/comunidades';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { faltanParaNacer, nacio } from '@/dominio/comunidades';
import ui from '@/componentes/ui/ui.module.css';
import estilos from '@/componentes/comunidades/comunidades.module.css';

export const metadata: Metadata = { title: 'Tengo ganas de…' };

function Opcion({ comunidad }: { comunidad: Comunidad }) {
  const lista = nacio(comunidad);
  const faltan = faltanParaNacer(comunidad);
  const detalle = lista ? `${comunidad.miembros} miembros` : faltan === 1 ? 'Falta 1 persona para que nazca' : `Faltan ${faltan} personas para que nazca`;
  return (
    <li>
      <Link className={estilos.eleccion} data-lista={lista}
        href={lista ? `/comunidades/${comunidad.slug}/eventos/nuevo` : `/comunidades/${comunidad.slug}`}>
        <i aria-hidden="true" style={{ background: comunidad.color ?? undefined }} />
        <span><b>{comunidad.nombre}</b><span>{detalle}</span></span>
      </Link>
    </li>
  );
}

async function Contenido() {
  const { perfil } = await exigirPerfil();
  const comunidades = await misComunidades(perfil.id, 30);

  if (comunidades.length === 0) {
    return (
      <div className={ui.tarjeta}>
        <p className={ui.titulo}>Primero unite a una comunidad</p>
        <p className={ui.nota}>Las ganas se arman dentro de una comunidad, con al menos 5 personas.</p>
        <div className={ui.dos}>
          <Link className={`${ui.boton} ${ui.primario}`} href="/comunidades">Explorar</Link>
          <Link className={`${ui.boton} ${ui.suave}`} href="/comunidades/nueva">Crear una</Link>
        </div>
      </div>
    );
  }

  return (
    <div className={ui.tarjeta}>
      <p className={ui.eyebrow}>Tengo ganas de…</p>
      <p className={ui.titulo}>¿Con qué comunidad?</p>
      <ul className={estilos.elecciones} aria-label="Tus comunidades">
        {comunidades.map((c) => <Opcion key={c.id} comunidad={c} />)}
      </ul>
      <p className={ui.nota}>¿Ganas de algo distinto? <Link href="/comunidades/nueva">Creá una comunidad</Link>: nace con 5.</p>
    </div>
  );
}

export default function PaginaTengoGanas() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<div className={ui.tarjeta} aria-busy="true" style={{ minHeight: 320 }} />}>
      <Contenido />
    </Suspense>
  );
}

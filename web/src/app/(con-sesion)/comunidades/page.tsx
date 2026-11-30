/**
 * PÁGINA COMUNIDADES: las tuyas, las que están por nacer (las que más necesitan gente) y las que ya nacieron.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { TarjetaComunidad } from '@/componentes/comunidades/PiezasComunidad';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { idsDeMisComunidades, listarComunidades, type Comunidad } from '@/datos/comunidades';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import estilos from '@/componentes/comunidades/comunidades.module.css';
import ui from '@/componentes/ui/ui.module.css';
import { EstadoVacio } from '@/componentes/ui/EstadoVacio';
import { NACE } from '@/dominio/catalogos';

export const metadata: Metadata = { title: 'Comunidades' };

function Seccion({ titulo, comunidades }: { titulo: string; comunidades: Comunidad[] }) {
  if (comunidades.length === 0) return null;
  return (
    <section className={estilos.seccion}>
      <h2 className={estilos.seccionTitulo}>{titulo}</h2>
      <div className={estilos.lista}>
        {comunidades.map((c) => <TarjetaComunidad key={c.id} comunidad={c} />)}
      </div>
    </section>
  );
}

async function Listado() {
  const { perfil } = await exigirPerfil();
  const [todas, mias] = await Promise.all([listarComunidades(), idsDeMisComunidades(perfil.id)]);

  if (todas.length === 0) {
    return (
      <EstadoVacio titulo="Todavía no hay comunidades" texto={`Creá la primera. Nace cuando llegan a ${NACE} personas.`}
        accion={{ texto: 'Crear una comunidad', href: '/comunidades/nueva' }} />
    );
  }

  const tuyas = todas.filter((c) => mias.has(c.id));
  const otras = todas.filter((c) => !mias.has(c.id));
  const porNacer = otras.filter((c) => !c.nacio).sort((a, b) => b.miembros - a.miembros);
  const nacieron = otras.filter((c) => c.nacio);

  return (
    <>
      {tuyas.length === 0 ? (
        <EstadoVacio titulo="Todavía no estás en ninguna" texto="Entrá a una de abajo y tocá «Unirme»: ahí se arman las ganas."
          accion={{ texto: 'Crear la mía', href: '/comunidades/nueva' }} />
      ) : (
        <Seccion titulo="Tus comunidades" comunidades={tuyas} />
      )}
      <Seccion titulo="Por nacer · necesitan gente" comunidades={porNacer} />
      <Seccion titulo="Ya nacieron" comunidades={nacieron} />
    </>
  );
}

export default function PaginaComunidades() {
  return (
    <>
      <div className={estilos.fila}>
        <h1 className={ui.titulo}>Comunidades</h1>
        <Link className={`${ui.boton} ${ui.suave}`} href="/comunidades/nueva" style={{ minHeight: 40, fontSize: 14 }}>+ Crear</Link>
      </div>
      {leerConfigSupabase() ? (
        <Suspense fallback={<Esqueleto alto={240} />}>
          <Listado />
        </Suspense>
      ) : (
        <AvisoSinConfig />
      )}
    </>
  );
}

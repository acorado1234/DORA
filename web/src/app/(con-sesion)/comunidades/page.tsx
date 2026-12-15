/**
 * PÁGINA COMUNIDADES: las tuyas, las que están por nacer (las que más necesitan gente) y las que ya nacieron.
 * Las demás se ven de a 30, las más nuevas primero; "Ver más" trae las siguientes (?antes=<cursor>, ver dominio/paginas.ts).
 * Las tuyas van solo en la primera página, arriba; en las siguientes no se repiten.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { TarjetaComunidad } from '@/componentes/comunidades/PiezasComunidad';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { misComunidades, paginaDeComunidades, type Comunidad } from '@/datos/comunidades';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import estilos from '@/componentes/comunidades/comunidades.module.css';
import ui from '@/componentes/ui/ui.module.css';
import { EstadoVacio } from '@/componentes/ui/EstadoVacio';
import { NACE } from '@/dominio/catalogos';
import { cursorATexto, leerCursor } from '@/dominio/paginas';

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

/** Tope de "Tus comunidades": las tuyas se ven todas juntas arriba, sin páginas. */
const TOPE_DE_LAS_TUYAS = 100;

type Parametros = Promise<{ antes?: string | string[] }>;

async function Listado({ parametros }: { parametros: Parametros }) {
  const { perfil } = await exigirPerfil();
  const desde = leerCursor((await parametros).antes);
  const [pagina, tuyas] = await Promise.all([
    paginaDeComunidades(desde),
    misComunidades(perfil.id, TOPE_DE_LAS_TUYAS),
  ]);

  if (pagina.filas.length === 0) {
    return desde ? (
      <EstadoVacio titulo="Ya viste todas las comunidades" texto="No hay más para atrás."
        accion={{ texto: 'Volver al principio', href: '/comunidades' }} />
    ) : (
      <EstadoVacio titulo="Todavía no hay comunidades" texto={`Creá la primera. Nace cuando llegan a ${NACE} personas.`}
        accion={{ texto: 'Crear una comunidad', href: '/comunidades/nueva' }} />
    );
  }

  const mias = new Set(tuyas.map((c) => c.id));
  const otras = pagina.filas.filter((c) => !mias.has(c.id));
  const porNacer = otras.filter((c) => !c.nacio).sort((a, b) => b.miembros - a.miembros);
  const nacieron = otras.filter((c) => c.nacio);

  return (
    <>
      {!desde && (tuyas.length === 0 ? (
        <EstadoVacio titulo="Todavía no estás en ninguna" texto="Entrá a una de abajo y tocá «Unirme»: ahí se arman las ganas."
          accion={{ texto: 'Crear la mía', href: '/comunidades/nueva' }} />
      ) : (
        <Seccion titulo="Tus comunidades" comunidades={tuyas} />
      ))}
      <Seccion titulo="Por nacer · necesitan gente" comunidades={porNacer} />
      <Seccion titulo="Ya nacieron" comunidades={nacieron} />
      {pagina.siguiente ? (
        <Link href={`/comunidades?antes=${encodeURIComponent(cursorATexto(pagina.siguiente))}`} className={`${ui.boton} ${ui.suave}`}>Ver más</Link>
      ) : desde && (
        <p className={estilos.fin}>Ya viste todas las comunidades.</p>
      )}
    </>
  );
}

export default function PaginaComunidades({ searchParams }: { searchParams: Parametros }) {
  return (
    <>
      <div className={estilos.fila}>
        <h1 className={ui.titulo}>Comunidades</h1>
        <Link className={`${ui.boton} ${ui.suave}`} href="/comunidades/nueva" style={{ minHeight: 40, fontSize: 14 }}>+ Crear</Link>
      </div>
      {leerConfigSupabase() ? (
        <Suspense fallback={<Esqueleto alto={240} />}>
          <Listado parametros={searchParams} />
        </Suspense>
      ) : (
        <AvisoSinConfig />
      )}
    </>
  );
}

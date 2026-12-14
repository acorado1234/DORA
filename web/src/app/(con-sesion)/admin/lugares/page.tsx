/**
 * PÁGINA ADMIN · LUGARES: el catálogo de lugares públicos para los presenciales (regla de fuego 2).
 * Se ven de a 30, el más nuevo primero; "Ver más" trae los anteriores (?antes=<cursor>, ver dominio/paginas.ts).
 * Abajo, "Hay mesa": las mesas que un lugar aprobado le guarda a DORA (cargar y quitar).
 * Solo un admin la ve; a cualquier otra persona le dice que no está disponible y la manda a Inicio, sin dar más pistas.
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { FormularioLugar } from '@/componentes/formularios/FormularioLugar';
import { FormularioHueco } from '@/componentes/lugares/FormularioHueco';
import { ListaHuecos } from '@/componentes/lugares/ListaHuecos';
import { ListaLugares } from '@/componentes/lugares/ListaLugares';
import { NavegacionAdmin } from '@/componentes/navegacion/NavegacionAdmin';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { huecosProximos } from '@/datos/huecos';
import { lugaresActivos, paginaDeLugares, soyAdmin } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { NoDisponible } from '@/componentes/ui/NoDisponible';
import { leerCursor } from '@/dominio/paginas';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = { title: 'Lugares' };

type Busqueda = Promise<{ antes?: string | string[] }>;

async function Contenido({ busqueda }: { busqueda: Busqueda }) {
  await exigirPerfil();
  if (!(await soyAdmin())) return <NoDisponible />;
  const desde = leerCursor((await busqueda).antes);
  const [pagina, paraMesa, huecos] = await Promise.all([paginaDeLugares(desde), lugaresActivos(), huecosProximos()]);
  return (
    <div className={ui.columna}>
      <div>
        <p className={ui.eyebrow}>Admin</p>
        <h1 className={ui.titulo} style={{ margin: '6px 0 0' }}>Lugares públicos</h1>
        <p className={ui.nota} style={{ marginTop: 4 }}>Los presenciales solo se arman en estos lugares.</p>
        <NavegacionAdmin actual="/admin/lugares" />
      </div>
      <ListaLugares pagina={pagina} desdeElPrincipio={!desde} />
      <FormularioLugar />
      <FormularioHueco lugares={paraMesa} />
      <ListaHuecos huecos={huecos.filas} hayMas={huecos.hayMas} />
    </div>
  );
}

export default function PaginaLugares({ searchParams }: { searchParams: Busqueda }) {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={360} />}>
      <Contenido busqueda={searchParams} />
    </Suspense>
  );
}

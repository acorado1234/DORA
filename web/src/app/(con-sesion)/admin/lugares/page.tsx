/**
 * PÁGINA ADMIN · LUGARES: el catálogo de lugares públicos para los presenciales (regla de fuego 2).
 * Solo un admin la ve; a cualquier otra persona le dice que no está disponible, sin dar más pistas.
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { FormularioLugar } from '@/componentes/formularios/FormularioLugar';
import { ListaLugares } from '@/componentes/lugares/ListaLugares';
import { NavegacionAdmin } from '@/componentes/navegacion/NavegacionAdmin';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { soyAdmin, todosLosLugares } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = { title: 'Lugares' };

function NoDisponible() {
  return (
    <div className={ui.tarjeta}>
      <p className={ui.titulo}>Esta página no está disponible</p>
    </div>
  );
}

async function Contenido() {
  await exigirPerfil();
  if (!(await soyAdmin())) return <NoDisponible />;
  const lugares = await todosLosLugares();
  return (
    <div className={ui.columna}>
      <div>
        <p className={ui.eyebrow}>Admin</p>
        <h1 className={ui.titulo} style={{ margin: '6px 0 0' }}>Lugares públicos</h1>
        <p className={ui.nota} style={{ marginTop: 4 }}>Los presenciales solo se arman en estos lugares.</p>
        <NavegacionAdmin actual="/admin/lugares" />
      </div>
      <ListaLugares lugares={lugares} />
      <FormularioLugar />
    </div>
  );
}

export default function PaginaLugares() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<div className={ui.tarjeta} aria-busy="true" style={{ minHeight: 360 }} />}>
      <Contenido />
    </Suspense>
  );
}

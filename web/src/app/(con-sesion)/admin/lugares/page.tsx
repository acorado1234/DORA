/**
 * PÁGINA ADMIN · LUGARES: el catálogo de lugares públicos para los presenciales (regla de fuego 2).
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
import { soyAdmin, todosLosLugares } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { NoDisponible } from '@/componentes/ui/NoDisponible';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = { title: 'Lugares' };

async function Contenido() {
  await exigirPerfil();
  if (!(await soyAdmin())) return <NoDisponible />;
  const [lugares, huecos] = await Promise.all([todosLosLugares(), huecosProximos()]);
  const paraMesa = lugares.filter((l) => l.activo && l.estado === 'aprobado');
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
      <FormularioHueco lugares={paraMesa} />
      <ListaHuecos huecos={huecos} />
    </div>
  );
}

export default function PaginaLugares() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={360} />}>
      <Contenido />
    </Suspense>
  );
}

/**
 * PÁGINA ADMIN · CLAVES DE AVISO (s24-4): crea las dos claves para que "Te avisamos" mande al teléfono
 * y dice dónde van en Vercel. Solo admins.
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { GenerarClavesDeAviso } from '@/componentes/avisos/GenerarClavesDeAviso';
import { NavegacionAdmin } from '@/componentes/navegacion/NavegacionAdmin';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { NoDisponible } from '@/componentes/ui/NoDisponible';
import { soyAdmin } from '@/datos/lugares';
import { hayClavesDeAviso } from '@/datos/mandar-avisos';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = { title: 'Claves de aviso' };

async function Contenido() {
  await exigirPerfil();
  if (!(await soyAdmin())) return <NoDisponible />;
  return (
    <div className={ui.columna}>
      <div>
        <p className={ui.eyebrow}>Admin</p>
        <h1 className={ui.titulo} style={{ margin: '6px 0 0' }}>Claves de aviso</h1>
        <p className={ui.nota} style={{ marginTop: 4 }}>
          Con estas dos claves, «Se armó» y «¿Seguís yendo mañana?» llegan al teléfono aunque DORA esté cerrada.
        </p>
        <NavegacionAdmin actual="/admin/claves-aviso" />
      </div>
      <GenerarClavesDeAviso yaPuestas={hayClavesDeAviso()} />
    </div>
  );
}

export default function PaginaClavesDeAviso() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={360} />}>
      <Contenido />
    </Suspense>
  );
}

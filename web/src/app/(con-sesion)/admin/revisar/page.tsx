/**
 * PÁGINA ADMIN · REVISAR: el primer presencial de cada organizador lo revisa una persona (regla de fuego 3).
 * Promesa: respuesta en menos de 24 h. Debajo, las ganas aprobadas a las que después les cambiaron el texto.
 * Solo un admin la ve; a cualquier otra persona le dice que no está disponible.
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ListaPorRevisar } from '@/componentes/eventos/ListaPorRevisar';
import { TextosQueCambiaron } from '@/componentes/eventos/TextosQueCambiaron';
import { NavegacionAdmin } from '@/componentes/navegacion/NavegacionAdmin';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { eventosPorRevisar } from '@/datos/eventos';
import { soyAdmin } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { textosQueCambiaron } from '@/datos/textos-revisados';
import { NoDisponible } from '@/componentes/ui/NoDisponible';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = { title: 'Por revisar' };

async function Contenido() {
  await exigirPerfil();
  if (!(await soyAdmin())) return <NoDisponible />;
  const [eventos, cambios] = await Promise.all([eventosPorRevisar(), textosQueCambiaron()]);
  const hayLista = eventos.length > 0 || cambios.length === 0;
  return (
    <div className={ui.columna}>
      <div>
        <p className={ui.eyebrow}>Admin</p>
        <h1 className={ui.titulo} style={{ margin: '6px 0 0' }}>Por revisar</h1>
        <p className={ui.nota} style={{ marginTop: 4 }}>
          Primeros encuentros en persona. Respuesta en menos de 24 h.
        </p>
        <NavegacionAdmin actual="/admin/revisar" />
      </div>
      {hayLista && <ListaPorRevisar eventos={eventos} ahora={new Date()} />}
      <TextosQueCambiaron cambios={cambios} />
    </div>
  );
}

export default function PaginaRevisar() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={360} />}>
      <Contenido />
    </Suspense>
  );
}

/**
 * PÁGINA ADMIN · HORAS DE DORA (s7-1): por zona, las horas fijas de la semana en que conviene tirar ganas.
 * Lista por zona, agregar una hora y apagarla o encenderla. Máximo 4 activas por zona. Arranca vacía:
 * las carga Adrián cuando elija las de la primera zona. Solo un admin la ve.
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { FormularioHora } from '@/componentes/horas/FormularioHora';
import { ListaHoras } from '@/componentes/horas/ListaHoras';
import { NavegacionAdmin } from '@/componentes/navegacion/NavegacionAdmin';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { NoDisponible } from '@/componentes/ui/NoDisponible';
import { horasDora } from '@/datos/horas-dora';
import { soyAdmin } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { TOPE_DE_HORAS_POR_ZONA } from '@/dominio/horas-dora';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = { title: 'Horas de DORA' };

async function Contenido() {
  await exigirPerfil();
  if (!(await soyAdmin())) return <NoDisponible />;
  const horas = await horasDora();
  return (
    <div className={ui.columna}>
      <div>
        <p className={ui.eyebrow}>Admin</p>
        <h1 className={ui.titulo} style={{ margin: '6px 0 0' }}>Horas de DORA</h1>
        <p className={ui.nota} style={{ marginTop: 4 }}>
          Las horas de la semana en que conviene tirar ganas en cada zona, para que la gente coincida. Hasta {TOPE_DE_HORAS_POR_ZONA} activas por zona.
        </p>
        <NavegacionAdmin actual="/admin/horas" />
      </div>
      <ListaHoras horas={horas} />
      <FormularioHora />
    </div>
  );
}

export default function PaginaHoras() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={360} />}>
      <Contenido />
    </Suspense>
  );
}

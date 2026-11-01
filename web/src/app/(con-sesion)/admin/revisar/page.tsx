/**
 * PÁGINA ADMIN · REVISAR: el primer presencial de cada organizador lo revisa una persona (regla de fuego 3).
 * Promesa: respuesta en menos de 24 h. Solo un admin la ve; a cualquier otra persona le dice que no está disponible.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ListaPorRevisar } from '@/componentes/eventos/ListaPorRevisar';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { eventosPorRevisar } from '@/datos/eventos';
import { soyAdmin } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = { title: 'Por revisar' };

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
  const eventos = await eventosPorRevisar();
  return (
    <div className={ui.columna}>
      <div>
        <p className={ui.eyebrow}>Admin</p>
        <h1 className={ui.titulo} style={{ margin: '6px 0 0' }}>Por revisar</h1>
        <p className={ui.nota} style={{ marginTop: 4 }}>
          Primeros encuentros en persona. Respuesta en menos de 24 h. <Link href="/admin/lugares">Lugares</Link> · <Link href="/admin/resultados">Resultados</Link> · <Link href="/admin/cuidado">Cuidado</Link>
        </p>
      </div>
      <ListaPorRevisar eventos={eventos} ahora={new Date()} />
    </div>
  );
}

export default function PaginaRevisar() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<div className={ui.tarjeta} aria-busy="true" style={{ minHeight: 360 }} />}>
      <Contenido />
    </Suspense>
  );
}

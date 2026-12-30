/**
 * PÁGINA ADMIN · TALLERES: los enlaces /taller/CODIGO de los talleres con colegios (Ganas del taller, s69).
 * Crear uno eligiendo unas ganas aprobadas, copiar su enlace o el mensaje para el colegio, y apagarlo cuando el taller termina.
 * Cuántas llegaron por cada taller está en el Cuaderno. Solo un admin la ve.
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { NavegacionAdmin } from '@/componentes/navegacion/NavegacionAdmin';
import { FormularioTaller } from '@/componentes/talleres/FormularioTaller';
import { ListaTalleres } from '@/componentes/talleres/ListaTalleres';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { NoDisponible } from '@/componentes/ui/NoDisponible';
import { direccionPublica } from '@/datos/direccion';
import { soyAdmin } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { ganasParaTaller, talleresDeAdmin } from '@/datos/talleres';
import { rutaDeTaller, sugerirCodigoDeTaller, textoParaElColegio } from '@/dominio/talleres';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = { title: 'Talleres' };

async function Contenido() {
  await exigirPerfil();
  if (!(await soyAdmin())) return <NoDisponible />;
  const [talleres, ganas] = await Promise.all([talleresDeAdmin(), ganasParaTaller()]);
  const sitio = await direccionPublica('');
  const conEnlace = talleres && talleres.map((t) => ({ ...t, enlace: sitio + rutaDeTaller(t.codigo), mensaje: textoParaElColegio(t, sitio) }));
  return (
    <div className={ui.columna}>
      <div>
        <p className={ui.eyebrow}>Admin</p>
        <h1 className={ui.titulo} style={{ margin: '6px 0 0' }}>Talleres</h1>
        <p className={ui.nota} style={{ marginTop: 4 }}>El enlace que se comparte en un taller con colegios. Cuántas llegaron por cada uno, en el Cuaderno.</p>
        <NavegacionAdmin actual="/admin/talleres" />
      </div>
      <ListaTalleres talleres={conEnlace} />
      <FormularioTaller ganas={ganas} codigoSugerido={sugerirCodigoDeTaller()} />
    </div>
  );
}

export default function PaginaTalleres() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={360} />}>
      <Contenido />
    </Suspense>
  );
}

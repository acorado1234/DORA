/**
 * PÁGINA EDITAR PERFIL: el mismo formulario de la bienvenida, precargado con lo que ya tenés.
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { FormularioPerfil } from '@/componentes/formularios/FormularioPerfil';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { leerMiZona } from '@/datos/perfiles';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = { title: 'Editar perfil' };

async function Contenido() {
  const { perfil } = await exigirPerfil();
  const zona = await leerMiZona(perfil.id);
  return <FormularioPerfil actual={{ nombre: perfil.nombre, rol: perfil.rol, intereses: perfil.intereses, zona }} />;
}

export default function PaginaPerfil() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<div className={ui.tarjeta} aria-busy="true" style={{ minHeight: 360 }} />}>
      <Contenido />
    </Suspense>
  );
}

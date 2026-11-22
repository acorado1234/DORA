/**
 * PÁGINA BIENVENIDA: completar el perfil la primera vez. Exige sesión.
 * Si ya tenés perfil, te manda directo a /inicio.
 */
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { Marca } from '@/componentes/marca/Marca';
import { FormularioPerfil } from '@/componentes/formularios/FormularioPerfil';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { exigirUsuario, obtenerPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = { title: 'Bienvenida' };

async function Contenido() {
  const usuario = await exigirUsuario();
  if (await obtenerPerfil(usuario.id)) redirect('/inicio');
  return <FormularioPerfil />;
}

export default function PaginaBienvenida() {
  return (
    <main className={ui.pantalla}>
      <div className={ui.columna}>
        <div style={{ alignSelf: 'center' }}><Marca tamano="chica" /></div>
        {leerConfigSupabase() ? (
          <Suspense fallback={<Esqueleto alto={360} />}>
            <Contenido />
          </Suspense>
        ) : (
          <AvisoSinConfig />
        )}
      </div>
    </main>
  );
}

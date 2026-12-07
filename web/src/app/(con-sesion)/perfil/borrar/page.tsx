/**
 * BORRAR MI CUENTA (s45-2): qué pasa al borrarla, dicho con lo que la persona tiene hoy
 * (dominio/cuenta.ts), y el formulario donde escribe BORRAR. Se llega desde el final de Tu perfil.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { FormularioBorrarCuenta } from '@/componentes/perfil/FormularioBorrarCuenta';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { resumenDeMiCuenta } from '@/datos/cuenta';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { queSeBorraAlBorrarCuenta } from '@/dominio/cuenta';
import ui from '@/componentes/ui/ui.module.css';
import estilos from '@/componentes/perfil/perfil.module.css';

export const metadata: Metadata = { title: 'Borrar mi cuenta' };

async function Contenido() {
  const { perfil } = await exigirPerfil();
  const lineas = queSeBorraAlBorrarCuenta(await resumenDeMiCuenta(perfil.id));
  return (
    <section className={ui.tarjeta} aria-labelledby="borrar-cuenta">
      <h1 id="borrar-cuenta" className={ui.tituloGrande}>Borrar mi cuenta</h1>
      <ul className={estilos.queSeBorra}>
        {lineas.map((linea) => <li key={linea}>{linea}</li>)}
      </ul>
      <FormularioBorrarCuenta />
      <Link className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href="/perfil">Mejor no</Link>
    </section>
  );
}

export default function PaginaBorrarCuenta() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={360} />}>
      <Contenido />
    </Suspense>
  );
}

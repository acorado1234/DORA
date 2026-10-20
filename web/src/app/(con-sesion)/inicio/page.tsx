/**
 * PÁGINA INICIO: lo primero que ves con sesión y perfil.
 * Saluda (con un aviso si acabás de editar tu perfil), lleva a editar el perfil, a comunidades y muestra lo que viene; aquí va a vivir "Para vos".
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { buscarArea } from '@/dominio/catalogos';
import { iniciales } from '@/dominio/perfiles';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './inicio.module.css';

export const metadata: Metadata = { title: 'Inicio' };

const PROXIMO = [
  { titulo: 'Eventos', detalle: 'Solo existen si llegan a su mínimo de inscritos.' },
  { titulo: 'Para vos', detalle: 'Lo que pasa cerca de lo que te mueve.' },
];

type Busqueda = Promise<{ perfil?: string | string[] }>;

async function Saludo({ busqueda }: { busqueda: Busqueda }) {
  const { perfil } = await exigirPerfil();
  const recienGuardado = (await busqueda).perfil === 'guardado';
  const intereses = perfil.intereses.map(buscarArea).filter((a) => a !== undefined);
  const principal = intereses[0];
  return (
    <section className={ui.tarjeta}>
      {recienGuardado && <p className={ui.exito} role="status">Listo, guardamos tu perfil.</p>}
      <div className={estilos.persona}>
        <span className={estilos.avatar} style={{ background: principal?.color }} aria-hidden="true">{iniciales(perfil.nombre)}</span>
        <div className={estilos.quien}>
          <p className={ui.titulo}>Hola, {perfil.nombre.split(' ')[0]}</p>
          <p className={ui.nota}>{perfil.rol}</p>
        </div>
        <Link className={estilos.editar} href="/perfil">Editar perfil</Link>
      </div>
      {intereses.length > 0 && (
        <ul className={estilos.intereses} aria-label="Lo que te mueve">
          {intereses.map((a) => (
            <li key={a.id} style={{ '--c': a.color } as React.CSSProperties}><i aria-hidden="true" />{a.nombre}</li>
          ))}
        </ul>
      )}
      <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href="/comunidades">Explorar comunidades</Link>
      <p className={ui.nota}>Muy pronto, también aquí:</p>
      <ul className={estilos.lista}>
        {PROXIMO.map((p) => (
          <li key={p.titulo}><b>{p.titulo}</b><span className={ui.nota}>{p.detalle}</span></li>
        ))}
      </ul>
      <form action="/salir" method="post">
        <button className={`${ui.boton} ${ui.suave} ${ui.bloque}`} type="submit">Salir</button>
      </form>
    </section>
  );
}

export default function PaginaInicio({ searchParams }: { searchParams: Busqueda }) {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<div className={ui.tarjeta} aria-busy="true" style={{ minHeight: 320 }} />}>
      <Saludo busqueda={searchParams} />
    </Suspense>
  );
}

/**
 * PÁGINA INICIO: lo primero que ves con sesión y perfil.
 * Por ahora saluda y muestra lo que viene; aquí va a vivir "Para vos".
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Marca } from '@/componentes/marca/Marca';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { buscarArea } from '@/dominio/catalogos';
import { iniciales } from '@/dominio/perfiles';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './inicio.module.css';

export const metadata: Metadata = { title: 'Inicio' };

const PROXIMO = [
  { titulo: 'Comunidades', detalle: 'Creá la tuya o sumate. Nace cuando llega a 5.' },
  { titulo: 'Eventos', detalle: 'Solo existen si llegan a su mínimo de inscritos.' },
  { titulo: 'Para vos', detalle: 'Lo que pasa cerca de lo que te mueve.' },
];

async function Saludo() {
  const { perfil } = await exigirPerfil();
  const intereses = perfil.intereses.map(buscarArea).filter((a) => a !== undefined);
  const principal = intereses[0];
  return (
    <section className={ui.tarjeta}>
      <div className={estilos.persona}>
        <span className={estilos.avatar} style={{ background: principal?.color }} aria-hidden="true">{iniciales(perfil.nombre)}</span>
        <div>
          <p className={ui.titulo}>Hola, {perfil.nombre.split(' ')[0]}</p>
          <p className={ui.nota}>{perfil.rol}</p>
        </div>
      </div>
      {intereses.length > 0 && (
        <ul className={estilos.intereses} aria-label="Lo que te mueve">
          {intereses.map((a) => (
            <li key={a.id} style={{ '--c': a.color } as React.CSSProperties}><i aria-hidden="true" />{a.nombre}</li>
          ))}
        </ul>
      )}
      <p>Ya sos parte de DORA. Estamos terminando de mudar todo a esta casa nueva:</p>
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

export default function PaginaInicio() {
  return (
    <main className={ui.pantalla}>
      <div className={ui.columna}>
        <div style={{ alignSelf: 'center' }}><Marca tamano="chica" /></div>
        {leerConfigSupabase() ? (
          <Suspense fallback={<div className={ui.tarjeta} aria-busy="true" style={{ minHeight: 320 }} />}>
            <Saludo />
          </Suspense>
        ) : (
          <AvisoSinConfig />
        )}
      </div>
    </main>
  );
}

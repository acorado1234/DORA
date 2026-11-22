/**
 * PÁGINA ADMIN · CREADORES: las comunidades abiertas con "Marcar Creador" / "Quitar Creador".
 * La marca la pone solo DORA (s13-1b). Solo admins; a cualquier otra persona, "no disponible".
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { MarcaCreador } from '@/componentes/comunidades/PiezasComunidad';
import { NavegacionAdmin } from '@/componentes/navegacion/NavegacionAdmin';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { NoDisponible } from '@/componentes/ui/NoDisponible';
import { comunidadesAbiertas, type Comunidad } from '@/datos/comunidades';
import { soyAdmin } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { textoBotonCreador, textoCuantosSon } from '@/dominio/comunidades';
import ui from '@/componentes/ui/ui.module.css';
import { marcarCreadorAccion } from './acciones';
import estilos from './creadores.module.css';

export const metadata: Metadata = { title: 'Creadores' };

function Fila({ c }: { c: Comunidad }) {
  const texto = textoBotonCreador(c.deCreador);
  return (
    <li className={estilos.fila}>
      <div className={estilos.datos}>
        <Link href={`/comunidades/${c.slug}`}>{c.nombre}</Link>
        <span className={ui.nota}>{textoCuantosSon(c)}{c.deCreador && <> · <MarcaCreador /></>}</span>
      </div>
      <form action={marcarCreadorAccion.bind(null, c.id, !c.deCreador)}>
        <button type="submit" aria-label={`${texto} · ${c.nombre}`}
          className={`${ui.boton} ${c.deCreador ? ui.suave : ui.primario} ${estilos.boton}`}>{texto}</button>
      </form>
    </li>
  );
}

async function Contenido() {
  await exigirPerfil();
  if (!(await soyAdmin())) return <NoDisponible />;
  const comunidades = await comunidadesAbiertas();
  return (
    <div className={ui.columna}>
      <div>
        <p className={ui.eyebrow}>Admin</p>
        <h1 className={ui.titulo} style={{ margin: '6px 0 0' }}>Creadores</h1>
        <p className={ui.nota} style={{ marginTop: 4 }}>
          La marca &ldquo;Creador&rdquo; la pone DORA a la comunidad de alguien que convoca desde sus redes.
        </p>
        <NavegacionAdmin actual="/admin/creadores" />
      </div>
      {comunidades.length === 0
        ? <div className={ui.tarjeta}><p className={ui.nota}>Todavía no hay comunidades abiertas.</p></div>
        : <ul className={estilos.lista} aria-label="Comunidades abiertas">{comunidades.map((c) => <Fila key={c.id} c={c} />)}</ul>}
    </div>
  );
}

export default function PaginaCreadores() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={360} />}>
      <Contenido />
    </Suspense>
  );
}

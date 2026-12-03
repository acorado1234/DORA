/**
 * PÁGINA ADMIN · VECINAS: pares de comunidades abiertas chiquitas (3 a 12 miembros) con la misma
 * área y el mismo departamento, para que el equipo vea cuáles podrían armar algo juntas.
 * Solo muestra comunidades, nunca personas. Solo admins; nada público todavía (s41-2 espera pares reales).
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { NavegacionAdmin } from '@/componentes/navegacion/NavegacionAdmin';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { NoDisponible } from '@/componentes/ui/NoDisponible';
import { comunidadesParaVecinas } from '@/datos/comunidades';
import { soyAdmin } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { buscarArea } from '@/dominio/catalogos';
import { comunidadesVecinas, MIEMBROS_MAX_VECINA, MIEMBROS_MIN_VECINA, type ParDeVecinas, type Vecina } from '@/dominio/comunidades-vecinas';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './vecinas.module.css';

export const metadata: Metadata = { title: 'Vecinas' };

function NombreVecina({ v }: { v: Vecina }) {
  return <span><b>{v.nombre}</b> <span className={ui.nota}>· {v.miembros} miembros</span></span>;
}

function FilaPar({ par }: { par: ParDeVecinas }) {
  return (
    <li className={estilos.fila}>
      <span className={ui.nota}>{buscarArea(par.area)?.nombre ?? par.area} · {par.departamento}</span>
      <NombreVecina v={par.a} />
      <NombreVecina v={par.b} />
    </li>
  );
}

async function Contenido() {
  await exigirPerfil();
  if (!(await soyAdmin())) {
    return <NoDisponible />;
  }
  const pares = comunidadesVecinas(await comunidadesParaVecinas());
  return (
    <div className={ui.columna}>
      <div>
        <p className={ui.eyebrow}>Admin</p>
        <h1 className={ui.titulo} style={{ margin: '6px 0 0' }}>Comunidades vecinas</h1>
        <p className={ui.nota} style={{ marginTop: 4 }}>
          Abiertas de {MIEMBROS_MIN_VECINA} a {MIEMBROS_MAX_VECINA} miembros, con la misma área y el mismo departamento.
          Podrían armar algo juntas. Solo lo ve el equipo.
        </p>
        <NavegacionAdmin actual="/admin/vecinas" />
      </div>
      {pares.length === 0
        ? <div className={ui.tarjeta}><p className={ui.nota}>Todavía no hay comunidades parecidas cerca. Cuando crezcan, aparecen aquí.</p></div>
        : <ul className={estilos.lista} aria-label="Comunidades vecinas">{pares.map((p) => <FilaPar key={`${p.a.id}-${p.b.id}`} par={p} />)}</ul>}
    </div>
  );
}

export default function PaginaVecinas() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={360} />}>
      <Contenido />
    </Suspense>
  );
}

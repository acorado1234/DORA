/**
 * PÁGINA ADMIN · CUADERNO DE LA BETA: en qué paso se cae la gente nueva, de crear su cuenta a ir a
 * un segundo encuentro. Solo cantidades de todo DORA (1 y 2 se dicen "pocas"), nunca quién.
 * Resalta el paso donde más gente se queda. Abajo, "Llegaron por TikTok": de quienes entraron por ese enlace
 * en 30 días, cuántas crearon su perfil, se sumaron y llegaron. Solo admins.
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { NavegacionAdmin } from '@/componentes/navegacion/NavegacionAdmin';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { NoDisponible } from '@/componentes/ui/NoDisponible';
import { conteosDelCuaderno } from '@/datos/cuaderno';
import { soyAdmin } from '@/datos/lugares';
import { conteosDeOrigen } from '@/datos/origen';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { pasosDelCuaderno, type PasoCuaderno } from '@/dominio/cuaderno';
import type { ConteosDeOrigen } from '@/dominio/origen';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './cuaderno.module.css';

export const metadata: Metadata = { title: 'Cuaderno de la beta' };

function Paso({ paso }: { paso: PasoCuaderno }) {
  return (
    <li className={estilos.paso} data-mas-bajo={paso.masBajo}>
      <span className={estilos.nombre}>{paso.nombre}</span>
      <span className={estilos.cifras}>
        <b className={estilos.cifra}>{paso.cifra}</b>
        {paso.porcentaje !== null && <span className={estilos.porcentaje}>{paso.porcentaje}% siguió{paso.masBajo && ' · aquí se quedan más'}</span>}
      </span>
    </li>
  );
}

function LlegaronPorTikTok({ conteos }: { conteos: ConteosDeOrigen | null }) {
  const filas = conteos && [['Crearon su perfil', conteos.perfiles], ['Se sumaron a unas ganas', conteos.seSumaron], ['Llegaron a un encuentro', conteos.llegaron]] as const;
  return (
    <section aria-labelledby="por-tiktok" className={estilos.lista}>
      <div>
        <h2 id="por-tiktok" className={estilos.titulo}>Llegaron por TikTok</h2>
        <p className={ui.nota}>Personas nuevas de los últimos 30 días que entraron por un enlace con «?de=tiktok». Aquí va el número exacto, nunca quién.</p>
      </div>
      {filas
        ? <ul className={estilos.lista}>{filas.map(([nombre, cifra]) => (
          <li key={nombre} className={estilos.paso}><span className={estilos.nombre}>{nombre}</span><b className={estilos.cifra}>{cifra}</b></li>
        ))}</ul>
        : <p className={ui.nota}>No pudimos leer estos números. Probá de nuevo en un momento.</p>}
    </section>
  );
}

async function Contenido() {
  await exigirPerfil();
  if (!(await soyAdmin())) return <NoDisponible />;
  const [conteos, porTikTok] = await Promise.all([conteosDelCuaderno(), conteosDeOrigen('tiktok')]);
  return (
    <div className={ui.columna}>
      <div>
        <p className={ui.eyebrow}>Admin</p>
        <h1 className={ui.titulo} style={{ margin: '6px 0 0' }}>Cuaderno de la beta</h1>
        <p className={ui.nota} style={{ marginTop: 4 }}>
          El camino de una persona nueva, paso por paso. Solo cantidades de todo DORA, nunca quién.
        </p>
        <NavegacionAdmin actual="/admin/cuaderno" />
      </div>
      {conteos === null
        ? <div className={ui.tarjeta}><p className={ui.nota}>No pudimos leer el cuaderno. Probá de nuevo en un momento.</p></div>
        : <ul className={estilos.lista} aria-label="Pasos del cuaderno">{pasosDelCuaderno(conteos).map((p) => <Paso key={p.nombre} paso={p} />)}</ul>}
      <p className={ui.nota}>En los pasos, el porcentaje es qué parte del paso anterior llegó a este. De 1 a 2 decimos «pocas» para que nadie se pueda reconocer.</p>
      <LlegaronPorTikTok conteos={porTikTok} />
    </div>
  );
}

export default function PaginaCuaderno() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={360} />}>
      <Contenido />
    </Suspense>
  );
}

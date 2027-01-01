/**
 * PÁGINA ADMIN · CUADERNO DE LA BETA: en qué paso se cae la gente nueva, de crear su cuenta a ir a
 * un segundo encuentro. Solo cantidades de todo DORA (1 y 2 se dicen "pocas"), nunca quién.
 * Resalta el paso donde más gente se queda. Abajo, "Llegaron por TikTok" y "Llegaron por Recién llegué": de quienes
 * entraron por ese enlace en 30 días, cuántas crearon su perfil, se sumaron y llegaron. Y "Llegaron por taller":
 * lo mismo por cada taller con colegios, de por vida y con "pocas" de 1 a 2 (un taller es un grupo chico).
 * Y "Del primero al segundo encuentro" (s79-2): cuántos fueron por primera vez y cuántos volvieron en 21 días, en su
 * propio <Suspense>: si falla, dice "No cargó" y el resto sigue. Solo admins.
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { NavegacionAdmin } from '@/componentes/navegacion/NavegacionAdmin';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { NoDisponible } from '@/componentes/ui/NoDisponible';
import { conteosDelCuaderno, segundaVezDelCuaderno } from '@/datos/cuaderno';
import { soyAdmin } from '@/datos/lugares';
import { conteosDeOrigen } from '@/datos/origen';
import { conteosPorTaller, type ConteosDeTaller } from '@/datos/talleres';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { cifraDelCuaderno, pasosDelCuaderno, type PasoCuaderno } from '@/dominio/cuaderno';
import type { ConteosDeOrigen, Origen } from '@/dominio/origen';
import { cifraDelSegundo, porcentajeDelSegundo, textoDelPorcentajeDelSegundo } from '@/dominio/segunda-vez';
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

/** Los enlaces que el cuaderno cuenta, con su título y de dónde sale cada persona. */
const ENLACES_CONTADOS: { origen: Origen; titulo: string; explicacion: string }[] = [
  { origen: 'tiktok', titulo: 'Llegaron por TikTok', explicacion: 'Personas nuevas de los últimos 30 días que entraron por un enlace con «?de=tiktok».' },
  { origen: 'recien_llegue', titulo: 'Llegaron por Recién llegué', explicacion: 'Personas nuevas de los últimos 30 días que entraron por la página «Recién llegué» (/recien-llegue).' },
];

/** Las 3 filas de conteos de un enlace; `cifra` decide si va el número exacto o "pocas". */
function FilasDeConteos({ conteos, cifra }: { conteos: ConteosDeOrigen; cifra: (n: number) => string | number }) {
  const filas = [['Crearon su perfil', conteos.perfiles], ['Se sumaron a unas ganas', conteos.seSumaron], ['Llegaron a un encuentro', conteos.llegaron]] as const;
  return (
    <ul className={estilos.lista}>{filas.map(([nombre, n]) => (
      <li key={nombre} className={estilos.paso}><span className={estilos.nombre}>{nombre}</span><b className={estilos.cifra}>{cifra(n)}</b></li>
    ))}</ul>
  );
}

const NUMERO_EXACTO = (n: number) => n;

function LlegaronPor({ id, titulo, explicacion, conteos }: { id: string; titulo: string; explicacion: string; conteos: ConteosDeOrigen | null }) {
  return (
    <section aria-labelledby={id} className={estilos.lista}>
      <div>
        <h2 id={id} className={estilos.titulo}>{titulo}</h2>
        <p className={ui.nota}>{explicacion} Aquí va el número exacto, nunca quién.</p>
      </div>
      {conteos
        ? <FilasDeConteos conteos={conteos} cifra={NUMERO_EXACTO} />
        : <p className={ui.nota}>No pudimos leer estos números. Probá de nuevo en un momento.</p>}
    </section>
  );
}

function LlegaronPorTaller({ talleres }: { talleres: ConteosDeTaller[] | null }) {
  return (
    <section aria-labelledby="por-taller" className={estilos.lista}>
      <div>
        <h2 id="por-taller" className={estilos.titulo}>Llegaron por taller</h2>
        <p className={ui.nota}>Personas que entraron por el enlace de un taller con colegios, desde que se creó. De 1 a 2 decimos «pocas»: nunca quién.</p>
      </div>
      {talleres === null && <p className={ui.nota}>No pudimos leer estos números. Probá de nuevo en un momento.</p>}
      {talleres?.length === 0 && <p className={ui.nota}>Todavía no hay talleres. Se crean en Talleres.</p>}
      {talleres?.map((t) => (
        <div key={t.tallerId} className={estilos.lista}>
          <h3 className={estilos.nombre}>{t.nombre}</h3>
          <FilasDeConteos conteos={t} cifra={cifraDelCuaderno} />
        </div>
      ))}
    </section>
  );
}

/** "Del 1.º al 2.º": lee su propia función; si no carga, solo esta sección lo dice. */
async function DelPrimeroAlSegundo() {
  const datos = await segundaVezDelCuaderno();
  if (!datos) return <p className={ui.nota}>No cargó. Probá de nuevo en un momento.</p>;
  const filas = [['Fueron por primera vez', datos.primerasLlegadas], ['Volvieron en 21 días', datos.conSegunda]] as const;
  return (
    <>
      <ul className={estilos.lista} aria-label="Del primero al segundo">{filas.map(([nombre, n]) => (
        <li key={nombre} className={estilos.paso}><span className={estilos.nombre}>{nombre}</span><b className={estilos.cifra}>{cifraDelSegundo(n)}</b></li>
      ))}</ul>
      <p className={estilos.titulo}>{textoDelPorcentajeDelSegundo(porcentajeDelSegundo(datos.primerasLlegadas, datos.conSegunda))}</p>
      <p className={ui.nota}>
        Cerraron «Tu segunda vez»: {cifraDelSegundo(datos.segundaVezCerradas)} · Cerraron «Hace un mes»: {cifraDelSegundo(datos.haceUnMesCerradas)}
      </p>
    </>
  );
}

function SeccionDelPrimeroAlSegundo() {
  return (
    <section aria-labelledby="del-primero-al-segundo" className={estilos.lista}>
      <div>
        <h2 id="del-primero-al-segundo" className={estilos.titulo}>Del primero al segundo encuentro</h2>
        <p className={ui.nota}>De quienes llegaron a su primer encuentro, cuántos fueron a otro en los 21 días siguientes. Con menos de 3 decimos «pocos todavía»: nunca quién.</p>
      </div>
      <Suspense fallback={<Esqueleto alto={140} />}>
        <DelPrimeroAlSegundo />
      </Suspense>
    </section>
  );
}

async function Contenido() {
  await exigirPerfil();
  if (!(await soyAdmin())) return <NoDisponible />;
  const [conteos, porTaller, ...porEnlace] = await Promise.all([conteosDelCuaderno(), conteosPorTaller(), ...ENLACES_CONTADOS.map((e) => conteosDeOrigen(e.origen))]);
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
      <SeccionDelPrimeroAlSegundo />
      {ENLACES_CONTADOS.map((e, i) => <LlegaronPor key={e.origen} id={`por-${e.origen}`} titulo={e.titulo} explicacion={e.explicacion} conteos={porEnlace[i]} />)}
      <LlegaronPorTaller talleres={porTaller} />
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

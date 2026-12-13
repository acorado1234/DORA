/**
 * PARA VOS: lo primero que se ve al abrir DORA, con o sin cuenta (decisión de Adrián, 5 dic: "como TikTok").
 * Las publicaciones de las comunidades abiertas, una por pantalla, con unas ganas abiertas cada 2 (s50-1). Sin cuenta se mira todo;
 * al tocar me gusta o Seguir, se pide entrar y se vuelve aquí. Nunca dice quién escribió: habla la comunidad.
 * Si todavía no hay publicaciones, cuenta la esencia en 5 segundos (unas ganas, se arma, se sale),
 * sin voseo y casi sin pronombres. Después de borrar la cuenta (s45-2) llega aquí con "Tu cuenta se borró".
 * Con cuenta y zona elegida, las ganas de otras zonas no se mezclan: van al final como "Ganas de otros lugares",
 * con "Armalas aquí", y todo cierra con "Por ahora es todo" en vez de pantalla en blanco (s50-4).
 */
import Link from 'next/link';
import { Suspense } from 'react';
import { GanasDeOtrosLugares } from '@/componentes/feed/GanasDeOtrosLugares';
import { TarjetaGanas } from '@/componentes/feed/TarjetaGanas';
import { TarjetaParaVos } from '@/componentes/feed/TarjetaParaVos';
import { PieLegal } from '@/componentes/legal/PieLegal';
import { Marca } from '@/componentes/marca/Marca';
import { BarraInferior, BarraInferiorBase } from '@/componentes/navegacion/BarraInferior';
import { AsiSeArma } from '@/componentes/portada/AsiSeArma';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { direccionPublica } from '@/datos/direccion';
import { ganasParaVos, paraVos } from '@/datos/feed';
import { leerMiZona } from '@/datos/perfiles';
import { obtenerUsuario } from '@/datos/sesion';
import { inspiracionDespuesDeCerca, mezclarParaVos } from '@/dominio/para-vos';
import { leerConfigSupabase } from '@/datos/supabase/config';
import feed from '@/componentes/feed/feed.module.css';
import navegacion from '@/componentes/navegacion/navegacion.module.css';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './portada.module.css';

const PASOS = [
  { titulo: 'Unas ganas', texto: 'Ajedrez, guitarra, correr, un café para hablar de libros. Lo que sea.' },
  { titulo: 'Se arma', texto: 'Cuando llega a su mínimo. En persona, siempre en un lugar público, o en línea.' },
  { titulo: 'Se vuelve comunidad', texto: 'Las ganas que se repiten juntan a la misma gente cada semana.' },
] as const;

/** Arriba: la marca y "Para vos". A la derecha, Entrar (sin cuenta) o Cerca; mientras carga, nada. */
function Encabezado({ conSesion }: { conSesion: boolean | null }) {
  return (
    <header className={navegacion.encabezado}>
      <div>
        <Marca tamano="chica" />
        <span className={estilos.pestanaActiva} aria-current="page">Para vos</span>
        {conSesion === true && <Link className={`${ui.boton} ${ui.suave}`} href="/inicio">Cerca</Link>}
        {conSesion === false && <Link className={`${ui.boton} ${ui.primario}`} href="/entrar">Entrar</Link>}
        {conSesion === null && <span className={estilos.lugarBoton} aria-hidden="true" />}
      </div>
    </header>
  );
}

/** Cuando todavía no hay nada que ver: qué es DORA y cómo se arma. */
function ComoFunciona({ conSesion }: { conSesion: boolean }) {
  return (
    <>
      <header className={estilos.hero}>
        <Marca tamano="grande" conBrillo />
        <p className={estilos.lema}>Salir, juntarse y hacer lo que da ganas, con gente que se mueve igual.</p>
        <p className={ui.nota}>Aquí van a aparecer las fotos de lo que arman las comunidades.</p>
      </header>
      <section className={estilos.seccion} aria-labelledby="como-funciona">
        <h2 id="como-funciona" className={estilos.subtitulo}>Ganas que se arman</h2>
        <AsiSeArma />
        <ol className={estilos.pasos}>
          {PASOS.map((paso, i) => (
            <li key={paso.titulo}>
              <span className={estilos.numero} aria-hidden="true">{i + 1}</span>
              <div><b>{paso.titulo}</b><span>{paso.texto}</span></div>
            </li>
          ))}
        </ol>
      </section>
      <div className={estilos.cierre}>
        {conSesion
          ? <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href="/ganas/nueva">Tengo ganas de…</Link>
          : <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href="/entrar">Entrar a DORA</Link>}
      </div>
    </>
  );
}

type Busqueda = Promise<{ cuenta?: string | string[] }>;

async function Contenido({ busqueda }: { busqueda: Busqueda }) {
  const configurada = leerConfigSupabase();
  const [usuario, publicaciones, direccion] = configurada
    ? await Promise.all([obtenerUsuario(), paraVos(), direccionPublica('')])
    : [null, [], ''];
  const conSesion = Boolean(usuario);
  const [ganas, miZona] = configurada
    ? await Promise.all([ganasParaVos(usuario?.id ?? null, publicaciones), usuario ? leerMiZona(usuario.id) : null])
    : [[], null];
  const { cerca, deOtrosLugares } = inspiracionDespuesDeCerca(ganas, miZona);
  const piezas = mezclarParaVos(publicaciones, cerca);
  const cuentaBorrada = (await busqueda).cuenta === 'borrada';
  return (
    <>
      <Encabezado conSesion={conSesion} />
      <div className={`${navegacion.contenido} ${estilos.portada}`}>
        {cuentaBorrada && <p className={ui.exito} role="status">Tu cuenta se borró. Gracias por haber sido parte de DORA.</p>}
        {piezas.length === 0 && deOtrosLugares.length === 0
          ? <ComoFunciona conSesion={conSesion} />
          : (
            <section className={feed.feed} aria-label="Para vos">
              {piezas.map((pieza) => (pieza.tipo === 'ganas'
                ? <TarjetaGanas key={`g-${pieza.ganas.id}`} g={pieza.ganas} conSesion={conSesion} />
                : <TarjetaParaVos key={pieza.publicacion.id} p={pieza.publicacion} direccion={direccion} />))}
            </section>
          )}
        {conSesion && (piezas.length > 0 || deOtrosLugares.length > 0) && <GanasDeOtrosLugares ganas={deOtrosLugares} />}
        {!conSesion && (
          <p className={ui.nota} style={{ textAlign: 'center' }}>
            Solo para mayores de 18. <Link href="/familias">Cómo cuida DORA</Link>
          </p>
        )}
        <PieLegal />
      </div>
      {conSesion && (
        <Suspense fallback={<BarraInferiorBase ruta="/" />}>
          <BarraInferior />
        </Suspense>
      )}
    </>
  );
}

export default function ParaVos({ searchParams }: { searchParams: Busqueda }) {
  return (
    <main>
      <h1 className="solo-lectores">DORA · Para vos</h1>
      <Suspense fallback={<><Encabezado conSesion={null} /><div className={navegacion.contenido}><Esqueleto alto={520} /></div></>}>
        <Contenido busqueda={searchParams} />
      </Suspense>
    </main>
  );
}

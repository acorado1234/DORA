/**
 * MURO DE LA COMUNIDAD: lo que los miembros se cuentan entre ellos.
 * Se abre al nacer. Cada publicación ajena se puede reportar, y quien creó la comunidad
 * la puede ocultar. Una oculta la ven solo quien la escribió y el equipo de DORA, con un aviso.
 * Se ve de a 30, lo más nuevo primero; "Ver más" trae lo anterior y vuelve directo al muro.
 * Solo dibuja: los datos los trae la página desde datos/.
 */
import Link from 'next/link';
import { FormularioPublicar } from '@/componentes/formularios/FormularioPublicar';
import type { Publicacion } from '@/datos/publicaciones';
import { iniciales, primerNombre } from '@/dominio/perfiles';
import { dominioDe } from '@/dominio/enlaces';
import { cursorATexto, type Pagina } from '@/dominio/paginas';
import { haceCuanto } from '@/dominio/publicaciones';
import ui from '@/componentes/ui/ui.module.css';
import { OcultarPublicacion } from './OcultarPublicacion';
import { Reportar } from './Reportar';
import com from './comunidades.module.css';
import estilos from './nacimiento.module.css';

function TarjetaPublicacion({ p, soyYo, puedoOcultar }: { p: Publicacion; soyYo: boolean; puedoOcultar: boolean }) {
  const creada = new Date(p.creada);
  return (
    <article className={estilos.publicacion}>
      <span className={estilos.autor} aria-hidden="true">{iniciales(p.autorNombre)}</span>
      <div className={estilos.contenido}>
        <p className={estilos.cabecera}>
          <b>{soyYo ? 'Vos' : primerNombre(p.autorNombre)}</b>
          <time dateTime={p.creada}>{haceCuanto(creada)}</time>
        </p>
        {p.oculta && <p className={estilos.oculta}>{soyYo ? 'Solo vos la ves: se ocultó del muro.' : 'Oculta del muro.'}</p>}
        <p className={estilos.texto}>{p.texto}</p>
        {p.enlace && (
          <a className={estilos.enlace} href={p.enlace} target="_blank" rel="noopener noreferrer nofollow ugc">
            ↗ {dominioDe(p.enlace)}
          </a>
        )}
        {!soyYo && !p.oculta && (
          <div className={estilos.accionesPublicacion}>
            <Reportar objetoId={p.id} tipo="publicacion" />
            {puedoOcultar && <OcultarPublicacion publicacionId={p.id} />}
          </div>
        )}
      </div>
    </article>
  );
}

export function Muro({ slug, pagina, desdeElPrincipio, miPerfilId, puedoOcultar }: {
  slug: string; pagina: Pagina<Publicacion>; desdeElPrincipio: boolean; miPerfilId: string; puedoOcultar: boolean;
}) {
  const { filas, siguiente } = pagina;
  return (
    <section className={com.seccion} id="muro">
      <h2 className={com.seccionTitulo}>El muro</h2>
      <div className={estilos.muro}>
        {desdeElPrincipio && <FormularioPublicar slug={slug} />}
        {filas.length === 0 && desdeElPrincipio
          ? <p className={estilos.muroVacio}>Todavía no hay nada. Sé quien rompa el hielo.</p>
          : filas.map((p) => <TarjetaPublicacion key={p.id} p={p} soyYo={p.autorId === miPerfilId} puedoOcultar={puedoOcultar} />)}
        {siguiente ? (
          <Link href={`/comunidades/${slug}?antes=${encodeURIComponent(cursorATexto(siguiente))}#muro`} className={`${ui.boton} ${ui.suave}`}>Ver más</Link>
        ) : !desdeElPrincipio && (
          <p className={com.fin}>Ya viste todo el muro.</p>
        )}
      </div>
    </section>
  );
}

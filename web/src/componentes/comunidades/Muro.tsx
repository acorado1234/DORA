/**
 * MURO DE LA COMUNIDAD: lo que los miembros se cuentan entre ellos.
 * Se abre al nacer. Cada publicación ajena se puede reportar; una oculta por reportes
 * solo la ven quien la escribió y el equipo de DORA, con un aviso.
 * Solo dibuja: los datos los trae la página desde datos/.
 */
import { FormularioPublicar } from '@/componentes/formularios/FormularioPublicar';
import type { Publicacion } from '@/datos/publicaciones';
import { iniciales } from '@/dominio/perfiles';
import { dominioDe } from '@/dominio/enlaces';
import { haceCuanto } from '@/dominio/publicaciones';
import { ReportarPublicacion } from './ReportarPublicacion';
import com from './comunidades.module.css';
import estilos from './nacimiento.module.css';

function TarjetaPublicacion({ p, soyYo }: { p: Publicacion; soyYo: boolean }) {
  const creada = new Date(p.creada);
  return (
    <article className={estilos.publicacion}>
      <span className={estilos.autor} aria-hidden="true">{iniciales(p.autorNombre)}</span>
      <div className={estilos.contenido}>
        <p className={estilos.cabecera}>
          <b>{soyYo ? 'Vos' : p.autorNombre.split(' ')[0]}</b>
          <time dateTime={p.creada}>{haceCuanto(creada)}</time>
        </p>
        {p.oculta && <p className={estilos.oculta}>{soyYo ? 'Solo vos la ves: se ocultó por reportes.' : 'Oculta por reportes.'}</p>}
        <p className={estilos.texto}>{p.texto}</p>
        {p.enlace && (
          <a className={estilos.enlace} href={p.enlace} target="_blank" rel="noopener noreferrer nofollow ugc">
            ↗ {dominioDe(p.enlace)}
          </a>
        )}
        {!soyYo && !p.oculta && <ReportarPublicacion publicacionId={p.id} />}
      </div>
    </article>
  );
}

export function Muro({ slug, publicaciones, miPerfilId }: { slug: string; publicaciones: Publicacion[]; miPerfilId: string }) {
  return (
    <section className={com.seccion}>
      <h2 className={com.seccionTitulo}>El muro</h2>
      <div className={estilos.muro}>
        <FormularioPublicar slug={slug} />
        {publicaciones.length === 0
          ? <p className={estilos.muroVacio}>Todavía no hay nada. Sé quien rompa el hielo.</p>
          : publicaciones.map((p) => <TarjetaPublicacion key={p.id} p={p} soyYo={p.autorId === miPerfilId} />)}
      </div>
    </section>
  );
}

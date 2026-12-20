/**
 * VISTA PÚBLICA DE UNA COMUNIDAD: lo que ve alguien sin cuenta que abre el enlace que le compartieron.
 * Nombre, de qué se trata, cuántos son, quién invitó, cómo se entra y hasta 3 próximas ganas (qué, día, zona).
 * Si las ganas no se pudieron leer, "Lo que viene" lo dice y deja probar otra vez: no parece que no hay nada planeado.
 * Quiénes son, el muro, el lugar exacto y la hora se ven al entrar (docs/VISION.md).
 */
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { entrarAComunidadSinCuentaAccion } from '@/app/(con-sesion)/comunidades/acciones';
import type { GanasPublica, VistaPublicaComunidad } from '@/datos/publico';
import { colorDeComunidad } from '@/dominio/catalogos';
import { textoCuantosSon, textoFormaDeEntrar } from '@/dominio/comunidades';
import { diaCorto, dondeEnVistaPublica, textoFaltanPersonas } from '@/dominio/eventos';
import { enlaceConInvitacion, textoTeInvito } from '@/dominio/invitaciones';
import ui from '@/componentes/ui/ui.module.css';
import { AvatarComunidad, PildoraArea } from './PiezasComunidad';
import estilos from './comunidades.module.css';

type Props = { slug: string; codigo: string | null; vista: VistaPublicaComunidad; ganas: GanasPublica[] | null };

export function VistaPublicaDeComunidad({ slug, codigo, vista, ganas }: Props) {
  const comoSeEntra = vista.invita ? null : textoFormaDeEntrar(vista.formaDeEntrar);
  return (
    <>
      <section className={estilos.portada} style={{ '--c': colorDeComunidad(vista) } as CSSProperties}>
        <AvatarComunidad comunidad={vista} grande />
        {vista.invita && <p className={estilos.camino}>{textoTeInvito(vista.invita)}</p>}
        <h1 className={estilos.titulo}>{vista.nombre}</h1>
        <div className={estilos.fila} style={{ justifyContent: 'flex-start' }}>
          <PildoraArea area={vista.area} />
        </div>
        {vista.descripcion && <p className={estilos.descripcion}>{vista.descripcion}</p>}
      </section>

      <section className={ui.tarjeta}>
        <p className={ui.titulo}>{textoCuantosSon(vista)}</p>
        {comoSeEntra && <p className={estilos.camino}>{comoSeEntra}</p>}
        <form action={entrarAComunidadSinCuentaAccion}>
          <input type="hidden" name="slug" value={slug} />
          {codigo && <input type="hidden" name="de" value={codigo} />}
          <button type="submit" className={`${ui.boton} ${ui.primario} ${ui.bloque}`}>Quiero entrar</button>
        </form>
        <p className={ui.nota} style={{ textAlign: 'center' }}>Para ver quiénes están y sumarte, entrá con tu cuenta. Es gratis y solo para mayores de 18.</p>
      </section>

      {ganas === null && <LoQueVieneNoCargo href={enlaceConInvitacion(`/comunidades/${slug}`, codigo)} />}

      {ganas && ganas.length > 0 && (
        <section className={estilos.seccion} aria-label="Lo que viene">
          <h2 className={estilos.seccionTitulo}>Lo que viene</h2>
          {ganas.map((g) => (
            <Link key={g.id} className={ui.tarjeta} href={`/eventos/${g.id}`} style={{ display: 'block', textDecoration: 'none', color: 'inherit' }}>
              <p className={ui.titulo}>{g.titulo}</p>
              <p className={ui.nota}>{diaCorto(g.dia)} · {dondeEnVistaPublica(g)} · {textoFaltanPersonas(g.minimo, g.van)}</p>
            </Link>
          ))}
        </section>
      )}
    </>
  );
}

function LoQueVieneNoCargo({ href }: { href: string }) {
  return (
    <section className={estilos.seccion} aria-label="Lo que viene">
      <h2 className={estilos.seccionTitulo}>Lo que viene</h2>
      <div className={ui.tarjeta}>
        <p className={ui.nota}>No pudimos cargar lo que viene.</p>
        {/* Un <a> y no Link: recarga la página entera y vuelve a pedir las ganas a la base. */}
        <a className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={href}>Probar otra vez</a>
      </div>
    </section>
  );
}

export function ComunidadNoDisponible() {
  return (
    <section className={ui.tarjeta}>
      <p className={ui.titulo}>Esta comunidad no se puede ver sin cuenta</p>
      <p className={ui.nota}>Puede que el enlace esté mal o que sea de un colegio. Entrá para ver lo que se está armando cerca.</p>
      <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href="/entrar">Entrar</Link>
    </section>
  );
}

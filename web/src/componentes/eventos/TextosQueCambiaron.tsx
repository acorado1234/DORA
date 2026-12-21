'use client';
/**
 * CAMBIARON DESPUÉS DE REVISAR (admin): ganas aprobadas a las que les cambiaron el título o la descripción.
 * El texto que se revisó y el de hoy, uno debajo del otro, y tres salidas: "Está bien", "Volver al texto revisado" o, aparte y con confirmación, "Cancelar estas ganas".
 * Sin ganas cambiadas, la sección no sale. Mientras tanto las ganas siguen abiertas.
 */
import Link from 'next/link';
import { useActionState } from 'react';
import { decidirTextoAccion, type EstadoRevisar } from '@/app/(con-sesion)/admin/revisar/acciones';
import type { TextoCambiado, TextoDeGanas } from '@/datos/textos-revisados';
import { fechaCorta } from '@/dominio/eventos';
import ui from '@/componentes/ui/ui.module.css';
import { CancelarComoAdmin } from './CancelarGanas';
import { DescripcionPorRevisar } from './ListaPorRevisar';
import estilos from './revisar.module.css';

const INICIAL: EstadoRevisar = {};

function Version({ nombre, texto }: { nombre: string; texto: TextoDeGanas }) {
  return (
    <div className={estilos.version} role="group" aria-label={nombre}>
      <span className={estilos.versionNombre}>{nombre}</span>
      <b className={estilos.titulo}>{texto.titulo}</b>
      <DescripcionPorRevisar texto={texto.descripcion} />
    </div>
  );
}

function Cambio({ cambio }: { cambio: TextoCambiado }) {
  const { eventoId, cambiadoEn, iniciaEn, organizador, revisado, hoy } = cambio;
  const [{ error }, accion, enviando] = useActionState(decidirTextoAccion, INICIAL);
  return (
    <li className={estilos.tarjeta}>
      <span className={estilos.espera}>{fechaCorta(iniciaEn)} · Organiza {organizador}</span>
      <Version nombre="Lo que se revisó" texto={revisado} />
      <Version nombre="Como está hoy" texto={hoy} />
      <Link href={`/eventos/${eventoId}`} className={estilos.mapa}>Ver las ganas</Link>
      <form action={accion} className={estilos.botones}>
        <input type="hidden" name="eventoId" value={eventoId} />
        <input type="hidden" name="cambiadoEn" value={cambiadoEn} />
        <button type="submit" name="decision" value="aceptar" className={`${ui.boton} ${ui.primario} ${estilos.ancho}`} disabled={enviando}
          aria-label={`Está bien: ${hoy.titulo}`}>
          Está bien
        </button>
        <button type="submit" name="decision" value="volver" className={`${ui.boton} ${ui.suave} ${estilos.ancho}`} disabled={enviando}
          aria-label={`Volver al texto revisado: ${revisado.titulo}`}>
          Volver al texto revisado
        </button>
        {error && <p className={ui.error} role="alert">{error}</p>}
      </form>
      <CancelarComoAdmin eventoId={eventoId} />
    </li>
  );
}

export function TextosQueCambiaron({ cambios }: { cambios: TextoCambiado[] }) {
  if (cambios.length === 0) return null;
  return (
    <section className={estilos.seccion} aria-labelledby="textos-que-cambiaron">
      <h2 id="textos-que-cambiaron" className={estilos.seccionTitulo}>Cambiaron después de revisar</h2>
      <p className={ui.nota}>Siguen abiertas. Mientras no decidás, su enlace no dice que una persona de DORA las revisó.</p>
      <ul className={estilos.lista} aria-label="Ganas con el texto cambiado">
        {cambios.map((c) => <Cambio key={c.eventoId} cambio={c} />)}
      </ul>
    </section>
  );
}

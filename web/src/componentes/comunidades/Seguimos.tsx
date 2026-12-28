/**
 * ¿SEGUIMOS? (s71-2): arriba de su comunidad, solo para quien la organiza y solo si está callada (14+ días sin
 * nada armado, sin ganas abiertas). "En Ajedrez fueron 6 la última vez. ¿Armamos el sábado?" con "Armar"
 * ("Tengo ganas de…" ya llenado con el último: mismo lugar del catálogo, nada se publica solo) y "Ahora no".
 * Con dos "Ahora no" seguidos ofrece que lo arme otra persona: un enlace para el grupo que abre el próximo
 * casi listo a quien llegó (pasar la batuta). Nunca un "no" pelado ni un reproche.
 * Al pasar por aquí, la base deja el aviso en la campana (una vez por silencio). Va dentro de un <Suspense>.
 */
import Link from 'next/link';
import { BotonCompartir } from '@/componentes/compartir/BotonCompartir';
import { direccionPublica } from '@/datos/direccion';
import { comunidadCallada } from '@/datos/seguimos';
import { queMostrarSeguimos, rutaParaQueLoArmeOtro, rutaParaSeguir, textoPasarLaBatuta, textoSeguimos } from '@/dominio/seguimos';
import ui from '@/componentes/ui/ui.module.css';
import { AhoraNoSeguimos } from './AhoraNoSeguimos';

type Props = { comunidadId: string; slug: string; nombre: string; esInstitucion: boolean };

export async function Seguimos({ comunidadId, slug, nombre, esInstitucion }: Props) {
  const callada = await comunidadCallada(comunidadId);
  if (!callada) return null;
  const mostrar = queMostrarSeguimos({ ...callada, esInstitucion });
  if (!mostrar) return null;

  if (mostrar === 'pasar-la-batuta') {
    const enlace = await direccionPublica(rutaParaQueLoArmeOtro(slug, callada.ultimoEncuentro));
    return (
      <section className={ui.tarjeta} id="seguimos" data-prueba="seguimos" aria-label="¿Querés que lo arme otra persona?">
        <p className={ui.titulo}>¿Querés que lo arme otra persona?</p>
        <p className={ui.nota}>Quienes llegaron la última vez pueden armar el próximo. Con este enlace les sale casi listo.</p>
        <BotonCompartir className={`${ui.boton} ${ui.primario} ${ui.bloque}`} texto={textoPasarLaBatuta(nombre, enlace)}>Mandar al grupo</BotonCompartir>
        <Link className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={rutaParaSeguir(slug, callada.ultimoEncuentro)}>Mejor lo armo yo</Link>
      </section>
    );
  }

  return (
    <section className={ui.tarjeta} id="seguimos" data-prueba="seguimos" aria-label="¿Seguimos?">
      <p className={ui.titulo}>{textoSeguimos(nombre, callada.llegaron, callada.ultimaEn)}</p>
      <p className={ui.nota}>Te lo dejamos casi listo, con el mismo lugar. Nada se publica hasta que lo revises.</p>
      <AhoraNoSeguimos comunidadId={comunidadId} armar={rutaParaSeguir(slug, callada.ultimoEncuentro)} />
    </section>
  );
}

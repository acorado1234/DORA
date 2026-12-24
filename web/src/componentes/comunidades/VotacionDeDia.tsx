'use client';
/**
 * UNA VOTACIÓN DE "¿QUÉ DÍA LES QUEDA?" (s63-2): cada horario es un botón que se marca y desmarca al instante,
 * con cuántas personas van (nunca quiénes). Votar no apunta a nadie. Si la base no deja, vuelve y dice por qué.
 * Cerrada, los botones quedan quietos y dice qué día ganó; a quien la propuso le ofrece "Armarlas" (s63-3).
 */
import Link from 'next/link';
import { startTransition, useOptimistic, useState } from 'react';
import { votarDiasAccion } from '@/app/(con-sesion)/comunidades/[slug]/que-dia/acciones';
import {
  etiquetaDeOpcion, marcarOpcion, NADIE_LA_ARMO, puedoTomarVotacion, misOpciones, puedeArmarVotacion, textoDeCierre, textoDeVan, textoDeVotacionCerrada, VOTAR_NO_APUNTA, type VotacionVista,
} from '@/dominio/que-dia';
import { diaDeFecha, horaCorta } from '@/dominio/eventos';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './que-dia.module.css';

export function VotacionDeDia({ votacion, slug, ahora }: { votacion: VotacionVista; slug: string; ahora: Date }) {
  const [error, setError] = useState<string>();
  const [aLaVista, marcarYa] = useOptimistic(votacion, marcarOpcion);
  const cerrada = textoDeVotacionCerrada(votacion, ahora);

  const tocar = (opcionId: string) => startTransition(async () => {
    marcarYa(opcionId);
    setError(undefined);
    const respuesta = await votarDiasAccion(votacion.id, misOpciones(marcarOpcion(aLaVista, opcionId)));
    if (respuesta.error) setError(respuesta.error);
  });

  return (
    <article className={`${ui.tarjeta} ${estilos.votacion}`} aria-label={`¿Qué día les queda para ${votacion.titulo}?`}>
      <h3 className={estilos.pregunta}>¿Qué día les queda para {votacion.titulo}?</h3>
      <ul className={estilos.horarios}>
        {aLaVista.opciones.map((o) => (
          <li key={o.id}>
            <button type="button" className={estilos.horario} aria-pressed={o.mia} aria-label={etiquetaDeOpcion(o)}
              disabled={!!cerrada} onClick={() => tocar(o.id)}>
              <span>{diaDeFecha(o.iniciaEn)} · {horaCorta(o.iniciaEn)}</span>
              <span className={estilos.van} aria-hidden>{textoDeVan(o.votos)}</span>
            </button>
          </li>
        ))}
      </ul>
      {error && <p className={ui.error} role="alert">{error}</p>}
      {cerrada
        ? (
          <>
            <p className={ui.nota} aria-live="polite">{cerrada}</p>
            {puedoTomarVotacion(votacion, ahora) && <p className={ui.nota}>{NADIE_LA_ARMO}</p>}
            {puedeArmarVotacion(votacion, ahora) && (
              <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href={`/comunidades/${slug}/eventos/nuevo?votacion=${votacion.id}`}>Armarlas</Link>
            )}
          </>
        )
        : (
          <>
            <p className={ui.nota}>{textoDeCierre(votacion.cierraEn, ahora)}{votacion.propuse ? ' · la propusiste vos' : ''}</p>
            <p className={ui.nota}>{VOTAR_NO_APUNTA}</p>
          </>
        )}
    </article>
  );
}

/**
 * RECUERDOS DEL ENCUENTRO: las fotos de unas ganas que ya pasaron, en cuadrícula. Las ven solo
 * quienes se apuntaron; sube quien llegó (hasta 3, durante 7 días). Cada foto ajena se puede reportar.
 */
import { Reportar } from '@/componentes/comunidades/Reportar';
import type { Recuerdo } from '@/datos/recuerdos';
import com from '@/componentes/comunidades/comunidades.module.css';
import ui from '@/componentes/ui/ui.module.css';
import { SubirRecuerdo } from './SubirRecuerdo';
import estilos from './eventos.module.css';

type Props = { eventoId: string; perfilId: string; recuerdos: Recuerdo[]; puedoSubir: boolean; quedan: number };

export function Recuerdos({ eventoId, perfilId, recuerdos, puedoSubir, quedan }: Props) {
  return (
    <section className={com.seccion} aria-labelledby="recuerdos-titulo">
      <h2 className={com.seccionTitulo} id="recuerdos-titulo">Recuerdos</h2>
      <p className={ui.nota}>Solo las ven quienes se apuntaron.</p>
      {recuerdos.length === 0 ? (
        <p className={estilos.sinFotos}>{puedoSubir ? 'Todavía no hay fotos. ¿Subís la primera?' : 'Todavía no hay fotos.'}</p>
      ) : (
        <ul className={estilos.fotos} aria-label="Fotos del encuentro">
          {recuerdos.map((r, i) => (
            <li key={r.id} className={estilos.foto}>
              {/* Enlace firmado de 10 minutos desde un bucket privado: no pasa por el optimizador de imágenes. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.url} alt={`Foto ${i + 1} del encuentro`} loading="lazy" />
              {r.oculta && <p className={ui.nota}>Solo vos la ves: se ocultó.</p>}
              {r.perfilId !== perfilId && <Reportar objetoId={r.id} tipo="recuerdo" />}
            </li>
          ))}
        </ul>
      )}
      {puedoSubir && <SubirRecuerdo eventoId={eventoId} quedan={quedan} />}
    </section>
  );
}

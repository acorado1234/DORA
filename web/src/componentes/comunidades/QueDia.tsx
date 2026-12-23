/**
 * "¿QUÉ DÍA LES QUEDA?" EN LA PÁGINA DE UNA COMUNIDAD (s63-2): solo para sus miembros, una tarjeta por votación vigente.
 * Si la base no contesta, dice que no cargó (nunca "0 votos"). Sin votaciones no muestra nada: el camino normal queda igual.
 */
import { votacionesDe } from '@/datos/que-dia';
import type { VotacionVista } from '@/dominio/que-dia';
import { NoCargo } from '@/componentes/ui/NoCargo';
import { VotacionDeDia } from './VotacionDeDia';
import estilos from './que-dia.module.css';

export async function QueDia({ comunidadId, slug, ahora }: { comunidadId: string; slug: string; ahora: Date }) {
  let votaciones: VotacionVista[];
  try {
    votaciones = await votacionesDe(comunidadId);
  } catch {
    return <div id="que-dia"><NoCargo que="qué día les queda" href={`/comunidades/${slug}#que-dia`} /></div>;
  }
  if (votaciones.length === 0) return null;
  return (
    <div className={estilos.votaciones} id="que-dia">
      {votaciones.map((v) => <VotacionDeDia key={v.id} votacion={v} slug={slug} ahora={ahora} />)}
    </div>
  );
}

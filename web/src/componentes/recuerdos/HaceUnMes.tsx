/**
 * HACE UN MES (s77-2): arriba de Cerca, en Inicio. Un mes después de un encuentro, su primera foto visible
 * (nunca una oculta), "Hace un mes: Ajedrez en Café Luna (fueron 6)" y dos puertas: "Repetirlo" abre
 * "Tengo ganas de…" ya llenado (mínimo según riesgo, lugar del catálogo y revisión del primer presencial de
 * siempre; nada se publica solo) y la X no la vuelve a mostrar. Qué recuerdo vuelve lo decide
 * dominio/hace-un-mes.ts. Sin nombres de personas. Si no hay nada, no aparece. Va dentro de un <Suspense>.
 */
import { miRecuerdoDeHaceUnMes } from '@/datos/hace-un-mes';
import { recuerdosDe } from '@/datos/recuerdos';
import { rutaParaRepetirlo, textoDeHaceUnMes } from '@/dominio/hace-un-mes';
import ui from '@/componentes/ui/ui.module.css';
import { BotonesHaceUnMes } from './BotonesHaceUnMes';
import estilos from './recuerdos.module.css';

/** La primera foto que todos pueden ver, o null. Si no se puede leer, null: el Inicio no se rompe. */
async function primeraFotoVisible(eventoId: string): Promise<string | null> {
  const fotos = await recuerdosDe(eventoId).catch(() => []);
  return fotos.find((f) => !f.oculta)?.url ?? null;
}

export async function HaceUnMes({ perfilId }: { perfilId: string }) {
  const recuerdo = await miRecuerdoDeHaceUnMes(perfilId);
  const repetir = recuerdo && rutaParaRepetirlo(recuerdo);
  if (!recuerdo || !repetir) return null;
  const foto = await primeraFotoVisible(recuerdo.eventoId);
  if (!foto) return null;
  return (
    <section className={`${ui.tarjeta} ${estilos.haceUnMes}`} data-prueba="hace-un-mes" aria-label="Hace un mes">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={estilos.foto} src={foto} alt="Foto de ese encuentro" />
      <p className={ui.titulo}>{textoDeHaceUnMes(recuerdo)}</p>
      <p className={ui.nota}>¿Lo repetimos? Te lo dejamos casi listo. Nada se publica hasta que lo revisés.</p>
      <BotonesHaceUnMes eventoId={recuerdo.eventoId} repetir={repetir} />
    </section>
  );
}

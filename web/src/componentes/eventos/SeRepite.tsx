/**
 * SE REPITE (Mi semana): a quien llegó la vez anterior, las ganas que ya volvieron a armarse con ritmo
 * semanal le preguntan "Se repite el jueves: ¿vas?" y basta un toque en "Voy". Qué ganas le tocan lo
 * decide dominio/ritmo.ts (seRepitenParaMi); aquí solo se pinta.
 */
import Link from 'next/link';
import type { Evento } from '@/datos/eventos';
import { cuandoEs } from '@/dominio/eventos';
import { textoSeRepite } from '@/dominio/ritmo';
import ui from '@/componentes/ui/ui.module.css';
import { BotonVoy } from './BotonesEvento';
import estilos from './eventos.module.css';

export function SeRepite({ ganas, ahora }: { ganas: Evento[]; ahora: Date }) {
  if (ganas.length === 0) return null;
  return (
    <section className={ui.tarjeta} aria-label="Se repite" data-prueba="se-repite">
      {ganas.map((e) => (
        <div key={e.id} className={estilos.repetimos}>
          <p className={estilos.repetimosTitulo}>{textoSeRepite(e.iniciaEn)}</p>
          <p className={ui.nota}><Link href={`/eventos/${e.id}`}><b>{e.titulo}</b></Link> · {cuandoEs(e.iniciaEn, ahora)}</p>
          <BotonVoy eventoId={e.id} texto="Voy" contador={{ minimo: e.minimo, van: e.inscritos }} />
        </div>
      ))}
    </section>
  );
}

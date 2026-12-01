/**
 * AHORA: arriba de Mi semana, el encuentro que está por pasar con UNA acción grande según el momento
 * (Cómo llegar 2 h antes, Ya llegué en su ventana). Reusa ComoLlegar y BotonYaLlegue: la llegada es la
 * misma que desde el encuentro. Cuando ya llegaste, en vez del botón sale "Para empezar". Reglas en dominio/ahora.ts.
 */
import Link from 'next/link';
import { BotonYaLlegue } from './BotonesEvento';
import { ComoLlegar } from './ComoLlegar';
import { ParaEmpezar } from './ParaEmpezar';
import { TarjetaEvento } from './PiezasEvento';
import { puedeVerComoLlegar } from '@/dominio/como-llegar';
import { cuandoEs } from '@/dominio/eventos';
import { textoYaVan, type MomentoDelEncuentro } from '@/dominio/ahora';
import type { Evento } from '@/datos/eventos';
import type { Lugar } from '@/datos/lugares';
import estilos from './eventos.module.css';
import ui from '../ui/ui.module.css';

function Accion({ evento, lugar, momento, ahora }: { evento: Evento; lugar: Lugar | null; momento: MomentoDelEncuentro; ahora: Date }) {
  if (momento === 'en la ventana') {
    return <BotonYaLlegue eventoId={evento.id} lugar={lugar ? { latitud: lugar.latitud, longitud: lugar.longitud } : null} />;
  }
  if (lugar && puedeVerComoLlegar(evento, lugar, true, ahora)) return <ComoLlegar lugar={lugar} />;
  return null;
}

/** Si ya marcó "Ya llegué", `yaLlego` trae el interés del encuentro para la frase de "Para empezar". */
type YaLlego = { interes: string | null };

export function Ahora({ evento, lugar, momento, ahora, yaLlego = null }: {
  evento: Evento; lugar: Lugar | null; momento: MomentoDelEncuentro; ahora: Date; yaLlego?: YaLlego | null;
}) {
  return (
    <section className={ui.tarjeta} aria-label="Ahora">
      <h2 className={ui.titulo}>Ahora</h2>
      <TarjetaEvento evento={evento} lugar={lugar} cuando={cuandoEs(evento.iniciaEn, ahora)} extra={textoYaVan(evento.inscritos, evento.maximo)} />
      <div className={estilos.llegada}>
        {yaLlego
          ? <ParaEmpezar interes={yaLlego.interes} eventoId={evento.id} />
          : <Accion evento={evento} lugar={lugar} momento={momento} ahora={ahora} />}
      </div>
      <Link className={ui.nota} href={`/eventos/${evento.id}`}>Ver el encuentro</Link>
    </section>
  );
}

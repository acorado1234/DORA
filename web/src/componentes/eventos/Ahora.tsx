/**
 * AHORA: arriba de Inicio y Mi semana, el encuentro que está por pasar con UNA acción grande según el momento
 * (Cómo llegar 2 h antes, Voy en camino 1 h antes, Ya llegué en su ventana, ¿Ya estás en casa? después).
 * Reusa ComoLlegar, EnCamino, BotonYaLlegue y YaEnCasa: lo que se toca aquí es lo mismo que desde el encuentro. Cuando ya llegaste, en vez del botón sale "Para empezar". Cerca del final,
 * "¿Se quedan más?" con "Me quiero ir" al lado (s35-2): nada se guarda ni se cuenta, nadie queda presionado.
 * Desde 30 min antes del fin, a quien ya llegó, "Cómo volvés" (s80-1) debajo, hasta que toca "¿Ya estás en casa?".
 * Reglas en dominio/ahora.ts, dominio/cierre.ts y dominio/como-volves.ts.
 */
import Link from 'next/link';
import { BotonYaLlegue } from './BotonesEvento';
import { ComoLlegar } from './ComoLlegar';
import { ComoVolves, type AvisoParaVolver } from './ComoVolves';
import { EnCamino } from './EnCamino';
import { MeQuieroIr } from './MeQuieroIr';
import { ParaEmpezar } from './ParaEmpezar';
import { TarjetaEvento } from './PiezasEvento';
import { YaEnCasa } from './YaEnCasa';
import { puedeVerComoLlegar } from '@/dominio/como-llegar';
import { TEXTO_SE_QUEDAN_MAS } from '@/dominio/cierre';
import { cuandoEs } from '@/dominio/eventos';
import { textoYaVan, type MomentoDelEncuentro } from '@/dominio/ahora';
import type { EstadoEnCamino } from '@/dominio/en-camino';
import type { Evento } from '@/datos/eventos';
import type { Lugar } from '@/datos/lugares';
import estilos from './eventos.module.css';
import ui from '../ui/ui.module.css';

/** Cómo llegar, si ya se puede ver (2 h antes en adelante). */
function ComoLlegarSiToca({ evento, lugar, ahora }: { evento: Evento; lugar: Lugar | null; ahora: Date }) {
  return lugar && puedeVerComoLlegar(evento, lugar, true, ahora) ? <ComoLlegar lugar={lugar} /> : null;
}

function Accion({ evento, lugar, momento, ahora, enCamino }: {
  evento: Evento; lugar: Lugar | null; momento: MomentoDelEncuentro; ahora: Date; enCamino: AvisoEnCamino | null;
}) {
  if (momento === 'en la ventana') {
    return <BotonYaLlegue eventoId={evento.id} lugar={lugar ? { latitud: lugar.latitud, longitud: lugar.longitud } : null} />;
  }
  if (momento === 'en camino' && enCamino) {
    return (
      <EnCamino eventoId={evento.id} puedeAvisar miEstado={enCamino.miEstado} resumen={null} lista={[]}>
        <ComoLlegarSiToca evento={evento} lugar={lugar} ahora={ahora} />
      </EnCamino>
    );
  }
  return <ComoLlegarSiToca evento={evento} lugar={lugar} ahora={ahora} />;
}

/** Cerca del final: la invitación a seguir o irse, con la misma hoja de "Me quiero ir" del encuentro. */
function SeQuedanMas({ eventoId, salir }: { eventoId: string; salir: Salir }) {
  return (
    <>
      <p>{TEXTO_SE_QUEDAN_MAS}</p>
      <MeQuieroIr eventoId={eventoId} yaMeFui={salir.yaMeFui} enlaceContacto={salir.enlaceContacto} compartiendo={salir.compartiendo} />
    </>
  );
}

/** Si ya marcó "Ya llegué", `yaLlego` trae el interés del encuentro para la frase de "Para empezar". */
type YaLlego = { interes: string | null };
/** Para "por cerrar": si ya se fue temprano y el WhatsApp para su contacto de confianza. */
type Salir = { yaMeFui: boolean; enlaceContacto: string | null; compartiendo: boolean };
/** Para "en camino", solo si puede avisar (confirmó): su último toque, para dejarlo marcado. */
type AvisoEnCamino = { miEstado: EstadoEnCamino | null };

type Extras = { yaLlego?: YaLlego | null; salir?: Salir | null; enCamino?: AvisoEnCamino | null };

/** Si toca "Cómo volvés" (dominio/como-volves.ts), lo que necesita su aviso de confianza. */
type Volver = { volver?: AvisoParaVolver | null };

function Contenido({ evento, lugar, momento, ahora, yaLlego = null, salir = null, enCamino = null }: {
  evento: Evento; lugar: Lugar | null; momento: MomentoDelEncuentro; ahora: Date;
} & Extras) {
  if (momento === 'después') return <YaEnCasa eventoId={evento.id} titulo={evento.titulo} />;
  if (momento === 'por cerrar' && salir) return <SeQuedanMas eventoId={evento.id} salir={salir} />;
  if (yaLlego) return <ParaEmpezar interes={yaLlego.interes} eventoId={evento.id} />;
  return <Accion evento={evento} lugar={lugar} momento={momento} ahora={ahora} enCamino={enCamino} />;
}

/** `interes`: el área de su comunidad, para encender la tarjeta con su luz ("Noche viva"). */
export function Ahora({ evento, lugar, interes, momento, ahora, volver = null, ...extras }: {
  evento: Evento; lugar: Lugar | null; interes: string | null; momento: MomentoDelEncuentro; ahora: Date;
} & Extras & Volver) {
  return (
    <section className={ui.tarjeta} aria-label="Ahora">
      <h2 className={ui.titulo}>Ahora</h2>
      <TarjetaEvento evento={evento} lugar={lugar} cuando={cuandoEs(evento.iniciaEn, ahora)} extra={textoYaVan(evento.inscritos, evento.maximo)} area={interes} />
      <div className={estilos.llegada}>
        <Contenido evento={evento} lugar={lugar} momento={momento} ahora={ahora} {...extras} />
        {volver && momento !== 'después' && <ComoVolves {...volver} />}
      </div>
      <Link className={ui.nota} href={`/eventos/${evento.id}`}>Ver el encuentro</Link>
    </section>
  );
}

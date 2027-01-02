/**
 * AHORA DE HOY: arma la tarjeta "Ahora" (Ahora.tsx) con lo que hace falta según el momento: 1 h antes, si confirmó
 * y su último "Voy en camino"; si ya marcó "Ya llegué" (para "Para empezar"); cerca del final, si ya se fue y el
 * WhatsApp para su contacto de confianza; desde 30 min antes del fin, si ya llegó, "Cómo volvés" (con el mismo WhatsApp);
 * y después, si todavía toca "¿Ya estás en casa?".
 * La usan Mi semana (que ya tiene sus ganas) e Inicio (AhoraEnInicio, que las pide). Una sola forma de armarla,
 * así la tarjeta es la misma en las dos pantallas. Reglas en dominio/ahora.ts.
 */
import { Ahora } from './Ahora';
import { obtenerComunidadPorId } from '@/datos/comunidades';
import { direccionPublica } from '@/datos/direccion';
import { confirmacionesDe, llegue, miTodoBien, misGanas, type Evento } from '@/datos/eventos';
import { miAvisoEnCamino } from '@/datos/en-camino';
import { lugaresDeEventos, type Lugar } from '@/datos/lugares';
import { cuandoMeFuiTemprano } from '@/datos/salidas';
import { tengoSeguimientoVigente } from '@/datos/seguimientos';
import { candidatosParaAhora, encuentroDeAhora } from '@/dominio/ahora';
import { mostrarComoVolves } from '@/dominio/como-volves';
import { puedeAvisarEnCamino } from '@/dominio/en-camino';
import { RUTA_FAMILIAS } from '@/dominio/familias';
import { enlaceParaContactoDeConfianza, tocaPreguntarSiYaEnCasa } from '@/dominio/llegadas';

/** El WhatsApp para su contacto de confianza y si ya comparte su enlace (como en el encuentro). */
async function paraAvisar(evento: Evento, lugar: Lugar | null, perfilId: string) {
  const [familias, compartiendo] = await Promise.all([direccionPublica(RUTA_FAMILIAS), tengoSeguimientoVigente(evento.id, perfilId)]);
  return { eventoId: evento.id, enlaceContacto: enlaceParaContactoDeConfianza(evento, lugar, familias), compartiendo };
}

/** Para "¿Se quedan más?": si ya avisó que se fue, con el mismo aviso de confianza. */
async function paraSalir(evento: Evento, perfilId: string, aviso: Awaited<ReturnType<typeof paraAvisar>>) {
  const salida = await cuandoMeFuiTemprano(evento.id, perfilId);
  return { yaMeFui: salida !== null, enlaceContacto: aviso.enlaceContacto, compartiendo: aviso.compartiendo };
}

/** Solo en la ventana de "Ya llegué" y cerca del final importa si ya llegó ("Para empezar" y "Cómo volvés"). */
const IMPORTA_SI_LLEGO = new Set(['en la ventana', 'por cerrar']);

/** El interés del encuentro (el área de su comunidad): la luz de su tarjeta y la frase de "Para empezar". */
async function interesDe(evento: Evento): Promise<string | null> {
  return evento.comunidadId ? (await obtenerComunidadPorId(evento.comunidadId))?.area ?? null : null;
}

/** Para "Voy en camino": solo quien confirmó avisa (como en el encuentro). Si no puede, null y queda Cómo llegar. */
async function paraEnCamino(evento: Evento, perfilId: string, ahora: Date) {
  const [confirmaciones, miEstado] = await Promise.all([confirmacionesDe(evento.id), miAvisoEnCamino(evento.id, perfilId)]);
  const mia = confirmaciones.find((c) => c.perfilId === perfilId);
  const persona = { apuntada: mia !== undefined, confirmada: !!mia?.confirmadoEn };
  return puedeAvisarEnCamino(evento, persona, ahora) ? { miEstado } : null;
}

/** "¿Ya estás en casa?" solo si llegó (o se fue temprano) y todavía no contestó: la misma regla que en el encuentro. */
async function tocaYaEnCasa(evento: Evento, perfilId: string, ahora: Date): Promise<boolean> {
  const [llego, respuesta, salida] = await Promise.all([llegue(evento.id, perfilId), miTodoBien(evento.id), cuandoMeFuiTemprano(evento.id, perfilId)]);
  return tocaPreguntarSiYaEnCasa(evento, ahora, { llegue: llego, yaContesto: respuesta !== null, salioTempranoEn: salida });
}

/** El encuentro de la tarjeta entre las ganas de la persona (armadas y publicadas), o null. */
export function deAhoraEntre(ganas: Evento[], ahora: Date) {
  return encuentroDeAhora(ahora, candidatosParaAhora(ganas, ahora));
}

/** "Ahora" con las ganas de la persona. Sin encuentro en su momento, no hay tarjeta. */
export async function AhoraDeHoy({ ganas, lugares, perfilId, ahora }: {
  ganas: Evento[]; lugares: Map<string, Lugar>; perfilId: string; ahora: Date;
}) {
  const deAhora = deAhoraEntre(ganas, ahora);
  if (!deAhora) return null;
  const { encuentro, momento } = deAhora;
  if (momento === 'después' && !await tocaYaEnCasa(encuentro, perfilId, ahora)) return null;
  const lugar = encuentro.lugarId ? lugares.get(encuentro.lugarId) ?? null : null;
  const interes = await interesDe(encuentro);
  const llego = IMPORTA_SI_LLEGO.has(momento) && await llegue(encuentro.id, perfilId);
  const toca = { salir: momento === 'por cerrar', volver: mostrarComoVolves(encuentro, ahora, llego) };
  const aviso = toca.salir || toca.volver ? await paraAvisar(encuentro, lugar, perfilId) : null;
  const yaLlego = momento === 'en la ventana' && llego ? { interes } : null;
  const salir = toca.salir && aviso ? await paraSalir(encuentro, perfilId, aviso) : null;
  const volver = toca.volver ? aviso : null;
  const enCamino = momento === 'en camino' ? await paraEnCamino(encuentro, perfilId, ahora) : null;
  return (
    <Ahora evento={encuentro} lugar={lugar} interes={interes} momento={momento} ahora={ahora}
      yaLlego={yaLlego} salir={salir} enCamino={enCamino} volver={volver} />
  );
}

/** En Inicio: pide las ganas de la persona y, si alguna está en su momento, la tarjeta "Ahora" arriba de todo. */
export async function AhoraEnInicio({ perfilId }: { perfilId: string }) {
  const ahora = new Date();
  const ganas = await misGanas(perfilId);
  if (deAhoraEntre(ganas, ahora) === null) return null;
  const lugares = await lugaresDeEventos(ganas);
  return <AhoraDeHoy ganas={ganas} lugares={lugares} perfilId={perfilId} ahora={ahora} />;
}

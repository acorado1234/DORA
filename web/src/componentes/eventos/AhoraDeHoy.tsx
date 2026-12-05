/**
 * AHORA DE HOY: arma la tarjeta "Ahora" (Ahora.tsx) con lo que hace falta según el momento: si ya marcó
 * "Ya llegué" (para "Para empezar") y, cerca del final, si ya se fue y el WhatsApp para su contacto de confianza.
 * La usan Mi semana (que ya tiene sus ganas) e Inicio (AhoraEnInicio, que las pide). Una sola forma de armarla,
 * así la tarjeta es la misma en las dos pantallas. Reglas en dominio/ahora.ts.
 */
import { Ahora } from './Ahora';
import { obtenerComunidadPorId } from '@/datos/comunidades';
import { direccionPublica } from '@/datos/direccion';
import { llegue, misGanas, type Evento } from '@/datos/eventos';
import { lugaresDeEventos, type Lugar } from '@/datos/lugares';
import { cuandoMeFuiTemprano } from '@/datos/salidas';
import { encuentroDeAhora } from '@/dominio/ahora';
import { agruparMiSemana, estaPublicada } from '@/dominio/eventos';
import { RUTA_FAMILIAS } from '@/dominio/familias';
import { enlaceParaContactoDeConfianza } from '@/dominio/llegadas';

/** Para "¿Se quedan más?": si ya avisó que se fue y el WhatsApp para su contacto de confianza (como en el encuentro). */
async function paraSalir(evento: Evento, lugar: Lugar | null, perfilId: string) {
  const [salida, familias] = await Promise.all([cuandoMeFuiTemprano(evento.id, perfilId), direccionPublica(RUTA_FAMILIAS)]);
  return { yaMeFui: salida !== null, enlaceContacto: enlaceParaContactoDeConfianza(evento, lugar, familias) };
}

/** El interés del encuentro (el área de su comunidad), para elegir la frase de "Para empezar". */
async function interesDe(evento: Evento): Promise<string | null> {
  return evento.comunidadId ? (await obtenerComunidadPorId(evento.comunidadId))?.area ?? null : null;
}

/** "Ahora" con las ganas que ya se armaron. Sin encuentro en su momento, no hay tarjeta. */
export async function AhoraDeHoy({ seArmo, lugares, perfilId, ahora }: {
  seArmo: Evento[]; lugares: Map<string, Lugar>; perfilId: string; ahora: Date;
}) {
  const deAhora = encuentroDeAhora(ahora, seArmo.filter((e) => estaPublicada(e.revision)));
  if (!deAhora || deAhora.momento === 'después') return null; // "¿Ya estás en casa?" entra con su pantalla (s21-3)
  const { encuentro, momento } = deAhora;
  const lugar = encuentro.lugarId ? lugares.get(encuentro.lugarId) ?? null : null;
  const yaLlego = momento === 'en la ventana' && await llegue(encuentro.id, perfilId) ? { interes: await interesDe(encuentro) } : null;
  const salir = momento === 'por cerrar' ? await paraSalir(encuentro, lugar, perfilId) : null;
  return <Ahora evento={encuentro} lugar={lugar} momento={momento} ahora={ahora} yaLlego={yaLlego} salir={salir} />;
}

/** En Inicio: pide las ganas de la persona y, si alguna está en su momento, la tarjeta "Ahora" arriba de todo. */
export async function AhoraEnInicio({ perfilId }: { perfilId: string }) {
  const ahora = new Date();
  const { seArmo } = agruparMiSemana(await misGanas(perfilId), ahora);
  if (encuentroDeAhora(ahora, seArmo) === null) return null;
  const lugares = await lugaresDeEventos(seArmo);
  return <AhoraDeHoy seArmo={seArmo} lugares={lugares} perfilId={perfilId} ahora={ahora} />;
}

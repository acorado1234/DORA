/**
 * MANDAR AVISOS (reglas, s24-4): qué se hace con cada tanda de avisos para el teléfono.
 * Lo que toca la base o la red llega como `Envio` (lo arma datos/mandar-avisos.ts): así se prueba sin ninguna de las dos.
 * De noche se pide solo lo urgente (una cancelación de lo que ya casi empieza): lo que se toma y no sale ya no se repite.
 */
import { enlaceDeAviso, textoDeAviso } from './avisos';
import { esDeNoche, gastaElMaximo, quePushSeEnvia, type SuscripcionDelTelefono } from './te-avisamos';

export type AvisoPorMandar = {
  id: string; perfilId: string; tipo: string; eventoId: string; titulo: string; iniciaEn: Date;
  esEstudiante: boolean; esDeSuInstitucion: boolean; enviadosHoy: number; telefonos: SuscripcionDelTelefono[];
};

/** Lo que lee public/sw.js: el texto y la ruta de DORA que abre. */
export type MensajeAlTelefono = { texto: string; url: string };

export type ResultadoTelefono = 'llego' | 'ya-no-existe' | 'fallo';
export type EstadoEnvio = 'enviado' | 'no_sale' | 'fallo';

export type Envio = {
  tomar: (soloUrgentes: boolean) => Promise<AvisoPorMandar[]>;
  mandar: (telefono: SuscripcionDelTelefono, mensaje: MensajeAlTelefono, aviso: AvisoPorMandar) => Promise<ResultadoTelefono>;
  marcar: (avisoId: string, estado: EstadoEnvio) => Promise<void>;
  quitarTelefono: (endpoint: string) => Promise<void>;
};

/** El mismo texto de la campana. Estos avisos no hablan de nadie más: nunca llevan nombres. */
export function mensajeAlTelefono(aviso: Pick<AvisoPorMandar, 'tipo' | 'titulo' | 'eventoId'>): MensajeAlTelefono {
  return { texto: textoDeAviso(aviso.tipo, aviso.titulo), url: enlaceDeAviso(aviso.tipo, aviso.eventoId) };
}

/** 404 y 410: ese teléfono ya no recibe avisos. Sin código: no hubo respuesta. */
export function resultadoDeRespuesta(codigo: number | undefined): ResultadoTelefono {
  if (codigo === 404 || codigo === 410) return 'ya-no-existe';
  return codigo !== undefined && codigo >= 200 && codigo < 300 ? 'llego' : 'fallo';
}

const SERVICIOS_DE_AVISOS = ['fcm.googleapis.com', 'push.services.mozilla.com', 'push.apple.com', 'notify.windows.com'];

/**
 * La dirección la guarda cada teléfono, así que podría venir cualquiera. El servidor solo le habla
 * a los servicios de avisos de los navegadores (Chrome, Firefox, Safari y Edge).
 */
export function esServicioDeAvisos(endpoint: string): boolean {
  if (!URL.canParse(endpoint)) return false;
  const { protocol, hostname, port } = new URL(endpoint);
  return protocol === 'https:' && port === '' && SERVICIOS_DE_AVISOS.some((s) => hostname === s || hostname.endsWith(`.${s}`));
}

/** Manda el aviso a todos los teléfonos de la persona; con uno que lo reciba, cuenta como enviado. */
async function mandarATelefonos(aviso: AvisoPorMandar, envio: Envio): Promise<EstadoEnvio> {
  const mensaje = mensajeAlTelefono(aviso);
  const resultados = await Promise.all(aviso.telefonos.map(async (telefono) => {
    const resultado = await envio.mandar(telefono, mensaje, aviso);
    if (resultado === 'ya-no-existe') await envio.quitarTelefono(telefono.endpoint);
    return resultado;
  }));
  return resultados.includes('llego') ? 'enviado' : 'fallo';
}

/** "Faltan 2" ya no es cierto si en la misma tanda viene el "Se armó" de ese encuentro (de noche se juntan los dos). */
function yaSeArmo(aviso: AvisoPorMandar, tanda: readonly AvisoPorMandar[]): boolean {
  return aviso.tipo === 'faltan_2' && tanda.some((otro) => otro.tipo === 'se_armo' && otro.eventoId === aviso.eventoId);
}

/** Los avisos de una persona, uno por uno: lo que ya salió en esta tanda también cuenta para el máximo del día. */
async function mandarAPersona(avisos: AvisoPorMandar[], envio: Envio, ahora: Date): Promise<void> {
  let enviadosHoy = avisos[0].enviadosHoy;
  for (const aviso of avisos) {
    const sale = !yaSeArmo(aviso, avisos) && quePushSeEnvia(aviso, { enviadosHoy, esEstudiante: aviso.esEstudiante }, ahora);
    const estado = sale ? await mandarATelefonos(aviso, envio) : 'no_sale';
    if (estado === 'enviado' && gastaElMaximo(aviso.tipo)) enviadosHoy += 1;
    await envio.marcar(aviso.id, estado);
  }
}

export async function mandarTanda(envio: Envio, ahora: Date): Promise<void> {
  const porPersona = Map.groupBy(await envio.tomar(esDeNoche(ahora)), (aviso) => aviso.perfilId);
  await Promise.all([...porPersona.values()].map((avisos) => mandarAPersona(avisos, envio, ahora)));
}

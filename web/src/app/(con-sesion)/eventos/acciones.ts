'use server';
/**
 * EVENTOS (acciones): buscar el lugar en el mapa, crear un evento desde una comunidad nacida,
 * apuntarse y salirse. Validan con dominio/ y escriben vía datos/. La base vuelve a revisar todo
 * (reglas de fuego).
 */
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { obtenerComunidad, ocultarInvitacionAOrganizar } from '@/datos/comunidades';
import {
  cancelarInscripcion, confirmarAsistencia, crearEvento, darBienvenida, decirTodoBien, editarQueYDeQue, ganasDeLaComunidadSinMi, guardarPuntoDeEncuentro, guardarSena, inscribirme,
  marcarLlegada, tienePresencialAprobado, votarRepetir,
} from '@/datos/eventos';
import { cancelarGanas } from '@/datos/cancelaciones';
import { tomarHueco } from '@/datos/huecos';
import { ligarVotacion } from '@/datos/que-dia';
import { avisarEnCamino } from '@/datos/en-camino';
import { guardarLoQueHaceFalta, llevarLoQueHaceFalta, soltarLoQueHaceFalta } from '@/datos/hace-falta';
import { salirTemprano } from '@/datos/salidas';
import { crearSeguimiento, dejarDeCompartir } from '@/datos/seguimientos';
import { crearAvisoLugar } from '@/datos/lugar-responde';
import { direccionPublica } from '@/datos/direccion';
import { pausarRitmo, ponerRitmo, saltarSemanaDelRitmo } from '@/datos/ritmo';
import { lugaresActivos, proponerLugar } from '@/datos/lugares';
import { reportarRecuerdo, subirRecuerdo } from '@/datos/recuerdos';
import { buscarEnMapa, type BusquedaEnMapa } from '@/datos/mapa';
import { borrarDestino, exigirPerfil, guardarDestino, obtenerUsuario } from '@/datos/sesion';
import { destinoParaSumarme, entrarPara } from '@/dominio/acceso';
import { esMotivoDeCancelacion } from '@/dominio/cancelar';
import { nacio } from '@/dominio/comunidades';
import { esIdValido } from '@/dominio/ids';
import { rutaDeSeguimiento, whatsAppConSeguimiento } from '@/dominio/seguimiento';
import { rutaDelLugar, textoConEnlaceDelLugar } from '@/dominio/lugar-responde';
import { enlaceWhatsApp } from '@/dominio/enlaces';
import {
  aFechaGuatemala, faltanParaDespegar, fechaCorta, ganasParecidas, prepararEvento, prepararPuntoEncuentro, prepararQueYDeQue, validarEvento, validarPuntoEncuentro,
  validarQueYDeQue, type DatosEvento, type ErroresEvento, type ErroresQueYDeQue,
} from '@/dominio/eventos';
import { esEstadoEnCamino } from '@/dominio/en-camino';
import { errorEnLoQueHaceFalta, prepararLoQueHaceFalta } from '@/dominio/hace-falta';
import { codigoInvitacionValido } from '@/dominio/invitaciones';
import { prepararDetalleTodoBien, validarSena } from '@/dominio/llegadas';
import { ocultarNumeros } from '@/dominio/contacto';
import { leerLugarDelMapa, type LugarDelMapa } from '@/dominio/lugares';
import { mensajeDeTopePorHora, motivoDeReporte } from '@/dominio/publicaciones';
import { BYTES_MAXIMOS_RECUERDO, esTipoDeFoto } from '@/dominio/recuerdos';
import type { EstadoReportar } from '../comunidades/acciones';

/** Unas ganas parecidas, ya en palabras, para la tarjeta "Ya hay unas ganas así". */
export type GanasParecida = { id: string; titulo: string; cuando: string; donde: string; faltan: number };

export type EstadoCrearEvento = {
  errores: ErroresEvento; datos?: DatosEvento; lugarDelMapa?: LugarDelMapa; general?: string; parecidas?: GanasParecida[];
};

/** Lugares públicos del mapa que coinciden con lo escrito. Solo con sesión. */
export async function buscarLugaresAccion(texto: string): Promise<BusquedaEnMapa> {
  if (!(await obtenerUsuario())) return { lugares: [], sinConexion: false };
  return buscarEnMapa(String(texto ?? ''));
}

const CAMPOS: (keyof DatosEvento)[] = [
  'titulo', 'descripcion', 'modalidad', 'fecha', 'hora', 'duracionMin', 'minimo', 'maximo', 'lugarId', 'puntoEncuentro', 'enlace', 'haceFalta', 'proposito', 'costo',
];

function leerEvento(formulario: FormData): DatosEvento {
  return Object.fromEntries(CAMPOS.map((c) => [c, String(formulario.get(c) ?? '')])) as DatosEvento;
}

export async function crearEventoAccion(_previo: EstadoCrearEvento, formulario: FormData): Promise<EstadoCrearEvento> {
  const { perfil } = await exigirPerfil();
  const datos = prepararEvento(leerEvento(formulario));
  const comunidad = await obtenerComunidad(String(formulario.get('slug') ?? ''));
  if (!comunidad || !nacio(comunidad)) {
    return { errores: {}, datos, general: 'Las ganas se abren en comunidades que ya nacieron.' };
  }

  const pideProposito = datos.modalidad === 'presencial' && !(await tienePresencialAprobado(perfil.id));
  // Un lugar nuevo del mapa: se propone recién cuando todo lo demás está bien.
  const lugarDelMapa = datos.modalidad === 'presencial' && !esIdValido(datos.lugarId) ? leerLugarDelMapa(formulario) : null;
  const errores = validarEvento(datos, { pideProposito, lugarDelMapa: lugarDelMapa !== null });
  if (Object.keys(errores).length > 0) return { errores, datos, lugarDelMapa: lugarDelMapa ?? undefined };

  // Antes de publicar: si ya hay unas ganas así en la comunidad, se ofrece sumarse (una sola vez).
  if (formulario.get('armarIgual') !== 'si') {
    const parecidas = await buscarParecidas(comunidad.id, perfil.id, datos);
    if (parecidas.length > 0) return { errores: {}, datos, lugarDelMapa: lugarDelMapa ?? undefined, parecidas };
  }

  if (lugarDelMapa) {
    const propuesto = await proponerLugar(lugarDelMapa);
    if ('error' in propuesto) return { errores: { lugarId: propuesto.error }, datos };
    datos.lugarId = propuesto.id;
  }

  let id: string;
  try {
    const vieneDe = String(formulario.get('vieneDe') ?? '');
    id = await crearEvento(comunidad.id, datos, esIdValido(vieneDe) ? vieneDe : null);
  } catch {
    return { errores: {}, datos, general: 'No se pudieron publicar las ganas. ¿Seguís en la comunidad? Probá otra vez.' };
  }
  // Quien organiza va. Si el evento espera revisión, la base no deja apuntarse todavía: la base lo apunta al aprobarse.
  await inscribirme(id);
  // "Hay mesa": la mesa queda tomada por estas ganas. Si alguien la tomó primero, las ganas siguen igual.
  const hueco = String(formulario.get('hueco') ?? '');
  if (esIdValido(hueco)) await tomarHueco(hueco, id);
  // "¿Qué día les queda?": las ganas quedan atadas a su votación y la base les avisa a quienes votaron ese día.
  const votacion = String(formulario.get('votacion') ?? '');
  if (esIdValido(votacion)) await ligarVotacion(votacion, id);
  redirect(`/eventos/${id}`);
}

async function buscarParecidas(comunidadId: string, perfilId: string, d: DatosEvento): Promise<GanasParecida[]> {
  const fecha = aFechaGuatemala(d.fecha, d.hora);
  if (!fecha) return [];
  const [candidatas, lugares] = await Promise.all([ganasDeLaComunidadSinMi(comunidadId, perfilId), lugaresActivos()]);
  return ganasParecidas(candidatas, comunidadId, fecha).map((e) => {
    const lugar = lugares.find((l) => l.id === e.lugarId);
    return {
      id: e.id, titulo: e.titulo, cuando: fechaCorta(e.iniciaEn), faltan: faltanParaDespegar(e),
      donde: e.modalidad === 'virtual' ? 'Virtual' : lugar ? (lugar.zona ? `${lugar.nombre} · ${lugar.zona}` : lugar.nombre) : 'Lugar por confirmar',
    };
  });
}

/**
 * "Sumarme" desde la tarjeta "Ya hay unas ganas así": el mismo "Yo también" y a esas ganas.
 * El id va atado a la acción (.bind): Next le cambia el nombre al botón que lleva su propia acción.
 */
export async function sumarmeAParecidaAccion(id: string): Promise<void> {
  await exigirPerfil();
  if (!esIdValido(id)) throw new Error('Ganas inválidas.');
  await inscribirme(id);
  redirect(`/eventos/${id}`);
}

function idDelFormulario(formulario: FormData): string {
  const id = String(formulario.get('eventoId') ?? '');
  if (!esIdValido(id)) throw new Error('Ganas inválidas.');
  return id;
}

export type EstadoVoy = { error?: string };

export async function voyAccion(formulario: FormData): Promise<EstadoVoy> {
  await exigirPerfil();
  const de = formulario.get('de');
  const error = await inscribirme(idDelFormulario(formulario), codigoInvitacionValido(de) ? de : null);
  if (error) return { error };
  await borrarDestino();
  refresh();
  return {};
}

export async function yaNoVoyAccion(formulario: FormData): Promise<void> {
  const { perfil } = await exigirPerfil();
  await cancelarInscripcion(idDelFormulario(formulario), perfil.id);
  refresh();
}

export type EstadoLlegada = { error?: string };

export async function yaLlegueAccion(_previo: EstadoLlegada, formulario: FormData): Promise<EstadoLlegada> {
  await exigirPerfil();
  const error = await marcarLlegada(idDelFormulario(formulario), formulario.get('verificada') === 'si');
  if (error) return { error };
  refresh();
  return {};
}

export type EstadoPunto = { error?: string; guardado?: boolean };

/** Quien organiza pone o cambia el punto de encuentro. La base revisa que sea quien organiza. */
export async function guardarPuntoAccion(_previo: EstadoPunto, formulario: FormData): Promise<EstadoPunto> {
  await exigirPerfil();
  const texto = String(formulario.get('puntoEncuentro') ?? '');
  const error = validarPuntoEncuentro(texto);
  if (error) return { error };
  try {
    await guardarPuntoDeEncuentro(idDelFormulario(formulario), prepararPuntoEncuentro(texto));
  } catch {
    return { error: 'No se pudo guardar. Probá otra vez.' };
  }
  refresh();
  return { guardado: true };
}

export type EstadoHaceFalta = { error?: string; guardado?: boolean };

/** Quien organiza pone, cambia o quita lo que hace falta (si cambia, nadie lo lleva todavía). La base revisa que organice. */
export async function guardarHaceFaltaAccion(_previo: EstadoHaceFalta, formulario: FormData): Promise<EstadoHaceFalta> {
  await exigirPerfil();
  const texto = String(formulario.get('haceFalta') ?? '');
  const error = errorEnLoQueHaceFalta(texto);
  if (error) return { error };
  try {
    await guardarLoQueHaceFalta(idDelFormulario(formulario), prepararLoQueHaceFalta(texto));
  } catch {
    return { error: 'No se pudo guardar. Probá otra vez.' };
  }
  refresh();
  return { guardado: true };
}

/** "Yo lo llevo" / "Ya no lo llevo": quien va toma o suelta la cosa. La base revisa que vaya y que sea una sola persona. */
export async function yoLoLlevoAccion(_previo: EstadoHaceFalta, formulario: FormData): Promise<EstadoHaceFalta> {
  await exigirPerfil();
  const eventoId = idDelFormulario(formulario);
  try {
    if (formulario.get('soltar') === 'si') await soltarLoQueHaceFalta(eventoId);
    else {
      const error = await llevarLoQueHaceFalta(eventoId);
      if (error) return { error };
    }
  } catch {
    return { error: 'No se pudo. Probá otra vez.' };
  }
  refresh();
  return {};
}

export type EstadoEditarGanas = { errores?: ErroresQueYDeQue; general?: string; guardado?: boolean };

/** Quien organiza cambia el nombre y la descripción. Fecha, lugar y mínimo no se tocan aquí. */
export async function editarGanasAccion(_previo: EstadoEditarGanas, formulario: FormData): Promise<EstadoEditarGanas> {
  await exigirPerfil();
  const datos = { titulo: String(formulario.get('titulo') ?? ''), descripcion: String(formulario.get('descripcion') ?? '') };
  const errores = validarQueYDeQue(datos);
  if (Object.keys(errores).length > 0) return { errores };
  try {
    if (!(await editarQueYDeQue(idDelFormulario(formulario), prepararQueYDeQue(datos)))) {
      return { general: 'Solo quien organiza puede editar estas ganas.' };
    }
  } catch {
    return { general: 'No se pudo guardar. Probá otra vez.' };
  }
  refresh();
  return { guardado: true };
}

export type EstadoSeguisYendo = { error?: string };

/**
 * "¿Seguís yendo?": "Sí, voy" confirma y se queda donde está; "No puedo" libera el lugar
 * y lleva a las ganas con un gracias (avisar a tiempo es lo bueno, sin castigo).
 */
export async function seguisYendoAccion(_previo: EstadoSeguisYendo, formulario: FormData): Promise<EstadoSeguisYendo> {
  const { perfil } = await exigirPerfil();
  const id = idDelFormulario(formulario);
  const respuesta = formulario.get('respuesta');
  if (respuesta === 'no') {
    await cancelarInscripcion(id, perfil.id);
    redirect(`/eventos/${id}?avisaste=1`);
  }
  if (respuesta !== 'si') return { error: 'No entendimos tu respuesta.' };
  const error = await confirmarAsistencia(id);
  if (error) return { error };
  refresh();
  return {};
}

export type EstadoEnCaminoAccion = { error?: string };

/** "Voy en camino" / "Llego un poco tarde" / "No encuentro el lugar": un toque, el último gana. */
export async function enCaminoAccion(_previo: EstadoEnCaminoAccion, formulario: FormData): Promise<EstadoEnCaminoAccion> {
  await exigirPerfil();
  const estado = formulario.get('estado');
  if (!esEstadoEnCamino(estado)) return { error: 'No entendimos tu aviso.' };
  const error = await avisarEnCamino(idDelFormulario(formulario), estado);
  if (error) return { error };
  refresh();
  return {};
}

export type EstadoMeQuieroIr = { error?: string };

/** "Me voy, todo bien": guarda la salida temprana en privado (nadie del grupo se entera). */
export async function meQuieroIrAccion(_previo: EstadoMeQuieroIr, formulario: FormData): Promise<EstadoMeQuieroIr> {
  await exigirPerfil();
  const error = await salirTemprano(idDelFormulario(formulario));
  if (error) return { error };
  refresh();
  return {};
}

export type EstadoCancelar = { error?: string };

/** "Ya no se puede hacer": cancela unas ganas y les avisa a quienes iban. La base revisa quién puede y con qué motivo. */
export async function cancelarGanasAccion(_previo: EstadoCancelar, formulario: FormData): Promise<EstadoCancelar> {
  await exigirPerfil();
  const motivo = formulario.get('motivo');
  if (!esMotivoDeCancelacion(motivo)) return { error: 'Elegí qué pasó.' };
  const error = await cancelarGanas(idDelFormulario(formulario), motivo);
  if (error) return { error };
  refresh();
  return {};
}

export type EstadoRepetir = { error?: string };

export async function repetirAccion(_previo: EstadoRepetir, formulario: FormData): Promise<EstadoRepetir> {
  await exigirPerfil();
  const quiere = formulario.get('quiere');
  if (quiere !== 'si' && quiere !== 'no') return { error: 'No entendimos tu respuesta.' };
  const error = await votarRepetir(idDelFormulario(formulario), quiere === 'si');
  if (error) return { error };
  refresh();
  return {};
}

export type EstadoRitmo = { error?: string };

const CAMBIOS_DEL_RITMO = { poner: ponerRitmo, saltar: saltarSemanaDelRitmo, pausar: pausarRitmo } as const;

/** Todos los jueves: "Hacerlo cada semana" / retomarlo, "Esta semana no" o pausar. La base revisa quién y cuándo. */
export async function ritmoAccion(_previo: EstadoRitmo, formulario: FormData): Promise<EstadoRitmo> {
  await exigirPerfil();
  const que = String(formulario.get('que') ?? '');
  if (!Object.hasOwn(CAMBIOS_DEL_RITMO, que)) return { error: 'No entendimos qué querías hacer con el ritmo.' };
  const error = await CAMBIOS_DEL_RITMO[que as keyof typeof CAMBIOS_DEL_RITMO](idDelFormulario(formulario));
  if (error) return { error: 'No se pudo cambiar el ritmo. Probá otra vez en un rato.' };
  refresh();
  return {};
}

export type EstadoAhoraNo = { error?: string };

/** "Ahora no" a armar el próximo: DORA no vuelve a invitar en esa comunidad por 30 días (lo guarda la base). */
export async function ahoraNoOrganizarAccion(_previo: EstadoAhoraNo, formulario: FormData): Promise<EstadoAhoraNo> {
  await exigirPerfil();
  const comunidadId = String(formulario.get('comunidadId') ?? '');
  if (!esIdValido(comunidadId)) return { error: 'No encontramos la comunidad.' };
  try {
    await ocultarInvitacionAOrganizar(comunidadId);
  } catch {
    return { error: 'No se pudo guardar. Probá otra vez.' };
  }
  refresh();
  return {};
}

export type EstadoTodoBien = { error?: string };

/** "¿Todo bien?": privado, solo lo lee el equipo de DORA. La base revisa que ibas y que estás a tiempo. */
export async function todoBienAccion(_previo: EstadoTodoBien, formulario: FormData): Promise<EstadoTodoBien> {
  await exigirPerfil();
  const bien = formulario.get('bien');
  if (bien !== 'si' && bien !== 'no') return { error: 'No entendimos tu respuesta.' };
  const { detalle, error } = prepararDetalleTodoBien(bien === 'no' ? String(formulario.get('detalle') ?? '') : '');
  if (error) return { error };
  const fallo = await decirTodoBien(idDelFormulario(formulario), bien === 'si', detalle);
  if (fallo) return { error: fallo };
  refresh();
  return {};
}

export type EstadoBienvenida = { error?: string };

export async function darBienvenidaAccion(_previo: EstadoBienvenida, formulario: FormData): Promise<EstadoBienvenida> {
  await exigirPerfil();
  const perfilId = String(formulario.get('perfilId') ?? '');
  if (!esIdValido(perfilId)) return { error: 'No entendimos a quién.' };
  const error = await darBienvenida(idDelFormulario(formulario), perfilId);
  if (error) return { error };
  refresh();
  return {};
}

/**
 * "Yo también" sin cuenta: guarda adónde volver (estas ganas, con el código de quien invitó)
 * y lleva a entrar. Después de entrar (y de llenar el perfil si es nueva), vuelve aquí con "¿Te sumás?" arriba.
 */
export async function sumarmeSinCuentaAccion(formulario: FormData): Promise<void> {
  const id = String(formulario.get('eventoId') ?? '');
  const de = formulario.get('de');
  const destino = destinoParaSumarme(id, codigoInvitacionValido(de) ? String(de) : null);
  if (esIdValido(id)) await guardarDestino(destino);
  redirect(entrarPara(destino));
}

export type EstadoSena = { error?: string; guardada?: boolean };

/** Mi seña para encontrarme con el grupo (sin números de teléfono). */
export async function guardarSenaAccion(_previo: EstadoSena, formulario: FormData): Promise<EstadoSena> {
  await exigirPerfil();
  const texto = String(formulario.get('sena') ?? '');
  const error = validarSena(texto);
  if (error) return { error };
  try {
    await guardarSena(idDelFormulario(formulario), ocultarNumeros(texto.replace(/\s+/g, ' ').trim()));
  } catch {
    return { error: 'No se pudo guardar. ¿Seguís apuntado?' };
  }
  refresh();
  return { guardada: true };
}

export type EstadoRecuerdo = { error?: string; subida?: boolean };

/** Sube una foto de Recuerdos (ya comprimida en el teléfono). La base revisa que haya llegado, la ventana de 7 días y el tope de 3. */
export async function subirRecuerdoAccion(_previo: EstadoRecuerdo, formulario: FormData): Promise<EstadoRecuerdo> {
  const { perfil } = await exigirPerfil();
  const eventoId = idDelFormulario(formulario);
  const foto = formulario.get('foto');
  if (!(foto instanceof Blob) || foto.size === 0) return { error: 'Elegí una foto.' };
  if (!esTipoDeFoto(foto.type)) return { error: 'Esa foto no se pudo preparar. Probá con otra.' };
  if (foto.size > BYTES_MAXIMOS_RECUERDO) return { error: 'La foto pesa más de 1 MB. Probá con otra.' };
  try {
    await subirRecuerdo(eventoId, perfil.id, foto, foto.type);
  } catch {
    return { error: 'No se pudo subir. Puede que ya hayas subido 3 o que ya pasaron los 7 días.' };
  }
  refresh();
  return { subida: true };
}

/** Reporta una foto de Recuerdos. Nadie ve quién reportó, salvo el equipo de DORA. */
export async function reportarRecuerdoAccion(_previo: EstadoReportar, formulario: FormData): Promise<EstadoReportar> {
  await exigirPerfil();
  const id = String(formulario.get('objetoId') ?? '');
  const motivo = motivoDeReporte(formulario.get('motivo'));
  if (!esIdValido(id)) return { error: 'No entendimos qué reportar.' };
  if (!motivo) return { error: 'Elegí por qué.' };
  try {
    await reportarRecuerdo(id, motivo);
  } catch (e) {
    return { error: mensajeDeTopePorHora(e) ?? 'No se pudo mandar. Probá otra vez en un momento.' };
  }
  return { enviado: true };
}

/**
 * "Avisar a alguien de confianza" (s66-2): crea el enlace de "Seguí mi encuentro" y abre el mismo WhatsApp de
 * siempre con "Seguí cómo voy acá: <enlace>" al final. Si la base no deja crearlo, abre el WhatsApp sin la línea.
 */
export async function avisarConfianzaAccion(formulario: FormData): Promise<void> {
  await exigirPerfil();
  const enlace = String(formulario.get('enlace') ?? '');
  const codigo = await crearSeguimiento(idDelFormulario(formulario));
  const sigo = codigo ? await direccionPublica(rutaDeSeguimiento(codigo)) : null;
  const destino = whatsAppConSeguimiento(enlace, sigo);
  if (!destino) return;
  redirect(destino);
}

export type EstadoDejarDeCompartir = { listo?: boolean; error?: string };

/** "Dejar de compartir": el enlace que se mandó ya no muestra nada. */
export async function dejarDeCompartirAccion(_previo: EstadoDejarDeCompartir, formulario: FormData): Promise<EstadoDejarDeCompartir> {
  await exigirPerfil();
  const error = await dejarDeCompartir(idDelFormulario(formulario));
  if (error) return { error };
  refresh();
  return { listo: true };
}

/**
 * "Avisale al lugar" (s25-2): crea el enlace de un solo encuentro para el lugar y abre WhatsApp con el mensaje de
 * siempre más "Para confirmar con un toque: <enlace>". Si la base no deja crearlo, abre el mensaje sin el enlace.
 */
export async function avisarAlLugarAccion(formulario: FormData): Promise<void> {
  await exigirPerfil();
  const texto = String(formulario.get('texto') ?? '').trim();
  if (!texto) return;
  const codigo = await crearAvisoLugar(idDelFormulario(formulario));
  const enlace = codigo ? await direccionPublica(rutaDelLugar(codigo)) : null;
  redirect(enlaceWhatsApp(textoConEnlaceDelLugar(texto, enlace)));
}

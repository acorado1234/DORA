'use client';
/**
 * BOTONES DE EVENTO: "Yo también" (cambia al toque; si la base no deja, vuelve y dice por qué),
 * "Ya no voy", "Ya llegué" (cerca de la hora) y compartir por WhatsApp. WhatsApp es el altavoz; el evento vive en DORA.
 */
import { startTransition, useActionState, useOptimistic, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { voyAccion, yaLlegueAccion, yaNoVoyAccion, type EstadoLlegada } from '@/app/(con-sesion)/eventos/acciones';
import { enlaceWhatsApp } from '@/dominio/enlaces';
import { contadorAlSumarte } from '@/dominio/eventos';
import { estaCercaDelLugar } from '@/dominio/llegadas';
import ui from '@/componentes/ui/ui.module.css';

/**
 * "Yo también", con toque inmediato: el botón dice "Te sumaste" y el contador cuenta a quien tocó
 * antes de que responda el servidor. El servidor manda: si no deja (cerró, sin cupo…), vuelve atrás
 * y dice por qué. El contador va solo donde no hay tarjeta que ya lo diga. Si llegó por un enlace de invitación, lleva su código para que quede quién invitó.
 */
/** "Yo también" (o "Yo voy" cuando se liberó un lugar en unas ganas ya armadas). */
export function BotonVoy({ eventoId, codigoInvitacion, contador, texto = 'Yo también' }: {
  eventoId: string; codigoInvitacion?: string | null; contador?: { minimo: number; van: number }; texto?: string;
}) {
  const [error, setError] = useState<string>();
  const [sumada, marcarSumada] = useOptimistic(false, () => true);
  const enviar = async (datos: FormData) => {
    marcarSumada(null);
    setError(undefined);
    const respuesta = await voyAccion(datos);
    if (respuesta.error) setError(respuesta.error);
  };
  return (
    <form action={enviar}>
      <input type="hidden" name="eventoId" value={eventoId} />
      {codigoInvitacion && <input type="hidden" name="de" value={codigoInvitacion} />}
      <button type="submit" className={`${ui.boton} ${ui.primario} ${ui.bloque}`} disabled={sumada} data-hecho={sumada || undefined}>
        {sumada ? 'Te sumaste' : texto}
      </button>
      {contador && (
        <p className={ui.nota} aria-live="polite" style={{ textAlign: 'center' }}>{contadorAlSumarte(contador.minimo, contador.van, sumada)}</p>
      )}
      {error && <p className={ui.error} role="alert" style={{ marginTop: 8 }}>{error}</p>}
    </form>
  );
}

const SIN_LLEGADA: EstadoLlegada = {};
const ESPERA_UBICACION_MS = 10_000;

/**
 * Pide la ubicación UNA vez y la compara en el teléfono con la del lugar.
 * Devuelve solo sí/no: la ubicación nunca sale de aquí. Sin permiso, sin respuesta en 10 s
 * o sin coordenadas del lugar, la llegada cuenta igual, sin verificar.
 */
function verificarEnElTelefono(lugar: { latitud: number | null; longitud: number | null } | null): Promise<boolean> {
  return new Promise((listo) => {
    if (!lugar || lugar.latitud === null || lugar.longitud === null || !('geolocation' in navigator)) return listo(false);
    const { latitud, longitud } = lugar;
    const corte = setTimeout(() => listo(false), ESPERA_UBICACION_MS);
    navigator.geolocation.getCurrentPosition(
      (p) => { clearTimeout(corte); listo(estaCercaDelLugar(p.coords.latitude, p.coords.longitude, latitud, longitud)); },
      () => { clearTimeout(corte); listo(false); },
      { enableHighAccuracy: true, timeout: ESPERA_UBICACION_MS - 500, maximumAge: 60_000 },
    );
  });
}

export function BotonYaLlegue({ eventoId, lugar }: {
  eventoId: string; lugar: { latitud: number | null; longitud: number | null } | null;
}) {
  const [{ error }, accion, enviando] = useActionState(yaLlegueAccion, SIN_LLEGADA);
  const [ubicando, setUbicando] = useState(false);
  const marcar = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setUbicando(true);
    const verificada = await verificarEnElTelefono(lugar);
    setUbicando(false);
    const datos = new FormData();
    datos.set('eventoId', eventoId);
    datos.set('verificada', verificada ? 'si' : 'no');
    startTransition(() => accion(datos));
  };
  return (
    <form onSubmit={marcar}>
      <button type="submit" className={`${ui.boton} ${ui.primario} ${ui.bloque}`} disabled={enviando || ubicando}>
        {ubicando || enviando ? 'Marcando…' : 'Ya llegué'}
      </button>
      {error && <p className={ui.error} role="alert" style={{ marginTop: 8 }}>{error}</p>}
    </form>
  );
}

function BotonEnvio({ texto, cargando }: { texto: string; cargando: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`${ui.boton} ${ui.suave} ${ui.bloque}`} disabled={pending}>
      {pending ? cargando : texto}
    </button>
  );
}

export function BotonYaNoVoy({ eventoId }: { eventoId: string }) {
  return (
    <form action={yaNoVoyAccion}>
      <input type="hidden" name="eventoId" value={eventoId} />
      <BotonEnvio texto="Ya no voy" cargando="Liberando el lugar…" />
    </form>
  );
}

export function BotonCompartir({ texto }: { texto: string }) {
  return (
    <a className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={enlaceWhatsApp(texto)}
      target="_blank" rel="noopener noreferrer">
      Compartir por WhatsApp
    </a>
  );
}

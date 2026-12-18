'use client';
/**
 * AVISAME CUANDO SE ARME (s24-2): renglón discreto en la página de unas ganas, para quien ya dijo "Yo también".
 * Qué se ofrece lo decide dominio/te-avisamos.ts (queOfrecerDeAviso). En iPhone sin instalar no hay avisos:
 * se invita a instalar. "Ahora no" lo esconde el resto del día en este teléfono; sin almacenamiento, solo en esta visita.
 * Sin la clave pública de Adrián (NEXT_PUBLIC_VAPID_PUBLIC_KEY, ítem ad08) no aparece y nada se rompe.
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { escucharAlmacenamiento, guardar, leerGuardado } from '@/componentes/ui/almacenamiento';
import { abreInstalada } from '@/componentes/instalable/abreInstalada';
import { esIphone } from '@/dominio/instalable';
import { esLaMismaClave } from '@/dominio/claves-aviso';
import { queOfrecerDeAviso, seOcultoHoy } from '@/dominio/te-avisamos';
import { activarAvisos } from '@/app/(con-sesion)/te-avisamos/acciones';
import ui from '@/componentes/ui/ui.module.css';
import estilos from '@/componentes/instalable/instalable.module.css';

const CLAVE_PUBLICA = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '';
const CLAVE_OCULTO = 'dora:avisame-oculto';
const NO_SE_PUDO = 'No se pudo activar. Revisá que DORA tenga permiso de avisos en el teléfono.';

const leerOculto = () => leerGuardado(CLAVE_OCULTO);
const sinCambios = () => () => {};

function soportaAvisos(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

function permisoActual(): NotificationPermission {
  return 'Notification' in window ? Notification.permission : 'default';
}

/** true si este teléfono ya tiene una suscripción que sirve: si Adrián cambió las claves, la vieja ya no recibe nada. */
async function estaSuscrito(): Promise<boolean> {
  if (!soportaAvisos()) return false;
  const registro = await navigator.serviceWorker.getRegistration();
  const suscripcion = await registro?.pushManager.getSubscription();
  return Boolean(suscripcion && esLaMismaClave(suscripcion.options.applicationServerKey, CLAVE_PUBLICA));
}

/** Pide el permiso, suscribe el teléfono y lo guarda en la base. Si la base no lo guarda, se deshace. */
async function suscribir(): Promise<string | null> {
  try {
    const registro = await navigator.serviceWorker.ready;
    await (await registro.pushManager.getSubscription())?.unsubscribe();
    const suscripcion = await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: CLAVE_PUBLICA });
    const { endpoint, keys } = suscripcion.toJSON();
    const resultado = await activarAvisos({ endpoint: endpoint ?? '', p256dh: keys?.p256dh ?? '', auth: keys?.auth ?? '' });
    if (resultado.ok) return null;
    await suscripcion.unsubscribe();
    return resultado.mensaje;
  } catch {
    return NO_SE_PUDO;
  }
}

export function AvisameCuandoSeArme() {
  const enNavegador = useSyncExternalStore(sinCambios, () => true, () => false);
  const oculto = useSyncExternalStore(escucharAlmacenamiento, leerOculto, () => null);
  const [yaSuscrita, setYaSuscrita] = useState<boolean | null>(null);
  const [cerrado, setCerrado] = useState(false);
  const [activando, setActivando] = useState(false);
  const [listo, setListo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!CLAVE_PUBLICA) return;
    estaSuscrito().then(setYaSuscrita, () => setYaSuscrita(false));
  }, []);

  if (listo) return <p className={ui.nota} role="status">Listo: te avisamos cuando se arme.</p>;
  if (!enNavegador || cerrado || yaSuscrita === null) return null;
  const oferta = queOfrecerDeAviso({
    hayClave: CLAVE_PUBLICA !== '', soportaAvisos: soportaAvisos(), esIphone: esIphone(navigator.userAgent),
    instalada: abreInstalada(), permiso: permisoActual(), yaSuscrita, ocultoHoy: seOcultoHoy(oculto, new Date()),
  });
  if (!oferta) return null;

  const ahoraNo = () => {
    guardar(CLAVE_OCULTO, new Date().toISOString());
    setCerrado(true);
  };
  const avisame = async () => {
    setActivando(true);
    setError(null);
    const mensaje = await suscribir();
    setActivando(false);
    if (mensaje) setError(mensaje);
    else setListo(true);
  };

  return (
    <section className={`${ui.tarjeta} ${estilos.invitacion}`} aria-label="Te avisamos" data-aviso={oferta}>
      {oferta === 'avisar' ? (
        <p><b>¿Te avisamos al teléfono cuando se arme?</b></p>
      ) : (
        <p>
          <b>Instalá DORA y te avisamos cuando se arme.</b>
          <span className={ui.nota}> En Safari: Compartir → «Agregar a inicio».</span>
        </p>
      )}
      {error && <p className={ui.nota} role="alert">{error}</p>}
      <div className={estilos.botones}>
        {oferta === 'avisar' && (
          <button type="button" className={`${ui.boton} ${ui.primario}`} onClick={avisame} disabled={activando}>
            {activando ? 'Activando…' : 'Avisame cuando se arme'}
          </button>
        )}
        <button type="button" className={`${ui.boton} ${ui.suave}`} onClick={ahoraNo}>Ahora no</button>
      </div>
    </section>
  );
}

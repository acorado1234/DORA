'use client';
/**
 * INVITAR A INSTALAR: tarjeta discreta en Mi semana (nunca una ventana encima) para poner DORA en la
 * pantalla de inicio. Cuándo sale lo decide dominio/instalable.ts. Android/Chrome: botón "Instalar".
 * Safari en iPhone: "Cómo" abre 3 pasos con dibujos propios. iPhone en otro navegador: abrirla en Safari.
 * "Ahora no" la oculta 14 días en este teléfono; si no se puede guardar, solo en esta visita.
 */
import { useState, useSyncExternalStore } from 'react';
import { formaDeInstalar, leerFechaOculta, tocaInvitarAInstalar } from '@/dominio/instalable';
import { hayOfertaDeInstalar, instalarConOferta, suscribirOferta } from './ofertaDeInstalar';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './instalable.module.css';

const CLAVE_OCULTA = 'dora:instalar-oculta';

function leerOculta(): string | null {
  try {
    return window.localStorage.getItem(CLAVE_OCULTA);
  } catch {
    return null;
  }
}

function escucharAlmacenamiento(avisar: () => void) {
  window.addEventListener('storage', avisar);
  return () => window.removeEventListener('storage', avisar);
}

const sinCambios = () => () => {};

/** Ya se abre desde el ícono: pantalla completa (Android) o navigator.standalone (iPhone). */
function abreInstalada(): boolean {
  const iphone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iphone || window.matchMedia('(display-mode: standalone)').matches;
}

function DibujoCompartir() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <path d="M14 16h-3v17h18V16h-3" />
      <path d="M20 24V6M14 12l6-6 6 6" />
    </svg>
  );
}

function DibujoAgregar() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <rect x="8" y="8" width="24" height="24" rx="6" />
      <path d="M20 14v12M14 20h12" />
    </svg>
  );
}

function PasosIphone() {
  return (
    <ol className={estilos.pasos} aria-label="Cómo instalar DORA en iPhone">
      <li><DibujoCompartir /><span><b>1.</b> Tocá Compartir, abajo en Safari.</span></li>
      <li><DibujoAgregar /><span><b>2.</b> Elegí «Agregar a inicio».</span></li>
      {/* eslint-disable-next-line @next/next/no-img-element -- ícono fijo de marca/app, ya en el tamaño justo */}
      <li><img src="/marca/app/icono-192.png" alt="" width={40} height={40} /><span><b>3.</b> Abrí DORA desde el ícono.</span></li>
    </ol>
  );
}

export function InvitarAInstalar({ yaHizoAlgo }: { yaHizoAlgo: boolean }) {
  const enNavegador = useSyncExternalStore(sinCambios, () => true, () => false);
  const hayOferta = useSyncExternalStore(suscribirOferta, hayOfertaDeInstalar, () => false);
  const oculta = useSyncExternalStore(escucharAlmacenamiento, leerOculta, () => null);
  const [cerrada, setCerrada] = useState(false);
  const [verPasos, setVerPasos] = useState(false);

  if (!enNavegador || cerrada) return null;
  const forma = formaDeInstalar(navigator.userAgent, hayOferta);
  const toca = tocaInvitarAInstalar({ instalada: abreInstalada(), ultimaVezOculta: leerFechaOculta(oculta), ahora: new Date(), yaHizoAlgo });
  if (!forma || !toca) return null;

  const ahoraNo = () => {
    try {
      window.localStorage.setItem(CLAVE_OCULTA, new Date().toISOString());
    } catch {
      // sin almacenamiento: se oculta solo en esta visita
    }
    setCerrada(true);
  };
  const instalar = async () => {
    if (await instalarConOferta()) setCerrada(true);
  };

  return (
    <section className={`${ui.tarjeta} ${estilos.invitacion}`} aria-label="Instalar DORA" data-instalar={forma}>
      <div className={estilos.cabeza}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ícono fijo de marca/app */}
        <img src="/marca/app/icono-192.png" alt="" width={44} height={44} />
        <div>
          <b>DORA en la pantalla de inicio, como una app.</b>
          <span className={ui.nota}>Se abre de un toque y a pantalla completa.</span>
        </div>
      </div>
      {forma === 'abrir-en-safari' && <p className={ui.nota}>Abrí DORA en Safari para instalarla.</p>}
      {verPasos && <PasosIphone />}
      <div className={estilos.botones}>
        {forma === 'boton' && <button type="button" className={`${ui.boton} ${ui.primario}`} onClick={instalar}>Instalar</button>}
        {forma === 'pasos-iphone' && !verPasos && (
          <button type="button" className={`${ui.boton} ${ui.primario}`} onClick={() => setVerPasos(true)}>Cómo</button>
        )}
        <button type="button" className={`${ui.boton} ${ui.suave}`} onClick={ahoraNo}>Ahora no</button>
      </div>
    </section>
  );
}

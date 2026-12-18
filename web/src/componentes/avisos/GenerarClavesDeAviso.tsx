'use client';
/**
 * GENERAR CLAVES DE AVISO (s24-4): crea el par en este navegador y lo muestra una sola vez para pegarlo en Vercel.
 * Al servidor solo va la huella; si no se guarda, las claves no se muestran porque no servirían.
 * Si ya hay claves puestas, avisa qué se rompe y pide confirmar antes de cambiarlas.
 */
import { useState } from 'react';
import { guardarHuellaAccion } from '@/app/(con-sesion)/admin/claves-aviso/acciones';
import { crearClavesDeAviso, huellaDeEnvio, type ClavesDeAviso } from '@/dominio/claves-aviso';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './claves-aviso.module.css';

const NO_SE_PUDO = 'No se pudieron crear las claves. Probá de nuevo.';

function Clave({ nombre, variable, valor }: { nombre: string; variable: string; valor: string }) {
  const [copiada, setCopiada] = useState(false);
  const copiar = () => navigator.clipboard.writeText(valor).then(() => setCopiada(true), () => setCopiada(false));
  return (
    <section className={ui.tarjeta} aria-label={nombre}>
      <p className={ui.etiqueta}>{nombre} · va en Vercel como</p>
      <p className={estilos.variable}>{variable}</p>
      <p className={estilos.clave} data-clave>{valor}</p>
      <button type="button" className={`${ui.boton} ${ui.suave} ${ui.bloque}`} onClick={copiar}>{copiada ? 'Copiada' : 'Copiar'}</button>
    </section>
  );
}

export function GenerarClavesDeAviso({ yaPuestas }: { yaPuestas: boolean }) {
  const [claves, setClaves] = useState<ClavesDeAviso | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [creando, setCreando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generar = async () => {
    setCreando(true);
    setError(null);
    try {
      const nuevas = await crearClavesDeAviso();
      if (await guardarHuellaAccion(await huellaDeEnvio(nuevas.privada))) setClaves(nuevas);
      else setError(NO_SE_PUDO);
    } catch {
      setError(NO_SE_PUDO);
    }
    setCreando(false);
  };

  if (claves) {
    return (
      <>
        <p className={ui.exito} role="status">Listo. Copialas ahora: al salir de esta página no se vuelven a mostrar.</p>
        <Clave nombre="Clave pública" variable="NEXT_PUBLIC_VAPID_PUBLIC_KEY" valor={claves.publica} />
        <Clave nombre="Clave privada" variable="VAPID_PRIVATE_KEY" valor={claves.privada} />
        <p className={ui.nota}>En Vercel: Settings → Environment Variables → las dos en Production. Después, Deployments → el último → Redeploy. No las pegués en ningún chat.</p>
      </>
    );
  }
  const pideConfirmar = yaPuestas && !confirmando;
  return (
    <section className={ui.tarjeta} aria-label="Generar claves">
      <p><b>{yaPuestas ? 'Las dos claves ya están puestas en Vercel.' : 'Todavía faltan las claves en Vercel.'}</b></p>
      <p className={ui.nota}>
        Si ya generaste unas antes, las nuevas las reemplazan: hay que cambiar las dos en Vercel, y los teléfonos que ya recibían avisos tienen que volver a aceptar.
      </p>
      {error && <p className={ui.error} role="alert">{error}</p>}
      <button type="button" className={`${ui.boton} ${pideConfirmar ? ui.suave : ui.primario} ${ui.bloque}`} disabled={creando}
        onClick={pideConfirmar ? () => setConfirmando(true) : generar}>
        {creando ? 'Generando…' : pideConfirmar ? 'Generar de nuevo' : yaPuestas ? 'Sí, cambiar las claves' : 'Generar'}
      </button>
    </section>
  );
}

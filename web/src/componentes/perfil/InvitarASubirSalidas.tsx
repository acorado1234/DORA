'use client';
/**
 * INVITAR A SUBIR SALIDAS (s26-3): tarjeta suave en el perfil propio y en Mi semana para quien tiene 0 salidas.
 * "Subir mis salidas" lleva a la sección Mis salidas del perfil. "Ahora no" la cierra en este teléfono
 * hasta la semana siguiente (de Guatemala). La regla vive en dominio/invitar-salidas.ts. Nunca avisa al teléfono.
 */
import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { escucharAlmacenamiento, guardar, leerGuardado } from '@/componentes/ui/almacenamiento';
import { TEXTOS_INVITAR_SALIDAS as T, debeInvitarASubirSalidas } from '@/dominio/invitar-salidas';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './perfil.module.css';

const sinCambios = () => () => {};

/** Clave por persona: en un teléfono compartido cada quien cierra la suya. */
export const claveInvitacionCerrada = (perfilId: string) => `dora:invitar-salidas-cerrada:${perfilId}`;

export function InvitarASubirSalidas({ perfilId, salidas }: { perfilId: string; salidas: number }) {
  const clave = claveInvitacionCerrada(perfilId);
  const enNavegador = useSyncExternalStore(sinCambios, () => true, () => false);
  const guardada = useSyncExternalStore(escucharAlmacenamiento, () => leerGuardado(clave), () => null);
  const [cerrada, setCerrada] = useState(false);

  if (!enNavegador || cerrada) return null;
  const cerradaEn = guardada ? new Date(guardada) : null;
  const valida = cerradaEn && !Number.isNaN(cerradaEn.getTime()) ? cerradaEn : null;
  if (!debeInvitarASubirSalidas({ salidas, cerradaEn: valida })) return null;

  const ahoraNo = () => {
    guardar(clave, new Date().toISOString());
    setCerrada(true);
  };

  return (
    <section className={`${ui.tarjeta} ${estilos.invitarSalidas}`} aria-label="Subí lo que ya hiciste">
      <b>{T.tarjetaTitulo}</b>
      <span className={ui.nota}>{T.pasoDetalle}</span>
      <div className={estilos.invitarBotones}>
        <Link href="/perfil#salidas-titulo" className={`${ui.boton} ${ui.primario}`}>{T.tarjetaBoton}</Link>
        <button type="button" className={`${ui.boton} ${ui.suave}`} onClick={ahoraNo}>{T.tarjetaCerrar}</button>
      </div>
    </section>
  );
}

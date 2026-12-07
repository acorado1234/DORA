'use client';
/**
 * BLOQUEAR (perfil de otra persona, s46-2): "Bloquear" discreto al final; al tocarlo, una frase que dice
 * qué pasa y dos botones: "Sí, bloquear" y "Cancelar". La otra persona no se entera.
 */
import { useState, useTransition } from 'react';
import { bloquearPersona } from '@/app/(con-sesion)/personas/[id]/acciones';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './perfil.module.css';

export function Bloquear({ personaId, nombre }: { personaId: string; nombre: string }) {
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, empezar] = useTransition();
  if (!confirmando) {
    return <button type="button" className={estilos.borrarCuenta} onClick={() => setConfirmando(true)}>Bloquear a {nombre}</button>;
  }
  return (
    <section className={ui.tarjeta} aria-label={`Bloquear a ${nombre}`}>
      <p className={estilos.fraseBloquear}>No vas a ver lo suyo y no va a ver lo tuyo. No se entera.</p>
      <div className={estilos.botonesBloquear}>
        <button type="button" className={`${ui.boton} ${ui.peligroso}`} disabled={enviando}
          onClick={() => empezar(() => bloquearPersona(personaId))}>
          {enviando ? 'Bloqueando…' : 'Sí, bloquear'}
        </button>
        <button type="button" className={`${ui.boton} ${ui.suave}`} onClick={() => setConfirmando(false)}>Cancelar</button>
      </div>
    </section>
  );
}

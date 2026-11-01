'use client';
/**
 * OCULTAR DEL MURO: quien creó la comunidad oculta una publicación ajena, en dos toques
 * ("Ocultar" → "Sí, ocultar"). Volver a mostrarla lo decide el equipo de DORA.
 */
import { useState } from 'react';
import { useFormStatus } from 'react-dom';
import { ocultarPublicacionAccion } from '@/app/(con-sesion)/comunidades/acciones';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './nacimiento.module.css';

function BotonOcultar() {
  const { pending } = useFormStatus();
  return <button type="submit" className={`${ui.boton} ${ui.primario}`} disabled={pending}>{pending ? 'Ocultando…' : 'Sí, ocultar'}</button>;
}

export function OcultarPublicacion({ publicacionId }: { publicacionId: string }) {
  const [seguro, setSeguro] = useState(false);
  if (!seguro) return <button type="button" className={estilos.reportar} onClick={() => setSeguro(true)}>Ocultar</button>;
  return (
    <form action={ocultarPublicacionAccion.bind(null, publicacionId)} className={estilos.reporte} aria-label="Ocultar publicación">
      <p className={ui.nota}>¿Ocultarla del muro? Quien la escribió la sigue viendo.</p>
      <div className={ui.dos}>
        <button type="button" className={`${ui.boton} ${ui.suave}`} onClick={() => setSeguro(false)}>Cancelar</button>
        <BotonOcultar />
      </div>
    </form>
  );
}

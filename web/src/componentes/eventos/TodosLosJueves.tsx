'use client';
/**
 * TODOS LOS JUEVES: lo ve solo quien organizó, en unas ganas que ya pasaron y salieron bien.
 * - Sin ritmo: "Hacerlo cada semana".
 * - Semanal: "¿Armamos el jueves 17 de diciembre?" con "Sí, armalo" (abre el formulario ya lleno;
 *   nada se publica sin su toque), "Esta semana no" (salta una sin romper el ritmo) y "Pausar".
 * - Pausado (dos semanas sin armarse): el aviso y "Retomar" con un toque.
 */
import Link from 'next/link';
import { useActionState } from 'react';
import { ritmoAccion, type EstadoRitmo } from '@/app/(con-sesion)/eventos/acciones';
import { TEXTOS_RITMO } from '@/dominio/ritmo';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

const INICIAL: EstadoRitmo = {};

export type VistaDelRitmo =
  | { tipo: 'ofrecer' }
  | { tipo: 'semanal'; pregunta: string; enlaceBorrador: string; elegirOtroLugar: boolean }
  | { tipo: 'pausado' };

export function TodosLosJueves({ eventoId, vista }: { eventoId: string; vista: VistaDelRitmo }) {
  const [{ error }, accion, enviando] = useActionState(ritmoAccion, INICIAL);
  const boton = (que: 'poner' | 'saltar' | 'pausar', texto: string, clase: string) => (
    <button type="submit" name="que" value={que} disabled={enviando} className={`${ui.boton} ${clase}`}>{texto}</button>
  );
  return (
    <form action={accion} className={estilos.repetimos} aria-label="Todos los jueves" data-prueba="todos-los-jueves">
      <input type="hidden" name="eventoId" value={eventoId} />
      {vista.tipo === 'ofrecer' && (
        <>
          <p className={estilos.repetimosTitulo}>Salió bien. ¿Lo vuelven costumbre?</p>
          <p className={ui.nota}>Cada semana te dejamos listas las ganas, mismo día, hora y lugar. Vos decidís si se arman.</p>
          {boton('poner', TEXTOS_RITMO.boton, `${ui.primario} ${ui.bloque}`)}
        </>
      )}
      {vista.tipo === 'semanal' && (
        <>
          <p className={estilos.repetimosTitulo}>{vista.pregunta}</p>
          {vista.elegirOtroLugar && <p className={ui.nota}>{TEXTOS_RITMO.otroLugar}</p>}
          <div className={ui.dos}>
            <Link className={`${ui.boton} ${ui.primario}`} href={vista.enlaceBorrador}>{TEXTOS_RITMO.confirmar}</Link>
            {boton('saltar', TEXTOS_RITMO.saltar, ui.suave)}
          </div>
          {boton('pausar', 'Pausar el ritmo', `${ui.suave} ${ui.bloque}`)}
        </>
      )}
      {vista.tipo === 'pausado' && (
        <>
          <p className={ui.nota}>{TEXTOS_RITMO.pausado}</p>
          {boton('poner', 'Retomar el ritmo', `${ui.primario} ${ui.bloque}`)}
        </>
      )}
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}

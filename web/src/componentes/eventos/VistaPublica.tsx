/**
 * VISTA PÚBLICA DE UNAS GANAS: lo que ve alguien sin cuenta que abre un enlace.
 * Qué, qué día, en qué zona, de qué comunidad, cuántos faltan y quién invitó.
 * El lugar exacto, la hora y quiénes van se ven al sumarse (docs/VISION.md).
 */
import { sumarmeSinCuentaAccion } from '@/app/(con-sesion)/eventos/acciones';
import type { VistaPublica } from '@/datos/publico';
import { diaCorto } from '@/dominio/eventos';
import { textoTeInvito } from '@/dominio/invitaciones';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

export function VistaPublicaDeGanas({ eventoId, codigo, vista }: { eventoId: string; codigo: string | null; vista: VistaPublica }) {
  const faltan = Math.max(0, vista.minimo - vista.van);
  const donde = vista.modalidad === 'virtual' ? 'Virtual' : vista.zona ?? 'Lugar público';
  return (
    <section className={`${ui.tarjeta} ${estilos.portada}`}>
      {vista.invita && <p className={estilos.teInvito}>{textoTeInvito(vista.invita)}</p>}
      <p className={ui.eyebrow}>Tengo ganas de…{vista.comunidad ? ` · ${vista.comunidad}` : ''}</p>
      <h1 className={estilos.nombre}>{vista.titulo}</h1>
      <p className={estilos.cuando}>{diaCorto(vista.dia)} · {donde}</p>
      <div className={estilos.barra} role="img" aria-label={`${vista.van} de ${vista.minimo} para que se arme`}>
        <i style={{ width: `${Math.max(Math.min(1, vista.van / vista.minimo) * 100, 4)}%` }} />
      </div>
      <p className={estilos.textoProgreso}>
        <span>{faltan === 0 ? 'Se armó' : faltan === 1 ? 'Falta 1 persona' : `Faltan ${faltan} personas`}</span>
        <span>Se arma con {vista.minimo}</span>
      </p>
      <p className={ui.nota}>El lugar exacto, la hora y quiénes van se ven al sumarte.</p>
      <form action={sumarmeSinCuentaAccion}>
        <input type="hidden" name="eventoId" value={eventoId} />
        {codigo && <input type="hidden" name="de" value={codigo} />}
        <button type="submit" className={`${ui.boton} ${ui.primario} ${ui.bloque}`}>Yo también</button>
      </form>
      <p className={ui.nota} style={{ textAlign: 'center' }}>Para sumarte, entrá con tu cuenta. Es gratis y solo para mayores de 18.</p>
    </section>
  );
}

export function GanasNoDisponibles() {
  return (
    <section className={ui.tarjeta}>
      <p className={ui.titulo}>Estas ganas ya no están abiertas</p>
      <p className={ui.nota}>Puede que ya hayan pasado o que se hayan cancelado. Entrá para ver lo que se está armando cerca.</p>
    </section>
  );
}

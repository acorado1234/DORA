/**
 * VISTA PÚBLICA DE UNAS GANAS: lo que ve alguien sin cuenta que abre un enlace.
 * Qué, qué día, en qué zona, de qué comunidad, cuántos faltan y quién invitó.
 * El lugar exacto, la hora y quiénes van se ven al sumarse (docs/VISION.md).
 */
import Link from 'next/link';
import { sumarmeSinCuentaAccion } from '@/app/(con-sesion)/eventos/acciones';
import type { VistaPublica } from '@/datos/publico';
import { GANAS_NUEVAS } from '@/dominio/acceso';
import { diaCorto, dondeEnVistaPublica, textoFaltanPersonas } from '@/dominio/eventos';
import { textoTeInvito } from '@/dominio/invitaciones';
import { claseDeBarra, portadaDeGanas } from './PiezasEvento';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

export function VistaPublicaDeGanas({ eventoId, codigo, vista }: { eventoId: string; codigo: string | null; vista: VistaPublica }) {
  const portada = portadaDeGanas(vista.area, vista.van < vista.minimo ? 'armandose' : null);
  return (
    <section className={portada.tarjeta} style={portada.estilo}>
      {vista.invita && <p className={estilos.teInvito}>{textoTeInvito(vista.invita)}</p>}
      <p className={ui.eyebrow}>Tengo ganas de…{vista.comunidad ? ` · ${vista.comunidad}` : ''}</p>
      <h1 className={portada.titulo}>{vista.titulo}</h1>
      <p className={estilos.cuando}>{diaCorto(vista.dia)} · {dondeEnVistaPublica(vista)}</p>
      <div className={claseDeBarra(portada.encendida)} role="img" aria-label={`${vista.van} de ${vista.minimo} para que se arme`}>
        <i style={{ width: `${Math.max(Math.min(1, vista.van / vista.minimo) * 100, 4)}%` }} />
      </div>
      <p className={estilos.textoProgreso}>
        <span>{textoFaltanPersonas(vista.minimo, vista.van)}</span>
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

/**
 * Unas ganas que ya pasaron, se cancelaron o no existen: nunca un callejón.
 * No dice NADA del encuentro (ni título, ni lugar, ni hora, ni quiénes): solo lleva a lo siguiente.
 * Sin cuenta, los dos botones pasan por entrar y vuelven a Inicio o al formulario (proxy + destinoSeguro).
 */
export function GanasNoDisponibles() {
  return (
    <section className={ui.tarjeta}>
      <h1 className={ui.titulo}>Estas ganas ya no están abiertas</h1>
      <p className={ui.nota}>Pero hay más armándose cerca, o podés tirar las tuyas.</p>
      <Link href="/inicio" className={`${ui.boton} ${ui.primario} ${ui.bloque}`}>Ver lo que se está armando</Link>
      <Link href={GANAS_NUEVAS} className={`${ui.boton} ${ui.suave} ${ui.bloque}`}>Tengo ganas de algo así</Link>
    </section>
  );
}

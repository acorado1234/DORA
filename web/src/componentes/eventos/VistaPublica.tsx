/**
 * VISTA PÚBLICA DE UNAS GANAS: lo que ve alguien sin cuenta que abre un enlace.
 * Arriba, el contador grande ("Faltan 4" o "¡Se armó!"); luego qué, qué día, en qué zona, de qué comunidad y quién invitó.
 * "Yo también" queda fijo abajo: se ve sin desplazar, también en el navegador de TikTok o Instagram.
 * El lugar exacto, la hora y quiénes van se ven al sumarse (docs/VISION.md).
 * Bajo el día y la zona, "Quién arma esto": en qué se apoya el encuentro (dominio/confianza.ts), nunca quién lo arma.
 * Si ya pasaron, ResultadoDeGanas dice si se armó y cuántos llegaron: solo números.
 */
import Link from 'next/link';
import { sumarmeSinCuentaAccion } from '@/app/(con-sesion)/eventos/acciones';
import type { ConfianzaPublica, ResultadoPublico, VistaPublica } from '@/datos/publico';
import { GANAS_NUEVAS } from '@/dominio/acceso';
import { lineasDeConfianza } from '@/dominio/confianza';
import { contadorGrande, diaCorto, dondeEnVistaPublica, resultadoGrande } from '@/dominio/eventos';
import { textoTeInvito } from '@/dominio/invitaciones';
import { claseDeBarra, portadaDeGanas } from './PiezasEvento';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

type PropsVistaPublica = { eventoId: string; codigo: string | null; vista: VistaPublica; confianza: ConfianzaPublica | null };

export function VistaPublicaDeGanas({ eventoId, codigo, vista, confianza }: PropsVistaPublica) {
  const portada = portadaDeGanas(vista.area, vista.van < vista.minimo ? 'armandose' : 'armada');
  const contador = contadorGrande(vista.minimo, vista.van);
  return (
    <>
      <section className={portada.tarjeta} style={portada.estilo}>
        {vista.invita && <p className={estilos.teInvito}>{textoTeInvito(vista.invita)}</p>}
        <p className={estilos.contadorGrande}><strong>{contador.grande}</strong> <span>{contador.chico}</span></p>
        <div className={claseDeBarra(portada.encendida)} role="img" aria-label={`${vista.van} de ${vista.minimo} para que se arme`}>
          <i style={{ width: `${Math.max(Math.min(1, vista.van / vista.minimo) * 100, 4)}%` }} />
        </div>
        <p className={ui.eyebrow}>Tengo ganas de…{vista.comunidad ? ` · ${vista.comunidad}` : ''}</p>
        <h1 className={portada.titulo}>{vista.titulo}</h1>
        <p className={estilos.cuando}>{diaCorto(vista.dia)} · {dondeEnVistaPublica(vista)}</p>
        {confianza && <EnQueSeApoya lineas={lineasDeConfianza({ modalidad: vista.modalidad, ...confianza })} />}
        <p className={ui.nota}>El lugar exacto, la hora y quiénes van se ven al sumarte.</p>
        <p className={ui.nota}>Para sumarte, entrá con tu cuenta. Es gratis y solo para mayores de 18.</p>
      </section>
      <form action={sumarmeSinCuentaAccion} className={estilos.sumarmeFijo}>
        <input type="hidden" name="eventoId" value={eventoId} />
        {codigo && <input type="hidden" name="de" value={codigo} />}
        <button type="submit" className={`${ui.boton} ${ui.primario} ${ui.bloque}`}>Yo también</button>
      </form>
    </>
  );
}

/** "Quién arma esto": hasta 3 hechos que se pueden comprobar. Sin nada que decir, no se pinta. */
function EnQueSeApoya({ lineas }: { lineas: string[] }) {
  if (lineas.length === 0) return null;
  return (
    <ul className={estilos.confianza} aria-label="En qué se apoya este encuentro">
      {lineas.map((linea) => <li key={linea}>{linea}</li>)}
    </ul>
  );
}

/** Unas ganas que ya pasaron, sin cuenta: si se armó, con cuántos, y a dónde seguir. */
export function ResultadoDeGanas({ resultado }: { resultado: ResultadoPublico }) {
  const portada = portadaDeGanas(null, resultado.seArmo ? 'armada' : 'armandose');
  const { grande, chico } = resultadoGrande(resultado);
  return (
    <>
      <section className={portada.tarjeta} style={portada.estilo}>
        <p className={estilos.contadorGrande}><strong>{grande}</strong> <span>{chico}</span></p>
        <h1 className={portada.titulo}>{resultado.titulo}</h1>
        <p className={estilos.cuando}>{diaCorto(resultado.dia)} · {dondeEnVistaPublica(resultado)}</p>
      </section>
      <section className={ui.tarjeta}>
        <p className={ui.nota}>{resultado.seArmo ? '¿Te animás a lo que sigue?' : 'Hay más armándose. Con vos puede que sí.'}</p>
        <SalidasDeGanas verOtras="/se-arma" />
      </section>
    </>
  );
}

/** A dónde seguir desde unas ganas cerradas: ver otras o tirar las propias. */
function SalidasDeGanas({ verOtras }: { verOtras: '/inicio' | '/se-arma' }) {
  return (
    <>
      <Link href={verOtras} className={`${ui.boton} ${ui.primario} ${ui.bloque}`}>Ver lo que se está armando</Link>
      <Link href={GANAS_NUEVAS} className={`${ui.boton} ${ui.suave} ${ui.bloque}`}>Tengo ganas de algo así</Link>
    </>
  );
}

/**
 * Unas ganas que se cancelaron, no existen o no se pueden contar (de estudiantes, en revisión): nunca un callejón.
 * No dice NADA del encuentro (ni título, ni lugar, ni hora, ni quiénes): solo lleva a lo siguiente.
 * Sin cuenta, los dos botones pasan por entrar y vuelven a Inicio o al formulario (proxy + destinoAlEntrar).
 */
export function GanasNoDisponibles() {
  return (
    <section className={ui.tarjeta}>
      <h1 className={ui.titulo}>Estas ganas ya no están abiertas</h1>
      <p className={ui.nota}>Pero hay más armándose cerca, o podés tirar las tuyas.</p>
      <SalidasDeGanas verOtras="/inicio" />
    </section>
  );
}

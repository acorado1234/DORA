/**
 * TU SEGUNDA VEZ (s78-2): en Mi semana, a quien ya fue una vez, hasta 3 ganas donde ya van personas con
 * las que coincidió, solo en cifras ("Van 4 · 2 ya estuvieron contigo"), nunca quiénes. "Yo también" es la
 * misma acción de siempre (cupos, mínimos y revisión no cambian) y la X ("Ahora no") la cierra para esa
 * primera llegada. Qué ganas y cuándo lo deciden la base y dominio/segunda-vez.ts. Sin fotos ni aviso push.
 * Si no toca, no aparece nada. Va dentro del <Suspense> de Mi semana.
 */
import Link from 'next/link';
import { miSegundaVez } from '@/datos/segunda-vez';
import { cuandoEs } from '@/dominio/eventos';
import { textoDeSegundaVez } from '@/dominio/segunda-vez';
import { BotonVoy } from '@/componentes/eventos/BotonesEvento';
import ui from '@/componentes/ui/ui.module.css';
import { CerrarSegundaVez } from './CerrarSegundaVez';
import estilos from './semana.module.css';

export async function TuSegundaVez({ perfilId, ahora }: { perfilId: string; ahora: Date }) {
  const tarjeta = await miSegundaVez(perfilId);
  if (!tarjeta) return null;
  return (
    <section className={ui.tarjeta} aria-label="Tu segunda vez" data-prueba="tu-segunda-vez">
      <div className={estilos.encabezado}>
        <h2 className={ui.titulo}>Tu segunda vez</h2>
        <CerrarSegundaVez clave={tarjeta.clave} />
      </div>
      <p className={ui.nota}>La segunda siempre es más fácil. Estas ganas ya se están armando cerca.</p>
      {tarjeta.ganas.map((g) => (
        <div key={g.eventoId} className={estilos.gana}>
          <p><Link href={`/eventos/${g.eventoId}`}><b>{g.titulo}</b></Link></p>
          <p className={ui.nota}>{cuandoEs(g.iniciaEn, ahora)}{g.lugar ? ` · ${g.lugar}` : ''}</p>
          <p className={ui.nota}>{textoDeSegundaVez(g)}</p>
          <BotonVoy eventoId={g.eventoId} />
        </div>
      ))}
    </section>
  );
}

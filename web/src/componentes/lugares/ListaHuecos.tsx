'use client';
/**
 * LISTA "HAY MESA" (admin): las mesas guardadas que todavía no pasaron, con "Quitar".
 * Quitar la apaga (deja de verse como idea); nunca se borra. Una quitada se ve con menos luz.
 */
import { useActionState } from 'react';
import { quitarHuecoAccion, type EstadoCambiarLugar } from '@/app/(con-sesion)/admin/lugares/acciones';
import type { Hueco } from '@/datos/huecos';
import { fechaCorta } from '@/dominio/eventos';
import { notaDelHueco } from '@/dominio/huecos';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './lugares.module.css';

const INICIAL: EstadoCambiarLugar = {};

function BotonQuitar({ hueco }: { hueco: Hueco }) {
  const [{ error }, accion, enviando] = useActionState(quitarHuecoAccion, INICIAL);
  return (
    <form action={accion} className={estilos.accion}>
      <input type="hidden" name="huecoId" value={hueco.id} />
      <button type="submit" className={`${ui.boton} ${ui.suave}`} disabled={enviando}
        aria-label={`Quitar la mesa en ${hueco.lugar}, ${fechaCorta(hueco.iniciaEn)}`}>
        Quitar
      </button>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}

/** Las mesas más próximas (hasta 30); si hay más lejos, lo dice: aparecen cuando estas pasen. */
export function ListaHuecos({ huecos, hayMas }: { huecos: Hueco[]; hayMas: boolean }) {
  if (huecos.length === 0) return <p className={ui.nota}>Todavía no hay mesas guardadas para los próximos días.</p>;
  return (
    <>
      <ul className={estilos.lista} aria-label="Mesas guardadas">
        {huecos.map((h) => (
          <li key={h.id} className={estilos.fila} data-activo={h.activo}>
            <div className={estilos.info}>
              <b>{h.lugar}</b>
              <span>{fechaCorta(h.iniciaEn)} · {h.cupo} personas</span>
              <span>{notaDelHueco(h.nota)}</span>
              {!h.activo && <span className={estilos.apagado}>Quitada</span>}
            </div>
            {h.activo && <BotonQuitar hueco={h} />}
          </li>
        ))}
      </ul>
      {hayMas && <p className={ui.nota}>Se ven las {huecos.length} mesas más próximas. Las que siguen aparecen cuando estas pasen.</p>}
    </>
  );
}

/** SELECTOR DE ZONA: la lista cerrada de dominio/zonas.ts, nunca una dirección. Lo usan el perfil y "Me gustaría".
 * Su id es propio de cada uno: Next deja escondida la pantalla anterior y los dos pueden estar a la vez en la página. */
import { useId } from 'react';
import { ZONAS } from '@/dominio/zonas';
import ui from '@/componentes/ui/ui.module.css';

export function SelectorZona({ etiqueta, vacio, ayuda, zona = '', obligatorio = false }: {
  etiqueta: string; vacio: string; ayuda: string; zona?: string; obligatorio?: boolean;
}) {
  const id = useId();
  return (
    <div className={ui.campo}>
      <label className={ui.etiqueta} htmlFor={id}>{etiqueta}</label>
      <select className={ui.entrada} id={id} name="zona" defaultValue={zona} required={obligatorio} aria-describedby={`${id}-ayuda`}>
        <option value="">{vacio}</option>
        {ZONAS.map((z) => <option key={z}>{z}</option>)}
      </select>
      <p id={`${id}-ayuda`} className={ui.nota}>{ayuda}</p>
    </div>
  );
}

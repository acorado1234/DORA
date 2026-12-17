/** SELECTOR DE ZONA: la lista cerrada de dominio/zonas.ts, nunca una dirección. Lo usan el perfil y "Me gustaría". */
import { ZONAS } from '@/dominio/zonas';
import ui from '@/componentes/ui/ui.module.css';

export function SelectorZona({ etiqueta, vacio, ayuda, zona = '', obligatorio = false }: {
  etiqueta: string; vacio: string; ayuda: string; zona?: string; obligatorio?: boolean;
}) {
  return (
    <div className={ui.campo}>
      <label className={ui.etiqueta} htmlFor="zona">{etiqueta}</label>
      <select className={ui.entrada} id="zona" name="zona" defaultValue={zona} required={obligatorio} aria-describedby="zona-ayuda">
        <option value="">{vacio}</option>
        {ZONAS.map((z) => <option key={z}>{z}</option>)}
      </select>
      <p id="zona-ayuda" className={ui.nota}>{ayuda}</p>
    </div>
  );
}

/**
 * PROBEMOS OTRO LUGAR (s25-2): cuando el lugar respondió "Hoy no podemos", quien organiza ve hasta 3 lugares públicos
 * del catálogo en la misma zona. Nada se cancela: es un camino, nunca un "no" pelado. Sin lugares en la zona, lo dice.
 */
import type { Lugar } from '@/datos/lugares';
import estilos from './eventos.module.css';
import ui from '../ui/ui.module.css';

export function ProbemosOtroLugar({ lugares }: { lugares: Pick<Lugar, 'id' | 'nombre' | 'direccion'>[] }) {
  return (
    <section className={estilos.avisoConAcciones} aria-label="Probemos otro lugar">
      <p><b>Probemos otro lugar.</b> Las ganas siguen en pie; escribile a otro lugar público de la zona.</p>
      {lugares.length > 0
        ? <ul className={estilos.lista}>{lugares.map((l) => <li key={l.id}>{l.nombre}<small className={ui.nota}> · {l.direccion}</small></li>)}</ul>
        : <p className={ui.nota}>Todavía no hay otros lugares del catálogo en esta zona.</p>}
    </section>
  );
}

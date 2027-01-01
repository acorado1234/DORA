/**
 * TU CIELO (s18-1 parte 2): tus comunidades como estrellas, dentro del perfil propio.
 * Brillan más cuanta más gente llegó esta semana; las líneas unen comunidades con gente en común.
 * Solo nombres de comunidades: nunca personas, fotos ni cifras de nadie. Con 0 o 1 comunidad,
 * "Tus primeras estrellas" y el camino a "Ver comunidades cerca". Colores solo de tokens.css.
 */
import Link from 'next/link';
import { notaDelCielo, textoDelBrillo, type Cielo } from '@/dominio/cielo';
import { EstrellaDelCielo } from './EstrellaDelCielo';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './cielo.module.css';

export function TuCielo({ cielo }: { cielo: Cielo }) {
  const dondeEsta = new Map(cielo.estrellas.map((e) => [e.id, e]));
  return (
    <section className={ui.tarjeta} aria-labelledby="cielo-titulo">
      <p className={ui.eyebrow} id="cielo-titulo">{cielo.titulo}</p>
      {cielo.estrellas.length > 0 && (
        <svg className={estilos.cielo} viewBox="0 0 100 100" role="img" aria-label="Tus comunidades como estrellas">
          {cielo.lineas.map((l) => {
            const a = dondeEsta.get(l.desde)!;
            const b = dondeEsta.get(l.hasta)!;
            return <line key={`${l.desde}-${l.hasta}`} className={estilos.linea} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
          })}
          {cielo.estrellas.map((e) => <EstrellaDelCielo key={e.id} x={e.x} y={e.y} brillo={e.brillo} />)}
        </svg>
      )}
      {cielo.estrellas.length > 0 && (
        <ul className={estilos.nombres}>
          {cielo.estrellas.map((e) => (
            <li key={e.id} className={estilos[e.brillo]}>
              <span className={estilos.marca} aria-hidden="true" />
              <b>{e.nombre}</b> <span className={estilos.estado}>{textoDelBrillo(e.brillo)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className={ui.nota}>
        {notaDelCielo(cielo.pocas)}
      </p>
      {cielo.pocas && <Link className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href="/comunidades">Ver comunidades cerca</Link>}
    </section>
  );
}

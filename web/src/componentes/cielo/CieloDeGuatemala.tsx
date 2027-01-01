/**
 * CIELO DE GUATEMALA (s18-2b): el país como cielo, una estrella por departamento que se movió esta semana.
 * Solo departamentos y cifras (la base ya esconde los de menos de 5): nunca personas ni comunidades, y por nombre, no ranking.
 * Sin departamentos dice "Las primeras estrellas de Guatemala"; siempre termina en "Ver qué se arma cerca".
 */
import Link from 'next/link';
import { estrellasDeGuatemala, textoDelCieloDeGuatemala, type DepartamentoDelCielo } from '@/dominio/cielo';
import ui from '@/componentes/ui/ui.module.css';
import { EstrellaDelCielo } from './EstrellaDelCielo';
import estilos from './cielo.module.css';

export function CieloDeGuatemala({ total, departamentos }: { total: number | null; departamentos: DepartamentoDelCielo[] }) {
  const estrellas = estrellasDeGuatemala(departamentos);
  return (
    <section className={ui.tarjeta} aria-labelledby="cielo-gt-titulo">
      <p className={ui.eyebrow} id="cielo-gt-titulo">{textoDelCieloDeGuatemala(total)}</p>
      <svg className={estilos.cielo} viewBox="0 0 100 100" role="img" aria-label="Guatemala como estrellas, un departamento en cada una">
        {estrellas.length === 0
          ? <EstrellaDelCielo x={50} y={50} brillo="tenue" />
          : estrellas.map((e) => <EstrellaDelCielo key={e.departamento} x={e.x} y={e.y} brillo="viva" />)}
      </svg>
      {estrellas.length > 0 && (
        <ul className={estilos.nombres}>
          {estrellas.map((e) => (
            <li key={e.departamento} className={estilos.viva}>
              <span className={estilos.marca} aria-hidden="true" />
              <b>{e.departamento}</b> <span className={estilos.estado}>{e.texto}</span>
            </li>
          ))}
        </ul>
      )}
      <p className={ui.nota}>
        {estrellas.length > 0
          ? 'Cada estrella es un departamento donde la gente se juntó esta semana, en persona.'
          : 'Cada encuentro que pasa enciende una estrella. La próxima puede ser la tuya.'}
      </p>
      <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href="/se-arma">Ver qué se arma cerca</Link>
    </section>
  );
}

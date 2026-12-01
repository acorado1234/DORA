/**
 * NÚMEROS DEL PERFIL (s17-1): cifras grandes que dan confianza ("Encuentros 15").
 * Solo llegan cifras de 3 o más (dominio/numeros-perfil.ts); sin ninguna, nada.
 * Sin rankings ni comparaciones con otras personas.
 */
import type { CifraDePerfil } from '@/dominio/numeros-perfil';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './perfil.module.css';

export function NumerosDelPerfil({ cifras }: { cifras: CifraDePerfil[] }) {
  if (cifras.length === 0) return null;
  return (
    <section className={ui.tarjeta} aria-labelledby="numeros-titulo">
      <p className={ui.eyebrow} id="numeros-titulo">Lo que has vivido en DORA</p>
      <dl className={estilos.numeros}>
        {cifras.map((c) => (
          <div key={c.etiqueta} className={estilos.numero}>
            <dt>{c.etiqueta}</dt>
            <dd>{c.valor}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

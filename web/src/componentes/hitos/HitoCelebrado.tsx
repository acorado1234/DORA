/**
 * HITO CELEBRADO (s72-1): una línea con luz que celebra un escalón ("Esta comunidad ya movió 25 personas").
 * El texto lo arma dominio/hitos.ts; sin hito, nada. Sin confeti ni arcoíris: solo tokens de marca.
 */
import estilos from './hitos.module.css';

export function HitoCelebrado({ texto, detalle }: { texto: string | null; detalle?: string }) {
  if (!texto) return null;
  return (
    <p className={estilos.hito}>
      <span className={estilos.destello} aria-hidden="true">✦</span>
      <span className={estilos.texto}>
        <b>{texto}</b>
        {detalle && <span className={estilos.detalle}>{detalle}</span>}
      </span>
    </p>
  );
}

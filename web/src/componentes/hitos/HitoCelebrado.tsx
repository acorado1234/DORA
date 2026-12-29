/**
 * HITO CELEBRADO (s72-1): una línea con luz que celebra un escalón ("Esta comunidad ya movió 25 personas").
 * El texto lo arma dominio/hitos.ts; sin hito, nada. Sin confeti ni arcoíris: solo tokens de marca.
 * Con `compartir` (s72-2), un botón "Compartir" abre la hoja del teléfono o WhatsApp con ese mensaje.
 */
import { BotonCompartir } from '@/componentes/compartir/BotonCompartir';
import estilos from './hitos.module.css';

type Props = { texto: string | null; detalle?: string; compartir?: string | null };

export function HitoCelebrado({ texto, detalle, compartir }: Props) {
  if (!texto) return null;
  return (
    <div className={estilos.hito}>
      <span className={estilos.destello} aria-hidden="true">✦</span>
      <p className={estilos.texto}>
        <b>{texto}</b>
        {detalle && <span className={estilos.detalle}>{detalle}</span>}
      </p>
      {compartir && <BotonCompartir texto={compartir} className={estilos.compartir}>Compartir</BotonCompartir>}
    </div>
  );
}

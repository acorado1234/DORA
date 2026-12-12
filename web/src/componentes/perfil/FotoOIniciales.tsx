/**
 * FOTO O INICIALES: el círculo de una cara. Con foto (solo llega con sesión y si las dos personas son 18+), la foto;
 * sin foto, las iniciales (s50-3). Lo usa CarasDePersonas.
 */
import { iniciales } from '@/dominio/perfiles';

export function FotoOIniciales({ nombre, foto }: { nombre: string; foto?: string | null }) {
  return (
    <b aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- enlace firmado de 10 min a un bucket privado: no se optimiza */}
      {foto ? <img src={foto} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" /> : iniciales(nombre)}
    </b>
  );
}

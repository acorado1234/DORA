/**
 * FOTO O INICIALES: el círculo de una cara. Con foto (solo llega con sesión y si las dos personas son 18+), la foto;
 * sin foto, las iniciales. Lo usan CarasDePersonas y el collage de la tarjeta de ganas en "Para vos" (s50-3).
 */
import { iniciales } from '@/dominio/perfiles';

export function FotoOIniciales({ nombre, foto, clase }: { nombre: string; foto?: string | null; clase?: string }) {
  return (
    <b className={clase} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- enlace firmado de 10 min a un bucket privado: no se optimiza */}
      {foto ? <img src={foto} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" /> : iniciales(nombre)}
    </b>
  );
}

/**
 * MARCA: isotipo (monja blanca) + palabra DORA, tal cual la identidad decidida (Ruta A).
 * Los archivos vienen de marca/ en la raíz del repo (scripts/copiar-marca.mjs).
 * Sin lema: "Libera tu potencial" no se usa.
 */
import Image from 'next/image';
import estilos from './marca.module.css';

type Props = { tamano?: 'grande' | 'chica'; conBrillo?: boolean };

export function Marca({ tamano = 'grande', conBrillo = false }: Props) {
  const grande = tamano === 'grande';
  return (
    <div className={grande ? estilos.grande : estilos.chica}>
      {conBrillo && (
        <>
          <span className={estilos.prisma} aria-hidden="true" />
          <span className={estilos.nucleo} aria-hidden="true" />
          <span className={estilos.destello} aria-hidden="true" />
          <span className={`${estilos.destello} ${estilos.horizontal}`} aria-hidden="true" />
        </>
      )}
      <Image
        className={estilos.isotipo}
        src="/marca/isotipo-original.png"
        alt="Monja blanca, símbolo de DORA"
        width={grande ? 104 : 26}
        height={grande ? 116 : 29}
        priority={grande}
      />
      <Image
        className={estilos.palabra}
        src="/marca/dora-palabra-actual.svg"
        alt="DORA"
        width={grande ? 236 : 70}
        height={grande ? 59 : 18}
        priority={grande}
      />
    </div>
  );
}

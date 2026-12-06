/**
 * FOTOS DE UNA PUBLICACIÓN: llenan la tarjeta y se pasan de lado con el dedo (sin JavaScript, con scroll-snap).
 * Las fotos vienen con enlace firmado de la base; no se descargan a ningún lado.
 */
import { VariasFotos } from './Iconos';
import estilos from './feed.module.css';

export function Fotos({ fotos, de }: { fotos: string[]; de: string }) {
  if (fotos.length === 0) return null;
  return (
    <>
      <div className={estilos.fotos} tabIndex={fotos.length > 1 ? 0 : undefined} aria-label={fotos.length > 1 ? `${fotos.length} fotos de ${de}, se pasan de lado` : undefined}>
        {fotos.map((url, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={url} src={url} referrerPolicy="no-referrer" alt={`Foto ${i + 1} de ${fotos.length} de ${de}`} loading={i === 0 ? 'eager' : 'lazy'} />
        ))}
      </div>
      {fotos.length > 1 && <span className={estilos.cuantasFotos}><VariasFotos tamano={13} /> {fotos.length}</span>}
    </>
  );
}

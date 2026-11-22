/**
 * ESQUELETO: lo que se ve mientras una pantalla con sesión carga. Nunca una tarjeta en blanco:
 * la forma de lo que viene (una línea corta, un título, dos líneas de texto y un botón) con un
 * brillo suave que se apaga si el teléfono pide menos movimiento. Ocupa el mismo alto que el
 * contenido para que nada salte cuando llega. Lo usan todos los <Suspense> de las páginas.
 */
import ui from './ui.module.css';

export function Esqueleto({ alto }: { alto: number }) {
  return (
    <div className={`${ui.tarjeta} ${ui.esqueleto}`} style={{ minHeight: alto }} role="status" aria-busy="true" aria-label="Cargando" data-esqueleto="">
      <span className={`${ui.brillo} ${ui.lineaCorta}`} />
      <span className={`${ui.brillo} ${ui.lineaTitulo}`} />
      <span className={`${ui.brillo} ${ui.lineaTexto}`} />
      <span className={`${ui.brillo} ${ui.lineaTexto} ${ui.lineaMenor}`} />
      <span className={`${ui.brillo} ${ui.lineaBoton}`} />
    </div>
  );
}

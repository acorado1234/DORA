/**
 * ASÍ SE ARMA: tarjeta de ejemplo en la portada que muestra, en movimiento, unas ganas que llegan a su mínimo.
 * Es una ilustración (no una publicación real): sin nombres ni personas. Solo CSS; con movimiento reducido queda en "Se armó".
 */
import estilos from './asiSeArma.module.css';

const LUGARES = [1, 2, 3, 4, 5] as const;

export function AsiSeArma() {
  return (
    <figure className={estilos.tarjeta}>
      <figcaption className="solo-lectores">
        Ejemplo: unas ganas de ajedrez en un café que se arman cuando llegan a 5 personas.
      </figcaption>
      <div aria-hidden="true" className={estilos.cuerpo}>
        <span className={estilos.etiqueta}>Ejemplo</span>
        <p className={estilos.titulo}>Ajedrez en un café</p>
        <p className={estilos.cuando}>Sábado · 4:00 p. m.</p>
        <div className={estilos.fila}>
          <span className={estilos.lugares}>
            {LUGARES.map((n) => <i key={n} className={estilos[`lugar${n}`]} />)}
          </span>
          <span className={estilos.estados}>
            <b className={estilos.faltan2}>Faltan 2</b>
            <b className={estilos.falta1}>Falta 1</b>
            <b className={estilos.armado}>Se armó ✓</b>
          </span>
        </div>
      </div>
    </figure>
  );
}

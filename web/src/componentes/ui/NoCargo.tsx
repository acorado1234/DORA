/**
 * NO CARGÓ: una línea que dice qué parte de la página no se pudo leer y "Probar otra vez", sin tumbar el resto.
 * Si falló la página entera, eso lo muestra app/error.tsx.
 */
import ui from './ui.module.css';

export function NoCargo({ que, href }: { que: string; href: string }) {
  return (
    <>
      <p className={ui.nota}>No pudimos cargar {que}.</p>
      {/* Un <a> y no Link: recarga la página entera y vuelve a pedirle todo a la base. */}
      <a className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={href}>Probar otra vez</a>
    </>
  );
}

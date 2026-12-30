'use client';
/** BOTÓN IMPRIMIR (hoja del taller): abre el cuadro de impresión del navegador. No sale en el papel. */
import ui from '@/componentes/ui/ui.module.css';
import estilos from './hoja.module.css';

export function BotonImprimir() {
  return (
    <button type="button" className={`${ui.boton} ${ui.primario} ${estilos.imprimir}`} onClick={() => window.print()}>
      Imprimir
    </button>
  );
}

/**
 * MIS SALIDAS (perfil propio): lo que ya hiciste, con DORA o sin DORA, también de antes. Arriba el botón
 * para subir varias fotos de una vez; abajo la lista (ListaDeSalidas). Sin tope y sin contadores.
 */
import type { MiSalida } from '@/datos/mis-salidas';
import ui from '@/componentes/ui/ui.module.css';
import { ListaDeSalidas } from './ListaDeSalidas';
import { SubirSalidas } from './SubirSalidas';

export function MisSalidas({ salidas, hayMas }: { salidas: MiSalida[]; hayMas: boolean }) {
  return (
    <section className={ui.tarjeta} aria-labelledby="salidas-titulo">
      <p className={ui.eyebrow} id="salidas-titulo">Mis salidas</p>
      <SubirSalidas />
      {salidas.length === 0
        ? <p className={ui.nota}>Todavía no hay nada aquí. Lo que hiciste, con DORA o sin DORA, también cuenta.</p>
        : <ListaDeSalidas salidas={salidas} hayMas={hayMas} rutaBase="/perfil" anclaId="salidas-titulo" />}
    </section>
  );
}

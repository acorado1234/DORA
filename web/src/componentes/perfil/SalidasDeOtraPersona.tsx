/**
 * SALIDAS DE OTRA PERSONA (perfil de alguien 18+): lo mismo que "Mis salidas" pero sin subir nada.
 * Quién puede verlas lo decide la base (puede_ver_salidas: las dos personas 18+); si no puede, llega vacío.
 */
import type { MiSalida } from '@/datos/mis-salidas';
import ui from '@/componentes/ui/ui.module.css';
import { ListaDeSalidas } from './ListaDeSalidas';

type Props = { nombre: string; salidas: MiSalida[]; hayMas: boolean; rutaBase: string };

export function SalidasDeOtraPersona({ nombre, salidas, hayMas, rutaBase }: Props) {
  return (
    <section className={ui.tarjeta} aria-labelledby="salidas-titulo">
      <p className={ui.eyebrow} id="salidas-titulo">Salidas</p>
      {salidas.length === 0
        ? <p className={ui.nota}>{nombre} todavía no ha subido salidas.</p>
        : <ListaDeSalidas salidas={salidas} hayMas={hayMas} rutaBase={rutaBase} anclaId="salidas-titulo" />}
    </section>
  );
}

/**
 * NO ENCONTRADA: un enlace viejo, mal copiado o unas ganas que ya no existen.
 * También la usan las páginas que llaman notFound() (comunidades, ganas).
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { PantallaDeAviso } from '@/componentes/ui/PantallaDeAviso';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = { title: 'No la encontramos' };

export default function NoEncontrada() {
  return (
    <PantallaDeAviso
      titulo="No encontramos esta página"
      texto="Puede que el enlace esté incompleto o que eso ya no exista. Desde Inicio ves lo que se está armando."
    >
      <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href="/inicio">Ir a Inicio</Link>
    </PantallaDeAviso>
  );
}

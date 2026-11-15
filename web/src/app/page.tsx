/**
 * PORTADA: la cara pública de DORA. Es estática (carga al instante).
 * Si ya tenés sesión, un componente aparte te lleva directo a /inicio.
 */
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { PieLegal } from '@/componentes/legal/PieLegal';
import { Marca } from '@/componentes/marca/Marca';
import { obtenerUsuario } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './portada.module.css';
import { NACE } from '@/dominio/catalogos';

async function SiYaEntraste() {
  if (leerConfigSupabase() && (await obtenerUsuario())) redirect('/inicio');
  return null;
}

export default function Portada() {
  return (
    <main className={`${ui.pantalla} ${estilos.portada}`}>
      <div className={ui.columna}>
        <Suspense fallback={null}><SiYaEntraste /></Suspense>
        <header className={estilos.hero}>
          <h1 className="solo-lectores">DORA</h1>
          <Marca tamano="grande" conBrillo />
          <p className={estilos.lema}>Las comunidades que aprenden, enseñan y crean en Guatemala, en un solo lugar.</p>
        </header>
        <ul className={estilos.ideas}>
          <li><b>Comunidades que nacen con {NACE}</b><span>Cualquiera crea la suya; nace cuando llega a {NACE} personas.</span></li>
          <li><b>Ganas que se arman</b><span>Tirás lo que querés hacer y se arma cuando llega a su mínimo. En persona o en línea.</span></li>
          <li><b>Colegios y universidades verificados</b><span>Las instituciones oficiales dan respaldo y confianza.</span></li>
        </ul>
        <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href="/entrar">Entrar a DORA</Link>
        <p className={ui.nota} style={{ textAlign: 'center' }}>Solo para mayores de 18.</p>
        <PieLegal />
      </div>
    </main>
  );
}

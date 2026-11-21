/**
 * PORTADA: la cara pública de DORA. Es estática (carga al instante).
 * Cuenta la esencia en 5 segundos: unas ganas, se arma con gente real y se sale. Sin voseo y casi sin pronombres.
 * Si ya hay sesión, un componente aparte lleva directo a /inicio.
 */
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { PieLegal } from '@/componentes/legal/PieLegal';
import { Marca } from '@/componentes/marca/Marca';
import { AsiSeArma } from '@/componentes/portada/AsiSeArma';
import { obtenerUsuario } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './portada.module.css';

const PASOS = [
  { titulo: 'Unas ganas', texto: 'Ajedrez, guitarra, correr, un café para hablar de libros. Lo que sea.' },
  { titulo: 'Se arma', texto: 'Cuando llega a su mínimo. En persona, siempre en un lugar público, o en línea.' },
  { titulo: 'Se vuelve comunidad', texto: 'Las ganas que se repiten juntan a la misma gente cada semana.' },
] as const;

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
          <p className={estilos.lema}>Salir, juntarse y hacer lo que da ganas, con gente que se mueve igual.</p>
        </header>

        <section className={estilos.seccion} aria-labelledby="como-funciona">
          <h2 id="como-funciona" className={estilos.subtitulo}>Ganas que se arman</h2>
          <AsiSeArma />
          <ol className={estilos.pasos}>
            {PASOS.map((paso, i) => (
              <li key={paso.titulo}>
                <span className={estilos.numero} aria-hidden="true">{i + 1}</span>
                <div><b>{paso.titulo}</b><span>{paso.texto}</span></div>
              </li>
            ))}
          </ol>
        </section>

        <div className={estilos.cierre}>
          <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href="/entrar">Entrar a DORA</Link>
          <p className={ui.nota}>
            Solo para mayores de 18. <Link href="/familias">Cómo cuida DORA</Link>
          </p>
        </div>
        <PieLegal />
      </div>
    </main>
  );
}

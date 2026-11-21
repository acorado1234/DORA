/**
 * CÓMO CUIDA DORA (/familias): para mamás, papás y contactos de confianza. Pública, sin sesión y estática.
 * Las frases viven en dominio/familias.ts; aquí solo se acomodan.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Marca } from '@/componentes/marca/Marca';
import { CONTACTO } from '@/componentes/legal/PaginaLegal';
import { PieLegal } from '@/componentes/legal/PieLegal';
import { FRASES_QUE_CUIDAN, PASOS_DE_UN_ENCUENTRO } from '@/dominio/familias';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './familias.module.css';

export const metadata: Metadata = {
  title: 'Cómo cuida DORA',
  description: 'Lugares públicos, nunca a solas y sin mensajes privados: así se cuida cada encuentro de DORA.',
};

export default function Familias() {
  return (
    <main className={ui.pantalla}>
      <article className={`${ui.columna} ${estilos.familias}`}>
        <Link href="/" aria-label="Ir a DORA" style={{ alignSelf: 'center' }}>
          <Marca tamano="chica" />
        </Link>
        <header>
          <h1 className={ui.titulo}>Cómo cuida DORA</h1>
          <p className={ui.nota}>DORA junta a personas con las mismas ganas para hacer algo juntas. Así se cuida cada encuentro.</p>
        </header>

        <ul className={estilos.lista}>
          {FRASES_QUE_CUIDAN.map((f) => (
            <li key={f.titulo}><strong>{f.titulo}</strong><span>{f.detalle}</span></li>
          ))}
        </ul>

        <section className={estilos.seccion}>
          <h2>Qué pasa en un encuentro</h2>
          <ol className={estilos.pasos}>
            {PASOS_DE_UN_ENCUENTRO.map((p) => (
              <li key={p.titulo}><span><strong>{p.titulo}</strong>{p.detalle}</span></li>
            ))}
          </ol>
        </section>

        <section className={estilos.seccion}>
          <h2>¿Dudas?</h2>
          <p className={ui.nota}>Contanos qué te preocupa y te respondemos.</p>
          <a className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={`mailto:${CONTACTO}?subject=${encodeURIComponent('Pregunta sobre DORA')}`}>Escribinos</a>
        </section>

        <PieLegal />
      </article>
    </main>
  );
}

/**
 * PÁGINA LEGAL: el molde de /privacidad, /condiciones y /soporte (título, fecha, secciones y pie).
 * El contacto vive aquí, en un solo lugar. La fecha de privacidad y condiciones también (dicen lo mismo);
 * una página que se escribió otro día pasa la suya en `actualizada`.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Marca } from '@/componentes/marca/Marca';
import { PieLegal } from './PieLegal';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './legal.module.css';

export const CONTACTO = 'adriancorado957@gmail.com';
export const ACTUALIZADA = '19 de octubre de 2026';

export function Correo() {
  return <a href={`mailto:${CONTACTO}`}>{CONTACTO}</a>;
}

export function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className={estilos.seccion}>
      <h2>{titulo}</h2>
      {children}
    </section>
  );
}

type Props = { titulo: string; intro: ReactNode; children: ReactNode; actualizada?: string };

export function PaginaLegal({ titulo, intro, children, actualizada = ACTUALIZADA }: Props) {
  return (
    <main className={ui.pantalla}>
      <article className={`${ui.columna} ${estilos.legal}`}>
        <Link href="/" aria-label="Volver al inicio" style={{ alignSelf: 'center' }}>
          <Marca tamano="chica" />
        </Link>
        <header>
          <h1 className={ui.titulo}>{titulo}</h1>
          <p className={ui.nota}>Actualizada el {actualizada}</p>
        </header>
        <p>{intro}</p>
        {children}
        <PieLegal />
      </article>
    </main>
  );
}

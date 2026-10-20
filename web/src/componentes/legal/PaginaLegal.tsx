/**
 * PÁGINA LEGAL: el molde de /privacidad y /condiciones (título, fecha, secciones y pie).
 * El contacto y la fecha viven aquí, en un solo lugar, para que las dos páginas digan lo mismo.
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

export function PaginaLegal({ titulo, intro, children }: { titulo: string; intro: ReactNode; children: ReactNode }) {
  return (
    <main className={ui.pantalla}>
      <article className={`${ui.columna} ${estilos.legal}`}>
        <Link href="/" aria-label="Volver al inicio" style={{ alignSelf: 'center' }}>
          <Marca tamano="chica" />
        </Link>
        <header>
          <h1 className={ui.titulo}>{titulo}</h1>
          <p className={ui.nota}>Actualizada el {ACTUALIZADA}</p>
        </header>
        <p>{intro}</p>
        {children}
        <PieLegal />
      </article>
    </main>
  );
}

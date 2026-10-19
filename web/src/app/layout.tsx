/**
 * MARCO DE TODA LA APP: idioma, fuentes, estilos base y datos para buscadores.
 * No lee la sesión aquí (eso frenaría todas las páginas): cada página la pide donde la necesita.
 */
import type { Metadata, Viewport } from 'next';
import { Michroma, Quicksand } from 'next/font/google';
import '@/estilos/tokens.css';
import '@/estilos/base.css';

const michroma = Michroma({ weight: '400', subsets: ['latin'], variable: '--font-michroma', display: 'swap' });
const quicksand = Quicksand({ weight: ['400', '500', '600', '700'], subsets: ['latin'], variable: '--font-quicksand', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'DORA', template: '%s · DORA' },
  description: 'Las comunidades que aprenden, enseñan y crean en Guatemala, en un solo lugar.',
  applicationName: 'DORA',
};

export const viewport: Viewport = {
  themeColor: '#05060b',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function Marco({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-GT" className={`${michroma.variable} ${quicksand.variable}`}>
      <body>{children}</body>
    </html>
  );
}

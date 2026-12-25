/**
 * NAVEGACIÓN DE ADMIN: los enlaces entre las páginas del equipo de DORA
 * (Por revisar · Lugares · Resultados · Cuaderno · Talleres · Horas · Cuidado · Reportes · Creadores · Vecinas · Claves de aviso). La actual va sin enlace.
 */
import Link from 'next/link';
import { Fragment } from 'react';
import ui from '@/componentes/ui/ui.module.css';

const PAGINAS = [
  { ruta: '/admin/revisar', nombre: 'Por revisar' },
  { ruta: '/admin/lugares', nombre: 'Lugares' },
  { ruta: '/admin/resultados', nombre: 'Resultados' },
  { ruta: '/admin/cuaderno', nombre: 'Cuaderno' },
  { ruta: '/admin/talleres', nombre: 'Talleres' },
  { ruta: '/admin/horas', nombre: 'Horas' },
  { ruta: '/admin/cuidado', nombre: 'Cuidado' },
  { ruta: '/admin/reportes', nombre: 'Reportes' },
  { ruta: '/admin/creadores', nombre: 'Creadores' },
  { ruta: '/admin/vecinas', nombre: 'Vecinas' },
  { ruta: '/admin/claves-aviso', nombre: 'Claves de aviso' },
] as const;

export function NavegacionAdmin({ actual }: { actual: (typeof PAGINAS)[number]['ruta'] }) {
  return (
    <nav aria-label="Admin" className={ui.nota} style={{ marginTop: 4 }}>
      {PAGINAS.map((p, i) => (
        <Fragment key={p.ruta}>
          {i > 0 && ' · '}
          {p.ruta === actual ? <b aria-current="page">{p.nombre}</b> : <Link href={p.ruta}>{p.nombre}</Link>}
        </Fragment>
      ))}
    </nav>
  );
}

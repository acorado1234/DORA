/**
 * SEGÚN LO LEÍDO: una lista que puede no haber cargado. Si la base no contestó, "No pudimos cargar …"
 * con "Probar otra vez"; si cargó vacía, la frase de vacío; si hay filas, lo que dibuje quien la usa.
 * Así "no cargó" nunca se ve como "no hay casos".
 */
import type { ReactNode } from 'react';
import type { ListaLeida } from '@/datos/eventos';
import { NoCargo } from './NoCargo';
import ui from './ui.module.css';

type Props<T> = { lista: ListaLeida<T>; que: string; href: string; vacio: string; children: (filas: T[]) => ReactNode };

export function SegunLoLeido<T>({ lista, que, href, vacio, children }: Props<T>) {
  if (!lista.cargo) return <div className={ui.tarjeta}><NoCargo que={que} href={href} /></div>;
  if (lista.filas.length === 0) return <div className={ui.tarjeta}><p className={ui.nota}>{vacio}</p></div>;
  return <>{children(lista.filas)}</>;
}

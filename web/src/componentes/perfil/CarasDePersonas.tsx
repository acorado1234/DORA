/**
 * CARAS DE PERSONAS ("Quiénes van" en un encuentro, "Quiénes están" en una comunidad): su foto (o iniciales) y primer nombre.
 * Cada cara se toca: la propia ("Vos") lleva a /perfil y la de otra persona a /personas/[id], donde se ven sus salidas.
 */
import Link from 'next/link';
import com from '@/componentes/comunidades/comunidades.module.css';
import { primerNombre } from '@/dominio/perfiles';
import { rutaDePersona } from '@/dominio/salidas';
import { FotoOIniciales } from './FotoOIniciales';

export type Cara = { perfilId: string; nombre: string; foto?: string | null };

type Props = { personas: Cara[]; miId: string; etiqueta: string };

export function CarasDePersonas({ personas, miId, etiqueta }: Props) {
  return (
    <ul className={com.caras} aria-label={etiqueta}>
      {personas.map((p) => {
        const soyYo = p.perfilId === miId;
        const nombre = soyYo ? 'Vos' : primerNombre(p.nombre);
        return (
          <li key={p.perfilId}>
            <Link className={com.cara} href={rutaDePersona(p.perfilId, miId)} aria-label={soyYo ? 'Tu perfil' : `Ver a ${nombre}`}>
              <FotoOIniciales nombre={p.nombre} foto={p.foto} />
              <span>{nombre}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

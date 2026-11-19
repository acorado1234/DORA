/**
 * COMUNIDADES QUE CREASTE (perfil): enlaces a las comunidades abiertas que armó esta persona,
 * con la marca "Creador" si DORA se la puso. Nunca un contador de seguidores. Sin ninguna, nada.
 */
import Link from 'next/link';
import { MarcaCreador } from '@/componentes/comunidades/PiezasComunidad';
import type { Comunidad } from '@/datos/comunidades';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './perfil.module.css';

export function ComunidadesQueCreaste({ comunidades }: { comunidades: Comunidad[] }) {
  if (comunidades.length === 0) return null;
  return (
    <section className={ui.tarjeta} aria-labelledby="creadas-titulo">
      <p className={ui.eyebrow} id="creadas-titulo">Comunidades que creaste</p>
      <ul className={estilos.creadas}>
        {comunidades.map((c) => (
          <li key={c.id}>
            <Link href={`/comunidades/${c.slug}`} className={estilos.creada}>
              <span>{c.nombre}</span>
              {c.deCreador && <MarcaCreador />}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

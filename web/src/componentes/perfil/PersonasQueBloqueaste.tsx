/**
 * PERSONAS QUE BLOQUEASTE (tu perfil, s46-2): solo el primer nombre y "Desbloquear". Sin ninguna, nada.
 * También la usa el perfil de alguien que bloqueaste, con una sola persona.
 */
import { desbloquearPersona } from '@/app/(con-sesion)/personas/[id]/acciones';
import type { PersonaBloqueada } from '@/datos/bloqueos';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './perfil.module.css';

export function PersonasQueBloqueaste({ personas, titulo = 'Personas que bloqueaste' }: { personas: PersonaBloqueada[]; titulo?: string }) {
  if (personas.length === 0) return null;
  return (
    <section className={ui.tarjeta} aria-labelledby="bloqueadas-titulo">
      <p className={ui.eyebrow} id="bloqueadas-titulo">{titulo}</p>
      <ul className={estilos.creadas}>
        {personas.map((p) => (
          <li key={p.id} className={estilos.creada}>
            <span>{p.nombre}</span>
            <form action={desbloquearPersona.bind(null, p.id)}>
              <button type="submit" className={`${ui.boton} ${ui.suave}`}>Desbloquear</button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}

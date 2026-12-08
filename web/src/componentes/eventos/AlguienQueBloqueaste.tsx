/**
 * ALGUIEN QUE BLOQUEASTE (s46-3): en un presencial, si va a estar una persona que bloqueaste,
 * solo vos ves esta línea con "Ya no voy" y "Contarle a DORA" (un correo con el enlace del encuentro).
 * Regla de fuego: "Quiénes van" no cambia; la persona bloqueada no ve nada.
 */
import { BotonYaNoVoy } from '@/componentes/eventos/BotonesEvento';
import { CONTACTO } from '@/componentes/legal/PaginaLegal';
import { correoParaReportar, NOTA_VA_ALGUIEN_BLOQUEADO, TEXTO_VA_ALGUIEN_BLOQUEADO } from '@/dominio/bloqueos';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

export function AlguienQueBloqueaste({ eventoId, url, puedeIrse }: { eventoId: string; url: string; puedeIrse: boolean }) {
  return (
    <section className={`${estilos.aviso} ${estilos.avisoConAcciones}`} aria-label="Alguien que bloqueaste">
      <p><b>{TEXTO_VA_ALGUIEN_BLOQUEADO}</b> {NOTA_VA_ALGUIEN_BLOQUEADO}</p>
      <div className={estilos.acciones}>
        {puedeIrse && <BotonYaNoVoy eventoId={eventoId} />}
        <a className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={correoParaReportar(CONTACTO, url)}>Contarle a DORA</a>
      </div>
    </section>
  );
}

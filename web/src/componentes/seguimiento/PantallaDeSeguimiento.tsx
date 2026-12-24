/**
 * PANTALLA DE "SEGUÍ MI ENCUENTRO" (s66-2): lo que ve, sin cuenta, quien recibió el enlace. Primer nombre e
 * inicial, qué es, el lugar público del catálogo, de qué hora a qué hora y si ya llegó o ya está en casa.
 * Nunca ubicación, otras personas, seña ni punto de encuentro (la base ni los da). Textos en dominio/seguimiento.ts.
 */
import Link from 'next/link';
import type { Seguimiento } from '@/datos/seguimientos';
import { fechaCorta, horaCorta } from '@/dominio/eventos';
import { RUTA_FAMILIAS } from '@/dominio/familias';
import {
  TEXTO_ENLACE_INACTIVO, TEXTO_ENLACE_INACTIVO_DETALLE, TEXTO_NO_ES_EMERGENCIA, TEXTO_TODAVIA_NO_EN_CASA, textoDelSeguimiento,
} from '@/dominio/seguimiento';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './seguimiento.module.css';

export function PantallaDeSeguimiento({ seguimiento }: { seguimiento: Seguimiento | null }) {
  if (!seguimiento) return <EnlaceInactivo />;
  const { nombre, titulo, lugar, direccion, iniciaEn, terminaEn, estado, hora } = seguimiento;
  return (
    <>
      <header className={estilos.encabezado}>
        <p className={ui.eyebrow}>{nombre} te compartió su encuentro</p>
        <h1 className={ui.titulo}>{titulo}</h1>
        <p className={ui.nota}>{fechaCorta(iniciaEn)}, de {horaCorta(iniciaEn)} a {horaCorta(terminaEn)}</p>
        <p className={ui.nota}>{direccion ? `${lugar}, ${direccion}` : lugar}</p>
      </header>
      <section className={estilos.estado} aria-label="Cómo va">
        <p className={estilos.frase} role="status">{textoDelSeguimiento(estado, hora)}</p>
        {estado !== 'en_casa' && <p className={ui.nota}>{TEXTO_TODAVIA_NO_EN_CASA}</p>}
      </section>
      <p className={ui.nota}>{TEXTO_NO_ES_EMERGENCIA}</p>
      <a className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href="tel:110">Llamar al 110</a>
      <p className={ui.nota}><Link href={RUTA_FAMILIAS}>Cómo cuida DORA</Link></p>
    </>
  );
}

function EnlaceInactivo() {
  return (
    <header className={estilos.encabezado}>
      <h1 className={ui.titulo}>{TEXTO_ENLACE_INACTIVO}</h1>
      <p className={ui.nota}>{TEXTO_ENLACE_INACTIVO_DETALLE}</p>
      <p className={ui.nota}><Link href={RUTA_FAMILIAS}>Cómo cuida DORA</Link></p>
    </header>
  );
}

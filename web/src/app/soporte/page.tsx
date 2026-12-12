/**
 * SOPORTE: las preguntas que más llegan y cómo escribirle a DORA.
 * Pública y estática (las tiendas de apps piden una dirección de soporte). Usa el mismo molde
 * y el mismo correo que /privacidad y /condiciones.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Correo, PaginaLegal, Seccion } from '@/componentes/legal/PaginaLegal';

export const metadata: Metadata = { title: 'Soporte' };

export default function Soporte() {
  return (
    <PaginaLegal
      titulo="Soporte"
      actualizada="11 de diciembre de 2026"
      intro={<>¿Algo no funciona o tenés una duda? Aquí están las preguntas que más nos hacen. Si no encontrás lo tuyo, escribinos a <Correo /> y te respondemos.</>}
    >
      <Seccion titulo="¿Cómo borro mi cuenta?">
        <p>Entrá a Tu perfil y tocá Borrar mi cuenta. Se borran al momento tu perfil, tus fotos y lo que publicaste. Lo que ya pasó sigue contando, sin tu nombre. Más detalle en la <Link href="/privacidad">política de privacidad</Link>.</p>
      </Seccion>

      <Seccion titulo="¿Cómo bloqueo o reporto a alguien?">
        <p>Desde el perfil de la persona, tocá Bloquear. Si una publicación o una foto no va, tocá Reportar sobre ella y una persona del equipo la revisa.</p>
      </Seccion>

      <Seccion titulo="¿Por qué no hay mensajes privados?">
        <p>Para cuidarte. En DORA se habla en grupo, dentro de las ganas o de la comunidad, y los encuentros nunca son a solas. Así nadie te puede escribir por aparte.</p>
      </Seccion>

      <Seccion titulo="¿Quién puede usar DORA?">
        <p>Personas de 18 años o más. Los estudiantes de 13 a 17 entran solo a través de su colegio verificado. Más detalle en las <Link href="/condiciones">condiciones</Link>.</p>
      </Seccion>

      <Seccion titulo="¿Cómo pido que revisen un encuentro?">
        <p>El primer encuentro presencial de cada persona que organiza ya lo revisa alguien del equipo antes de publicarse. Si algo de un encuentro te preocupa, escribinos a <Correo /> con su enlace y lo revisamos.</p>
      </Seccion>
    </PaginaLegal>
  );
}

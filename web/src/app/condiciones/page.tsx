/**
 * CONDICIONES DEL SERVICIO: las reglas para usar DORA. Pública y estática.
 * Repite las reglas de seguridad que la base ya hace cumplir (solo mayores de 18, cuidado de menores).
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Correo, PaginaLegal, Seccion } from '@/componentes/legal/PaginaLegal';
import { NACE } from '@/dominio/catalogos';

export const metadata: Metadata = { title: 'Condiciones del servicio' };

export default function Condiciones() {
  return (
    <PaginaLegal
      titulo="Condiciones del servicio"
      intro={<>Al usar DORA aceptás estas condiciones. Están escritas en simple para que se entiendan. Si algo no te queda claro, escribinos a <Correo />.</>}
    >
      <Seccion titulo="Quién puede usar DORA">
        <p>Personas de 18 años o más. Los estudiantes de colegio participan solo a través de su institución verificada. Usá un nombre real o con el que te reconozcan, y una sola cuenta.</p>
      </Seccion>

      <Seccion titulo="Cómo nos cuidamos">
        <ul>
          <li>Tratá a los demás con respeto. No se permite acosar, amenazar, discriminar ni engañar.</li>
          <li>Nada de contenido sexual, violento o ilegal.</li>
          <li>No publiques nombres completos ni rostros de menores de edad.</li>
          <li>No publiques datos privados de otras personas (teléfonos, direcciones, documentos) sin su permiso.</li>
          <li>Nada de spam ni ventas engañosas.</li>
        </ul>
      </Seccion>

      <Seccion titulo="Lo que publicás">
        <p>Lo que publicás sigue siendo tuyo. Al publicarlo nos das permiso para mostrarlo dentro de DORA a las personas que elegiste (todo DORA o solo tu comunidad). Publicá solo lo que tenés derecho a compartir.</p>
      </Seccion>

      <Seccion titulo="Comunidades, ganas e instituciones">
        <ul>
          <li>Una comunidad nace cuando llega a {NACE} personas. Quien la crea es responsable de lo que propone.</li>
          <li>Unas ganas se hacen solo si llegan a su mínimo de personas apuntadas. Quien las organiza es responsable de que el encuentro suceda como lo anunció.</li>
          <li>Solo quien de verdad representa a una institución puede pedir que la verifiquemos.</li>
        </ul>
      </Seccion>

      <Seccion titulo="Reportes y moderación">
        <p>Si ves algo que rompe estas reglas, reportalo. Podemos quitar contenido, comunidades o ganas y suspender cuentas que no cumplan, sobre todo si ponen en riesgo a alguien.</p>
      </Seccion>

      <Seccion titulo="DORA está creciendo">
        <p>DORA está en etapa de prueba: puede cambiar, tener errores o pausarse por momentos. Hacemos lo posible para que funcione bien, pero no podemos garantizar que siempre esté disponible.</p>
      </Seccion>

      <Seccion titulo="Tus datos">
        <p>Cómo guardamos y usamos tus datos está en la <Link href="/privacidad">política de privacidad</Link>.</p>
      </Seccion>

      <Seccion titulo="Cambios y contacto">
        <p>Si cambiamos estas condiciones, actualizamos la fecha de arriba y te avisamos si el cambio es importante. Estas condiciones se rigen por las leyes de Guatemala. Para cualquier cosa: <Correo />.</p>
      </Seccion>
    </PaginaLegal>
  );
}

/**
 * POLÍTICA DE PRIVACIDAD: qué datos guarda DORA, para qué y cómo pedir que se borren.
 * Pública y estática. Si cambia lo que guarda la base, esta página se actualiza en el mismo PR.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Correo, PaginaLegal, Seccion } from '@/componentes/legal/PaginaLegal';

export const metadata: Metadata = { title: 'Política de privacidad' };

export default function Privacidad() {
  return (
    <PaginaLegal
      titulo="Política de privacidad"
      actualizada="18 de diciembre de 2026"
      intro={<>DORA es una red de comunidades que aprenden en Guatemala. Aquí te contamos, en simple, qué datos guardamos, para qué los usamos y cómo podés pedir que los borremos. Si tenés dudas, escribinos a <Correo />.</>}
    >
      <Seccion titulo="Qué datos guardamos">
        <ul>
          <li><b>Para entrar:</b> tu correo. Si entrás con Google, Google nos comparte tu correo, tu nombre y la dirección de tu foto de perfil. No recibimos tu contraseña de Google.</li>
          <li><b>Tu perfil:</b> el nombre que escribís, tu rol (por ejemplo, docente o profesional), tus intereses, la institución a la que pertenecés si la elegís y la fecha en que confirmaste ser mayor de 18.</li>
          <li><b>Lo que hacés en DORA:</b> las comunidades que creás o a las que te unís, las ganas a las que te apuntás, lo que publicás (texto, enlaces e imágenes), los pedidos y votos que hacés y los reportes que mandás.</li>
          <li><b>Lo que te gustaría hacer:</b> si marcás algo en “Me gustaría”, guardamos qué es y en qué zona. Solo vos lo ves; cuando 3 personas o más quieren lo mismo, mostramos cuántas son en esa zona, nunca quiénes. Vale 30 días y lo podés quitar cuando quieras.</li>
          <li><b>Tu zona, si la elegís:</b> solo la zona, nunca tu dirección. Solo vos la ves.</li>
          <li><b>Si aceptás avisos en el teléfono:</b> la dirección que tu navegador nos da para mandártelos. Nadie más la ve y solo la usamos para eso. Los apagás desde los ajustes de tu teléfono.</li>
          <li><b>Si pedís verificar una institución:</b> tu cargo y un dato de contacto, para poder confirmar que la representás.</li>
          <li><b>Por dónde llegaste:</b> si entraste por un enlace nuestro en TikTok, Instagram o WhatsApp, guardamos cuál fue al crear tu perfil. Solo lo usamos para contar cuánta gente llega; nadie ve el tuyo.</li>
          <li><b>Datos técnicos:</b> una cookie que mantiene tu sesión abierta y otras de una hora que recuerdan, mientras creás tu cuenta, qué estabas viendo y por dónde llegaste. No usamos cookies de publicidad ni de rastreo.</li>
        </ul>
      </Seccion>

      <Seccion titulo="Para qué los usamos">
        <ul>
          <li>Para que puedas entrar y para mostrar tu nombre en las comunidades y encuentros donde participás.</li>
          <li>Para recomendarte comunidades y ganas según tus intereses.</li>
          <li>Para cuidar la comunidad: revisar reportes y hacer cumplir las <Link href="/condiciones">condiciones</Link>.</li>
        </ul>
        <p>No vendemos tus datos ni los usamos para publicidad.</p>
      </Seccion>

      <Seccion titulo="Quién más los ve">
        <p>Otras personas en DORA ven tu nombre y lo que publicás o compartís en comunidades y encuentros. Tu correo no se muestra a nadie.</p>
        <p>Para funcionar usamos servicios de terceros que guardan o procesan datos por nosotros: Supabase (base de datos e inicio de sesión), Vercel (donde vive la app) y Google (si entrás con Google). Si aceptás avisos, llegan por el servicio de tu navegador, como Google, Apple, Mozilla o Microsoft, que los recibe cifrados. Sus servidores pueden estar fuera de Guatemala, por ejemplo en Estados Unidos.</p>
        <p>Solo compartiríamos datos con una autoridad si la ley nos obliga.</p>
      </Seccion>

      <Seccion titulo="Solo para mayores de 18">
        <p>DORA es para personas de 18 años o más. Los estudiantes de colegio participan solo a través de su institución verificada. No publicamos nombres completos ni rostros de menores de edad.</p>
      </Seccion>

      <Seccion titulo="Cuánto tiempo los guardamos">
        <p>Mientras tengas tu cuenta. Podés borrarla vos mismo desde Tu perfil → Borrar mi cuenta: se borran al momento tu perfil, tus fotos y lo que publicaste. Lo que ya pasó sigue contando, sin tu nombre.</p>
      </Seccion>

      <Seccion titulo="Tus derechos">
        <p>Podés borrar tu cuenta desde Tu perfil cuando quieras. Para ver tus datos o corregirlos, escribinos a <Correo /> desde el correo con el que entrás y te respondemos.</p>
      </Seccion>

      <Seccion titulo="Cambios">
        <p>Si cambiamos esta política, actualizamos la fecha de arriba y, si el cambio es importante, te avisamos dentro de DORA.</p>
      </Seccion>
    </PaginaLegal>
  );
}

/**
 * AVISO SIN CONFIGURAR: se muestra si faltan las variables de Supabase,
 * para que la app no se rompa en una vista previa a medio armar.
 */
import ui from './ui.module.css';

export function AvisoSinConfig() {
  return (
    <div className={ui.exito} role="status">
      <span>
        Falta conectar la base de datos. Agregá <code>NEXT_PUBLIC_SUPABASE_URL</code> y{' '}
        <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> (ver <code>web/.env.example</code>).
      </span>
    </div>
  );
}

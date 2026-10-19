/**
 * CONFIG DE SUPABASE: lee las dos variables públicas del proyecto.
 * Si faltan (por ejemplo en una vista previa sin configurar), la app no se cae:
 * muestra un aviso claro en vez de romperse.
 */
export type ConfigSupabase = { url: string; clave: string };

export function leerConfigSupabase(): ConfigSupabase | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !clave) return null;
  return { url, clave };
}

export function exigirConfigSupabase(): ConfigSupabase {
  const config = leerConfigSupabase();
  if (!config) {
    throw new Error('Falta configurar Supabase: NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (ver web/.env.example).');
  }
  return config;
}

/**
 * CLIENTE DE SUPABASE PARA EL SERVIDOR: lo usan páginas, acciones y rutas.
 * La sesión vive en cookies; aquí se leen y, cuando se puede, se renuevan.
 */
import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { connection } from 'next/server';
import { exigirConfigSupabase } from './config';

export async function crearClienteServidor() {
  const { url, clave } = exigirConfigSupabase();
  // Al crearse, el cliente mira la hora (Date.now) para revisar la sesión: eso solo puede pasar con
  // una visita real, nunca mientras Next prerenderiza (Cache Components). connection() lo asegura.
  await connection();
  const almacen = await cookies();
  return createServerClient(url, clave, {
    cookies: {
      getAll() {
        return almacen.getAll();
      },
      setAll(cookiesNuevas) {
        try {
          for (const { name, value, options } of cookiesNuevas) almacen.set(name, value, options);
        } catch {
          // Desde un Server Component no se pueden escribir cookies; el proxy ya renueva la sesión.
        }
      },
    },
  });
}

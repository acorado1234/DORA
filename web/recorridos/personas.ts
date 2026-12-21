/**
 * PERSONAS DE PRUEBA: las 5 personas de mentira de los recorridos y lo que hace falta
 * para que "entren" sin correo (sesión guardada para el navegador) y para preparar la base local.
 *
 * Solo funciona contra la Supabase LOCAL que levanta GitHub (127.0.0.1). La clave de admin
 * es la de esa base desechable, que imprime `supabase status`; nunca la de la base real.
 */
import { createServerClient } from '@supabase/ssr';
import { expect, type Page } from '@playwright/test';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import path from 'node:path';
import { CORREO_TRAE_CODIGO } from '../src/dominio/acceso';

export const CONTRASENA = 'prueba-dora-local';
export const CARPETA_SESIONES = path.join(__dirname, '.sesiones');

/**
 * Las horas de prueba, todas contadas desde un mismo "ahora". Si cada hora tomara su propio
 * Date.now(), inicia (96 h) y cierra (72 h) podían quedar a 24 h menos 1 ms y la base las
 * rechazaba (eventos_presencial_decide_24h). Se llama una vez por recorrido.
 */
export function horasDesdeAhora(ahora = Date.now()): (h: number) => string {
  return (h) => new Date(ahora + h * 3_600_000).toISOString();
}

export type Persona = { numero: number; nombre: string; correo: string };

export const PERSONAS: Persona[] = [1, 2, 3, 4, 5].map((numero) => ({
  numero,
  nombre: `Prueba ${['Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco'][numero - 1]}`,
  correo: `prueba${numero}@dora.test`,
}));

/** Alguien que todavía no tiene cuenta: preparar.ts no la crea; entra sola en el recorrido de punta a punta. */
export const PERSONA_NUEVA: Persona = { numero: 7, nombre: 'Prueba Siete', correo: 'prueba7@dora.test' };

export function sesionDe(p: Persona): string {
  return path.join(CARPETA_SESIONES, `prueba${p.numero}.json`);
}

type Entorno = { url: string; clave: string; claveLocal: string };

/** Lee las variables y se niega a correr si la base no es la local. */
export function leerEntorno(): Entorno {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const clave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
  const claveLocal = process.env.SUPABASE_LOCAL_SECRET ?? '';
  if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url)) {
    throw new Error(`Los recorridos solo corren contra la Supabase local, no contra ${url || '(vacío)'}.`);
  }
  if (!clave || !claveLocal) throw new Error('Faltan las claves de la Supabase local (ver recorridos/README.md).');
  return { url, clave, claveLocal };
}

/** Cliente con permisos de admin sobre la base local (salta RLS). Solo para preparar y para aprobar. */
export function baseLocal(): SupabaseClient {
  const { url, claveLocal } = leerEntorno();
  return createClient(url, claveLocal, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Inicia sesión como la app (cookies de @supabase/ssr) y devuelve el estado que usa Playwright. */
export async function iniciarSesion(p: Persona) {
  const { url, clave } = leerEntorno();
  const frasco = new Map<string, string>();
  const supabase = createServerClient(url, clave, {
    cookies: {
      getAll: () => [...frasco].map(([name, value]) => ({ name, value })),
      setAll: (nuevas) => {
        for (const { name, value } of nuevas) {
          if (value) frasco.set(name, value);
          else frasco.delete(name);
        }
      },
    },
  });
  const { error } = await supabase.auth.signInWithPassword({ email: p.correo, password: CONTRASENA });
  if (error) throw new Error(`No pudo entrar ${p.nombre}: ${error.message}`);
  await new Promise((listo) => setTimeout(listo, 50));
  if (frasco.size === 0) throw new Error(`La sesión de ${p.nombre} no dejó cookies.`);
  return {
    cookies: [...frasco].map(([name, value]) => ({
      name, value, domain: 'localhost', path: '/', expires: -1, httpOnly: false, secure: false, sameSite: 'Lax' as const,
    })),
    origins: [],
  };
}

/** Una cuenta con su perfil lleno, para un recorrido que la crea y la borra él mismo. Devuelve su id. */
export async function crearCuenta({ nombre, correo }: Persona): Promise<string> {
  const base = baseLocal();
  const { data, error } = await base.auth.admin.createUser({ email: correo, password: CONTRASENA, email_confirm: true });
  expect(error).toBeNull();
  const perfil = { id: data.user!.id, nombre, rol: 'Profesional', intereses: ['musica'], confirmo_mayoria_en: new Date().toISOString() };
  expect((await base.from('perfiles').insert(perfil)).error).toBeNull();
  return perfil.id;
}

export type Correo = { asunto: string; html: string; texto: string };

/** Espera el último correo que le llegó a una persona en el buzón de mentira (Mailpit) de la base local. */
export async function ultimoCorreoDe(p: Persona, esperaMs = 20_000): Promise<Correo> {
  const buzon = process.env.SUPABASE_BUZON_URL ?? 'http://127.0.0.1:54324';
  const hasta = Date.now() + esperaMs;
  while (Date.now() < hasta) {
    const busqueda = await fetch(`${buzon}/api/v1/search?query=${encodeURIComponent(`to:${p.correo}`)}&limit=1`);
    const [ultimo] = busqueda.ok ? ((await busqueda.json()).messages ?? []) : [];
    if (ultimo) {
      const mensaje = await (await fetch(`${buzon}/api/v1/message/${ultimo.ID}`)).json();
      return { asunto: mensaje.Subject, html: mensaje.HTML, texto: mensaje.Text };
    }
    await new Promise((listo) => setTimeout(listo, 500));
  }
  throw new Error(`No le llegó ningún correo a ${p.nombre} (buzón ${buzon}).`);
}

/** Pide el correo y entra con lo que trae: el código o el enlace, en el mismo navegador. */
export async function entrarConCorreo(pagina: Page, persona: Persona) {
  await pagina.getByLabel('Tu correo').fill(persona.correo);
  await pagina.getByRole('button', { name: /^Mandarme (un código|el enlace)$/ }).click();
  await expect(pagina.getByText('Revisá tu correo')).toBeVisible();
  const correo = await ultimoCorreoDe(persona);
  if (CORREO_TRAE_CODIGO) {
    await pagina.getByLabel('Código').fill(correo.html.match(/>\s*(\d{6})\s*</)![1]);
    await pagina.getByRole('button', { name: 'Entrar', exact: true }).click();
  } else {
    const enlace = [...correo.html.matchAll(/href="([^"]+)"/g)].map(([, url]) => url).find((url) => url.includes('/auth/confirmar?'))!;
    await pagina.goto(enlace.replaceAll('&amp;', '&'));
  }
}

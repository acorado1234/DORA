/**
 * CIUDAD SIMULADA · poblar (antes de la simulación): llena la Supabase LOCAL con los agentes de `agentes.ts`.
 *
 * Cada agente actúa con SU sesión y la clave pública, igual que en la app: las reglas de la base
 * (RLS, mínimos, revisión del primer presencial, cupos) se aplican de verdad. La clave de admin
 * solo se usa para crear las cuentas, los lugares y aprobar presenciales, como lo haría Adrián.
 *
 * Lo que un agente no logra hacer no frena la simulación: queda anotado en `poblar.json`
 * y sale en el informe, porque eso también es un hallazgo.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { decisionPara } from '../../src/dominio/eventos';
import { baseLocal, CONTRASENA, iniciarSesion, leerEntorno } from '../personas';
import { AGENTES, COMUNIDADES, LUGARES, RECIEN_LLEGADA, type Agente, type GanasDePrueba } from './agentes';

export const CARPETA_CIUDAD = path.join(__dirname, 'capturas');
export const CARPETA_SESIONES_CIUDAD = path.join(__dirname, '.sesiones');
export const ARCHIVO_POBLAR = path.join(CARPETA_CIUDAD, 'poblar.json');

export function sesionDeAgente(a: Agente): string {
  return path.join(CARPETA_SESIONES_CIUDAD, `agente${a.numero}.json`);
}

/** Lo que pasó al poblar: cada intento, si salió y por qué no. */
export type Paso = { quien: string; que: string; ok: boolean; detalle?: string };
/** Las ganas que quedaron, con lo necesario para juzgar las recomendaciones. */
export type GanasCreada = {
  id: string; titulo: string; area: string; zona: string | null; comunidad: string; apuntados: number; minimo: number;
  /** Números de agente de quien organiza y de quienes se sumaron: a ellos Cerca ya no se las muestra (viven en Mi semana). */
  yaEstan: number[];
};
export type Poblado = { pasos: Paso[]; ganas: GanasCreada[]; comunidades: { slug: string; nombre: string; area: string; miembros: number[] }[] };

const PROPOSITO = 'Encuentro de prueba en un lugar público, para conocer gente con el mismo interés.';

async function clienteDe(a: Agente): Promise<SupabaseClient> {
  const { url, clave } = leerEntorno();
  const cliente = createClient(url, clave, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await cliente.auth.signInWithPassword({ email: a.correo, password: CONTRASENA });
  if (error) throw new Error(`No pudo entrar ${a.nombre}: ${error.message}`);
  return cliente;
}

/** Fecha a `dias` de hoy, a `hora` en punto de Guatemala (UTC-6). */
function dentroDe(dias: number, hora: number): Date {
  const hoy = new Date();
  return new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate() + dias, hora + 6, 0, 0));
}

function slugDe(nombre: string): string {
  return nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export default async function poblar() {
  const admin = baseLocal();
  await rm(CARPETA_CIUDAD, { recursive: true, force: true });
  await mkdir(CARPETA_CIUDAD, { recursive: true });
  await mkdir(CARPETA_SESIONES_CIUDAD, { recursive: true });

  const pasos: Paso[] = [];
  const anotar = (quien: string, que: string, error: { message: string } | null) => {
    pasos.push({ quien, que, ok: !error, ...(error ? { detalle: error.message } : {}) });
    return !error;
  };

  // 1. Cuentas, perfiles y zonas.
  const todos = [...AGENTES, RECIEN_LLEGADA];
  const ids = new Map<number, string>();
  for (const a of todos) {
    const { data, error } = await admin.auth.admin.createUser({ email: a.correo, password: CONTRASENA, email_confirm: true });
    if (error) throw new Error(`No se pudo crear a ${a.nombre}: ${error.message}`);
    ids.set(a.numero, data.user.id);
    const cliente = await clienteDe(a);
    anotar(a.nombre, 'completar su perfil', (await cliente.from('perfiles').insert({
      id: data.user.id, nombre: a.nombre, rol: a.rol, intereses: a.intereses, confirmo_mayoria_en: new Date().toISOString(),
    })).error);
    anotar(a.nombre, `elegir su zona (${a.zona})`, (await cliente.from('zonas_de_perfil').insert({ perfil_id: data.user.id, zona: a.zona })).error);
    await writeFile(sesionDeAgente(a), JSON.stringify(await iniciarSesion(a)));
  }

  // 2. Lugares públicos aprobados (los carga el equipo solo aquí, en la base de mentira).
  const lugares = new Map<string, { id: string; zona: string }>();
  for (const l of LUGARES) {
    const { data, error } = await admin.from('lugares').insert(l).select('id').single();
    if (error) throw new Error(`No se pudo crear ${l.nombre}: ${error.message}`);
    lugares.set(l.nombre, { id: (data as { id: string }).id, zona: l.zona });
  }

  // 3. Comunidades: la crea el primero, se unen los demás, publican en el muro y tiran ganas.
  const poblado: Poblado = { pasos, ganas: [], comunidades: [] };
  for (const c of COMUNIDADES) {
    const [creador, ...resto] = c.miembros.map((i) => AGENTES[i]);
    const cliente = await clienteDe(creador);
    const slug = slugDe(c.nombre);
    const { data, error } = await cliente.from('comunidades')
      .insert({ slug, nombre: c.nombre, area: c.area, descripcion: c.descripcion, color: c.color, tipo: 'abierta', forma_de_entrar: 'abierta' })
      .select('id').single();
    if (!anotar(creador.nombre, `crear "${c.nombre}"`, error)) continue;
    const comunidadId = (data as { id: string }).id;
    poblado.comunidades.push({ slug, nombre: c.nombre, area: c.area, miembros: c.miembros });

    for (const m of resto) {
      anotar(m.nombre, `unirse a "${c.nombre}"`, (await (await clienteDe(m)).from('miembros').insert({ comunidad_id: comunidadId })).error);
    }
    for (const [i, texto] of c.muro.entries()) {
      const autor = c.miembros.map((n) => AGENTES[n])[i % c.miembros.length];
      anotar(autor.nombre, `publicar en el muro de "${c.nombre}"`, (await (await clienteDe(autor)).from('publicaciones')
        .insert({ comunidad_id: comunidadId, texto, alcance: 'comunidad' })).error);
    }
    for (const g of c.ganas) {
      const organiza = g.organiza === undefined ? creador : AGENTES[g.organiza];
      const suCliente = organiza === creador ? cliente : await clienteDe(organiza);
      const creada = await tirarGanas(suCliente, organiza, comunidadId, c.nombre, c.area, g, c.miembros, lugares, anotar);
      if (creada) poblado.ganas.push(creada);
    }
  }

  await writeFile(ARCHIVO_POBLAR, JSON.stringify(poblado, null, 2));
}

/** El organizador tira unas ganas; si es su primer presencial lo aprueba el equipo; después se suman otros. */
async function tirarGanas(
  cliente: SupabaseClient, organiza: Agente, comunidadId: string, comunidad: string, area: string,
  g: GanasDePrueba, miembros: number[], lugares: Map<string, { id: string; zona: string }>,
  anotar: (quien: string, que: string, error: { message: string } | null) => boolean,
): Promise<GanasCreada | null> {
  const presencial = g.lugar !== null;
  const lugar = presencial ? lugares.get(g.lugar!) ?? null : null;
  const inicia = dentroDe(g.dias, g.hora);
  const modalidad = presencial ? 'presencial' : 'virtual';
  const { data, error } = await cliente.from('eventos').insert({
    comunidad_id: comunidadId, titulo: g.titulo, descripcion: 'Ganas de prueba de la ciudad simulada.',
    modalidad, inicia_en: inicia.toISOString(), duracion_min: 90,
    cierra_en: decisionPara(modalidad, inicia).toISOString(), minimo: g.minimo, maximo: null,
    lugar_id: lugar?.id ?? null, lugar: null, proposito: presencial ? PROPOSITO : null,
  }).select('id, revision').single();
  if (!anotar(organiza.nombre, `tirar "${g.titulo}"`, error)) return null;
  const { id, revision } = data as { id: string; revision: string };

  if (revision === 'pendiente') {
    anotar('Equipo DORA', `aprobar el primer presencial de ${organiza.nombre}`, (await baseLocal().from('eventos').update({ revision: 'aprobada' }).eq('id', id)).error);
  }
  if (!presencial) {
    anotar(organiza.nombre, 'poner el enlace de la videollamada', (await cliente.from('eventos_enlaces').insert({ evento_id: id, url: 'https://meet.example.com/prueba' })).error);
  }

  // Se suman primero los de la comunidad y, si faltan, cualquiera con ese interés.
  const candidatos = [
    ...miembros.map((i) => AGENTES[i]),
    ...AGENTES.filter((a) => a.intereses.includes(area)),
  ].filter((a, i, lista) => a.numero !== organiza.numero && lista.findIndex((b) => b.numero === a.numero) === i);
  const yaEstan = [organiza.numero];
  for (const a of candidatos.slice(0, g.seSuman)) {
    const sumado = anotar(a.nombre, `sumarse a "${g.titulo}"`, (await (await clienteDe(a)).from('inscripciones').insert({ evento_id: id })).error);
    if (sumado) yaEstan.push(a.numero);
  }

  const { data: fila } = await baseLocal().from('eventos_resumen').select('inscritos, minimo_efectivo').eq('id', id).single();
  const { inscritos, minimo_efectivo } = (fila ?? { inscritos: 0, minimo_efectivo: g.minimo }) as { inscritos: number; minimo_efectivo: number };
  return { id, titulo: g.titulo, area, zona: lugar?.zona ?? null, comunidad, apuntados: inscritos, minimo: minimo_efectivo, yaEstan };
}

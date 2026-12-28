/**
 * RECORRIDO "EL LUGAR RESPONDE" (s25-2): Uno organiza unas ganas ya armadas y toca "Avisale al lugar": el WhatsApp
 * lleva "Para confirmar con un toque: <enlace>". Uno abre su propio enlace y no ve los botones. Sin cuenta, el lugar
 * ve solo lugar, día, hora y cuántos van, y toca "Los esperamos": Dos (que va) ve "El lugar respondió: los esperan".
 * En otras ganas el lugar toca "Hoy no podemos" y Uno ve "Probemos otro lugar" con otro lugar del catálogo de la zona.
 *   WhatsApp no se abre de verdad: la prueba atrapa la ida a wa.me y lee el mensaje.
 */
import { expect, test, type Browser, type Page } from '@playwright/test';
import { capturar, sinDesborde } from './capturas';
import { baseLocal, PERSONAS, sesionDe, type Persona } from './personas';

const [UNO, DOS] = PERSONAS;
const ZONA = 'Zona del lugar que responde';
const enHoras = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();

async function abrirComo(browser: Browser, persona: Persona): Promise<Page> {
  const contexto = await browser.newContext({ storageState: sesionDe(persona) });
  return contexto.newPage();
}

/** Toca "Avisale al lugar" y devuelve la ruta /lugar/CODIGO que lleva el WhatsApp. */
async function rutaDelAviso(pagina: Page): Promise<string> {
  await pagina.context().route('https://wa.me/**', (r) => r.fulfill({ contentType: 'text/html', body: 'WhatsApp' }));
  const ida = pagina.waitForRequest((r) => r.url().startsWith('https://wa.me/'));
  await pagina.getByRole('button', { name: 'Avisale al lugar', exact: true }).click();
  const texto = new URL((await ida).url()).searchParams.get('text') ?? '';
  expect(texto).toMatch(/^Hola, somos 5 personas de DORA/);
  const enlace = texto.match(/Para confirmar con un toque: (\S+\/lugar\/[0-9a-f]{64})$/)?.[1];
  expect(enlace).toBeTruthy();
  return new URL(enlace!).pathname;
}

test('El lugar responde · confirma sin cuenta y, si no puede, quien organiza ve otro lugar de la zona', async ({ browser }) => {
  const base = baseLocal();
  const { data: lugares, error: errorLugares } = await base.from('lugares').insert([
    { nombre: 'Café que responde de prueba', tipo: 'cafe', direccion: 'Calle de prueba 1-10', zona: ZONA, latitud: 14.6, longitud: -90.5 },
    { nombre: 'Biblioteca de otra opción', tipo: 'municipal', direccion: 'Avenida de prueba 2-20', zona: ZONA, latitud: 14.61, longitud: -90.51 },
  ]).select('id, nombre');
  expect(errorLugares).toBeNull();
  const cafe = lugares!.find((l) => l.nombre.startsWith('Café'))!;
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;

  /** Unas ganas en el café a 2 días, aprobadas y con las 5 apuntadas: ya armadas. */
  async function ganasArmadas(titulo: string, horas: number): Promise<string> {
    const { data, error } = await base.from('eventos').insert({
      titulo, modalidad: 'presencial', inicia_en: enHoras(horas), cierra_en: enHoras(horas - 25), minimo: 5,
      lugar_id: cafe.id, organizador_id: idDe(UNO),
    }).select('id').single();
    expect(error).toBeNull();
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', data!.id).neq('revision', 'no_requiere')).error).toBeNull();
    for (const p of PERSONAS) {
      const fila = { evento_id: data!.id, perfil_id: idDe(p) };
      expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id' })).error).toBeNull();
    }
    return data!.id;
  }
  const siPueden = await ganasArmadas('Ajedrez con mesa guardada', 48);
  const noPueden = await ganasArmadas('Lectura que cambia de lugar', 50);

  const uno = await abrirComo(browser, UNO);
  const dos = await abrirComo(browser, DOS);
  const elLugar = await (await browser.newContext()).newPage();
  try {
    // Uno avisa al lugar: el mismo mensaje de siempre, con el enlace al final.
    await uno.goto(`/eventos/${siPueden}`);
    const ruta = await rutaDelAviso(uno);

    // Uno abre su propio enlace: no se confirma a sí mismo.
    await uno.goto(ruta);
    await expect(uno.getByText('Este enlace es para el lugar: mandáselo y que ellos respondan.')).toBeVisible();
    await expect(uno.getByRole('button', { name: 'Los esperamos' })).toHaveCount(0);

    // El lugar, sin cuenta: solo lugar, cuándo y cuántos. Ningún nombre.
    await elLugar.goto(ruta);
    await expect(elLugar.getByRole('heading', { name: 'Café que responde de prueba' })).toBeVisible();
    await expect(elLugar.getByText('5 personas', { exact: true })).toBeVisible();
    await expect(elLugar.getByText(/Prueba (Uno|Dos|Tres|Cuatro|Cinco)/)).toHaveCount(0);
    await capturar(elLugar, 'lugar-responde-1-pagina');
    await sinDesborde(elLugar);
    await elLugar.getByRole('button', { name: 'Los esperamos', exact: true }).click();
    await expect(elLugar.getByText('Listo: les avisamos que los esperan. ¡Gracias!')).toBeVisible();
    await elLugar.reload();
    await expect(elLugar.getByRole('button', { name: 'Hoy no podemos' })).toHaveCount(0);

    // Dos, que va, lo ve en el encuentro. Uno ya no ve "Avisale al lugar".
    await dos.goto(`/eventos/${siPueden}`);
    await expect(dos.getByText('El lugar respondió: los esperan')).toBeVisible();
    await capturar(dos, 'lugar-responde-2-los-esperan');
    await uno.goto(`/eventos/${siPueden}`);
    await expect(uno.getByText('El lugar respondió: los esperan')).toBeVisible();
    await expect(uno.getByRole('button', { name: 'Avisale al lugar' })).toHaveCount(0);

    // Otras ganas: el lugar no puede. Nada se cancela y Uno ve otro lugar público de la zona.
    await uno.goto(`/eventos/${noPueden}`);
    await elLugar.goto(await rutaDelAviso(uno));
    await elLugar.getByRole('button', { name: 'Hoy no podemos', exact: true }).click();
    await expect(elLugar.getByText('Listo: les avisamos que hoy no pueden. ¡Gracias!')).toBeVisible();
    await uno.goto(`/eventos/${noPueden}`);
    await expect(uno.getByText('El lugar respondió que hoy no puede')).toBeVisible();
    const otro = uno.getByRole('region', { name: 'Probemos otro lugar' });
    await expect(otro.getByText('Biblioteca de otra opción')).toBeVisible();
    await expect(otro.getByText('Café que responde de prueba')).toHaveCount(0);
    await capturar(uno, 'lugar-responde-3-probemos-otro');
    await sinDesborde(uno);
    await dos.goto(`/eventos/${noPueden}`);
    await expect(dos.getByRole('region', { name: 'Probemos otro lugar' })).toHaveCount(0);

    // Un código inventado: sin pistas.
    await elLugar.goto(`/lugar/${'0'.repeat(64)}`);
    await expect(elLugar.getByRole('heading', { name: 'Este enlace ya no sirve.' })).toBeVisible();
  } finally {
    await Promise.all([uno, dos, elLugar].map((p) => p.context().close()));
    await base.from('eventos').update({ cancelado: true }).in('id', [siPueden, noPueden]);
    await base.from('lugares').update({ activo: false }).in('id', lugares!.map((l) => l.id));
  }
});

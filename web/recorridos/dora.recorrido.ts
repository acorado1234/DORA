/**
 * RECORRIDO PRINCIPAL: el camino completo de 5 personas de prueba, paso a paso y con capturas.
 *   1. Prueba Uno llega nueva y completa su perfil.
 *   2. Crea una comunidad (y su número sale oculto).
 *   3. Cuatro personas se unen y la comunidad nace.
 *   4. Tira unas ganas en persona: quedan en revisión, una admin las aprueba en /admin/revisar,
 *      se arman y se ven en 'Lo que viene'.
 *   5. Una admin agrega un lugar público y lo apaga.
 *   6. Alguien arma unas ganas en un lugar del mapa (nace en 'Un rato (1 h)' y elige 'Un buen rato'); al aprobarse, el lugar queda en DORA.
 *   7. Otra persona propone un lugar que no sirve: se rechazan lugar y ganas, y se le explica.
 *   8. A la hora de unas ganas, alguien toca "Ya llegué" y las demás ven quién ya está.
 *   9. Ya terminadas, quienes llegaron dicen "¿Repetimos?" y quien organiza ve cuántos.
 *  10. Con 3 "Repetimos", quien organiza las arma otra vez con un toque (formulario ya lleno).
 *  11. Una comunidad "Al primer encuentro": ya nacida, quien no es parte ve el camino, no "Unirme".
 *  12. Antes de publicar, "Ya hay unas ganas así": armar las propias o sumarse a las que ya existen.
 *  13. "Te invitó Ana": el enlace que comparte alguien lleva su código y quien lo abre ve quién ya está;
 *      a quien invitó le llega el aviso y los dos ven "Van juntos" en Mi semana.
 *  14. Alguien sin cuenta abre ese enlace: ve la vista previa y "Yo también" lo lleva a entrar.
 *  15. Una admin ve los resultados de cada encuentro (sumados, llegaron, con ✓); nadie más.
 *  21. Quien organiza edita de qué se tratan sus ganas (su número sale oculto); quien se sumó lo ve, sin "Editar".
 *  22. Tres entra con su correo: le llega "Tu código para entrar a DORA" (con la cara de DORA) y entra.
 *  23. Ya terminadas, Dos (llegó) sube una foto a Recuerdos; Tres (apuntada) recibe el aviso, la ve y la reporta; Uno (no fue) no ve la sección.
 *  24. Un correo mal escrito, un enlace vencido y una página que no existe: cada aviso dice qué hacer, nunca un "404" pelado.
 *  25. De punta a punta: Uno comparte sus ganas por WhatsApp; Siete, sin cuenta, abre el enlace, toca "Yo también", entra con su correo,
 *      completa su perfil, vuelve con "Te estás sumando a…" y dice "Sí, me sumo" (es la quinta: se arma), llega, cuenta que todo bien y dice "Repetimos".
 *  26. ¿Seguís yendo?: el día antes, Dos dice "Sí, voy" en la campana; Tres dice "No puedo" y recibe un gracias;
 *      Uno (organiza) ve "1 confirmado · N sin responder" y Cuatro recibe "Quedaron pocos". Dos no ve el contador.
 *  27. Sin confirmar a las 12 h: Dos y Tres llegaron, solo Tres contestó "¿Todo bien?"; la admin ve "1 sin confirmar" y Dos no ve la página.
 *  28. ¿Ya estás en casa?: 40 min después del fin, Dos (llegó) dice "Sí, ya estoy": sale WhatsApp con el mensaje y no se le pregunta más;
 *      Tres (no marcó "Ya llegué") no ve la tarjeta; a las 12 h la admin ve solo a Cuatro sin confirmar.
 *  29. "Fuimos 6": Dos (llegó a "Café y ajedrez") toca "Compartir lo que fue": sale WhatsApp con cuántos fueron, sin nombres,
 *      y el enlace con su "Te invitó"; Uno (no fue) no ve el botón.
 *  30. Primeras ganas de tu zona: Ocho llega sin ganas y sin zona (Cerca no muestra el bloque); elige "Zona 1" en Editar perfil
 *      y arriba de Cerca ve "Estas ganas ya están esperando gente en tu zona", la más cerca de armarse primero;
 *      toca "Yo también", queda sumada en un toque y el bloque ya no sale.
 *  32. Avisale al lugar: con 4 apuntados Uno (organiza) no ve el botón; con la quinta, sí: abre WhatsApp con cuántos, día, hora y lugar,
 *      sin nombres, y "Copiar texto" copia lo mismo. Dos (se sumó) no lo ve.
 *  34. DORA instalable: el manifest pide pantalla completa y sus íconos existen; sin red, abrir Cerca muestra "Sin internet"
 *      y no el error del navegador; con sesión, la caché del teléfono no guarda ninguna página.
 *  35. Perfil en 1 minuto: Diez (nueva) ve los 4 logros pendientes, elige 3 intereses y su zona y se arma la portada;
 *      Once (con foto de Google, comunidad y un "Yo también") ve "Perfil listo" una sola vez y la tarjeta ya no sale.
 *  37. Ensayo de la beta: Catorce, sin cuenta, abre una comunidad y ve su próxima quedada ("Faltan 4"), entra con su correo,
 *      arma su portada, dice "Yo también", ve la invitación a instalar, se arma con 5, guarda en su calendario y ve cómo llegar
 *      (también en "Se armó" de Mi semana; Cinco, sin apuntarse, recibe 404), toca "Ya llegué", en casa dice "Sí, ya estoy"
 *      y, con dos llegadas antes en esa comunidad, ve una sola "¿Armás el próximo?" en "Para armar".
 *  42. Guardar en mi calendario: Dos (apuntada, ya armadas) baja el .ics con aviso 2 h antes y sin nombres; Cinco, en unas
 *      ganas a las que les falta gente, no ve el botón; pedir el calendario de ganas ajenas da 404.
 *  43. Cómo llegar: Dos (apuntada) ve 'Abrir en Maps' y 'Abrir en Waze' con las coordenadas del lugar y 'Salí con tiempo';
 *      Cuatro, que no está apuntado, no ve los botones.
 *  44. Calendario en Mi semana: Dos ve 'Guardar en mi calendario' bajo el café que se armó (paso 42) y baja su .ics;
 *      la caminata que espera gente, en 'Por armarse', no lo tiene.
 *  47. Cómo cuida DORA: alguien sin cuenta (la mamá que recibió "Avisar a alguien de confianza") abre /familias,
 *      lee las 5 frases y los 3 pasos de un encuentro, y nadie la manda a entrar.
 *  49. Toque inmediato: Tres toca "Yo también" y el botón y el contador cambian antes de que responda el servidor;
 *      en otras ganas que cerraron mientras las miraba, el botón vuelve y dice por qué.
 * Los pasos dependen del anterior, por eso van en serie.
 */
import { devices, expect, test, type Browser, type Page } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { capturar as guardarCaptura, sinDesborde } from './capturas';
import { baseLocal, CONTRASENA, iniciarSesion, PERSONA_NUEVA, PERSONAS, sesionDe, ultimoCorreoDe, type Persona, horasDesdeAhora } from './personas';
import { CORREO_TRAE_CODIGO } from '../src/dominio/acceso';
import { LUGAR_DE_PRUEBA } from './preparar';
import { FRASES_QUE_CUIDAN, PASOS_DE_UN_ENCUENTRO } from '../src/dominio/familias';
import { ideasParaPersona } from '../src/dominio/ideas';

test.describe.configure({ mode: 'serial' });

const [UNO, ...OTRAS] = PERSONAS;
let numeroCaptura = 0;
let slugComunidad = '';
let urlEncuentro = '';

/** Guarda una captura de toda la pantalla con un número de orden, para leerlas como historia. */
async function capturar(pagina: Page, nombre: string) {
  numeroCaptura += 1;
  const archivo = `${String(numeroCaptura).padStart(2, '0')}-${nombre}`;
  await guardarCaptura(pagina, archivo);
}

/** Nunca una pantalla vacía sin salida: cada estado vacío trae al menos un botón que lleva a algo. */
async function vacioConCamino(pagina: Page) {
  const vacio = pagina.locator('[data-vacio]').first();
  await expect(vacio).toBeVisible();
  await expect(vacio.getByRole('link').first()).toBeVisible();
}

async function abrirComo(browser: Browser, persona: Persona): Promise<Page> {
  const contexto = await browser.newContext({ storageState: sesionDe(persona) });
  return contexto.newPage();
}

/** Igual, pero con el teléfono en un lugar (permiso de ubicación dado) o sin permiso (null). */
async function abrirConUbicacion(browser: Browser, persona: Persona, ubicacion: { latitude: number; longitude: number } | null): Promise<Page> {
  const contexto = await browser.newContext({
    storageState: sesionDe(persona),
    ...(ubicacion ? { geolocation: ubicacion, permissions: ['geolocation'] } : { permissions: [] }),
  });
  return contexto.newPage();
}

/** Vuelve admin a una persona (directo en la base local, como lo hace Adrián en Supabase). Devuelve cómo deshacerlo. */
/**
 * Quien marcó "Ya llegué" ve primero "¿Ya estás en casa?" si es la hora (30 min a 12 h después del fin).
 * Espera a que salga una de las dos tarjetas (no adivina con networkidle). "Todavía no" cierra
 * la de casa y deja el "¿Todo bien?" de siempre; si salió directo el "¿Todo bien?", no hace nada.
 */
async function todaviaNoEstoyEnCasa(pagina: Page, titulo: string) {
  const enCasa = pagina.getByRole('form', { name: '¿Ya estás en casa?' }).filter({ hasText: titulo });
  const todoBien = pagina.getByRole('form', { name: '¿Todo bien?' }).filter({ hasText: titulo });
  await expect(enCasa.or(todoBien).first()).toBeVisible();
  // Un toque antes de que la página despierte (hidratación) se pierde: se repite hasta que la tarjeta se cierra.
  await expect(async () => {
    if (await enCasa.isVisible()) await enCasa.getByRole('button', { name: 'Todavía no' }).click();
    await expect(enCasa).toBeHidden({ timeout: 1000 });
  }).toPass();
}

async function hacerAdmin(persona: Persona): Promise<() => Promise<void>> {
  const base = baseLocal();
  const { data: perfil } = await base.from('perfiles').select('id').eq('nombre', persona.nombre).single();
  expect(perfil).not.toBeNull();
  const { error } = await base.from('admins').insert({ perfil_id: perfil!.id });
  expect(error).toBeNull();
  return async () => { await base.from('admins').delete().eq('perfil_id', perfil!.id); };
}

/** Un día dentro de tantos días, en hora de Guatemala (AAAA-MM-DD). Con 3 o más quedan más de 24 h para decidir. */
function diaDentroDe(dias: number): string {
  const dia = new Date(Date.now() + dias * 24 * 3_600_000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guatemala' }).format(dia);
}

test('0 · la portada y las condiciones hablan de ganas (palabras de DORA)', async ({ browser }) => {
  const pagina = await (await browser.newContext()).newPage();
  await pagina.goto('/');
  await expect(pagina.getByText('Ganas que se arman')).toBeVisible();
  await expect(pagina.getByText(/eventos?\b/i)).toHaveCount(0);
  await capturar(pagina, 'portada');
  await sinDesborde(pagina);
  await pagina.goto('/condiciones');
  await expect(pagina.getByRole('heading', { name: 'Comunidades, ganas e instituciones' })).toBeVisible();
  await capturar(pagina, 'condiciones');
});

test('1 · una persona nueva completa su perfil y llega a Inicio', async ({ browser }) => {
  const pagina = await abrirComo(browser, UNO);
  await pagina.goto('/bienvenida');
  await pagina.getByLabel('Tu nombre').fill(UNO.nombre);
  await pagina.getByLabel('Tecnología e IA').check();
  await pagina.getByLabel('Deporte').check();
  await pagina.getByLabel(/Tengo 18 años o más/).check();
  await capturar(pagina, 'bienvenida');
  await sinDesborde(pagina);
  await pagina.getByRole('button', { name: 'Entrar a DORA' }).click();
  // Paso opcional (s26-3): "Subí lo que ya hiciste", con "Después" siempre a la vista; nunca traba la entrada.
  await expect(pagina).toHaveURL(/\/bienvenida\/salidas$/);
  await expect(pagina.getByRole('heading', { name: 'Subí lo que ya hiciste' })).toBeVisible();
  await expect(pagina.getByRole('link', { name: 'Después' })).toBeInViewport();
  await capturar(pagina, 'paso-salidas');
  await sinDesborde(pagina);
  await pagina.getByRole('link', { name: 'Después' }).click();
  await expect(pagina).toHaveURL(/\/inicio$/);
  // Nunca vacío: sin comunidades, el camino es explorar o crear una.
  await expect(pagina.getByText('Todavía no estás en ninguna comunidad')).toBeVisible();
  await expect(pagina.getByText(/Muy pronto/)).toHaveCount(0);
  // Cerca nunca está vacío: invita a tirar las primeras ganas.
  const cerca = pagina.getByRole('region', { name: 'Cerca' });
  await expect(cerca.getByText('Nadie ha tirado ganas por aquí todavía')).toBeVisible();
  // Arriba, "Ideas para esta semana": primero las del momento de Guatemala (si hay uno), después sus intereses
  // (Tecnología e IA y Deporte), cada una marcada "Idea", sin personas ni "Faltan N" ni "Yo también".
  const ideas = cerca.getByRole('region', { name: 'Ideas para esta semana' });
  await expect(ideas.getByRole('listitem')).toHaveCount(5);
  await expect(ideas.getByText('Idea', { exact: true })).toHaveCount(5);
  await expect(ideas.getByRole('listitem').first()).toContainText(`¿${ideasParaPersona(['tecnologia', 'deporte'])[0].titulo}?`);
  await expect(ideas.getByText('¿Probar herramientas de IA en grupo?')).toBeVisible();
  await expect(ideas.getByText('¿Correr 5 km?')).toBeVisible();
  await expect(ideas.getByText(/Faltan|Yo también/)).toHaveCount(0);
  await expect(ideas.getByRole('button', { name: 'Yo también' })).toHaveCount(0);
  await sinDesborde(pagina);
  await expect(cerca.getByRole('link', { name: 'Tengo ganas de…' })).toHaveAttribute('href', '/ganas/nueva');
  const barra = pagina.getByRole('navigation', { name: 'Principal' });
  await expect(barra.getByRole('link', { name: 'Cerca' })).toHaveAttribute('aria-current', 'page');
  await expect(barra.getByRole('link', { name: 'Mi semana' })).toBeVisible();
  await capturar(pagina, 'inicio');

  // Mi semana nunca queda vacía: dice qué hacer.
  await pagina.goto('/semana');
  await expect(pagina.getByText('Tu semana está libre')).toBeVisible();
  await vacioConCamino(pagina);
  await capturar(pagina, 'mi-semana-libre');
  await sinDesborde(pagina);

  // "+" sin comunidades (ni una a la que entrar): los dos caminos para empezar.
  await pagina.goto('/ganas/nueva');
  await expect(pagina.getByText('Primero unite a una comunidad')).toBeVisible();
  await expect(pagina.getByRole('link', { name: 'Crear una comunidad' })).toHaveAttribute('href', '/comunidades/nueva');
  await expect(pagina.getByRole('link', { name: 'Ver las que están por nacer' })).toHaveAttribute('href', '/comunidades');
  await capturar(pagina, 'mas-sin-comunidades');
  await sinDesborde(pagina);

  // Comunidades, sin ninguna todavía: el camino es crear la primera.
  await pagina.goto('/comunidades');
  await expect(pagina.getByText('Todavía no hay comunidades')).toBeVisible();
  await vacioConCamino(pagina);
  await capturar(pagina, 'comunidades-sin-nada');
  await sinDesborde(pagina);

  // Avisos: si no hay ninguno, también ofrece a dónde ir.
  await pagina.goto('/avisos');
  if (await pagina.locator('[data-vacio]').count()) await vacioConCamino(pagina);
  await sinDesborde(pagina);
  await pagina.context().close();
});

test('2 · crea una comunidad y su número sale oculto', async ({ browser }) => {
  const pagina = await abrirComo(browser, UNO);
  await pagina.goto('/comunidades/nueva');
  await pagina.getByLabel('Nombre', { exact: true }).fill('Ajedrez de prueba');
  await pagina.getByLabel('¿De qué se trata?').selectOption({ label: 'Deporte' });
  await pagina.getByLabel(/Contá en una frase/).fill('Partidas los sábados. Info al 5555-1234');
  await expect(pagina.getByText('Ese número no se va a ver')).toBeVisible();
  await capturar(pagina, 'crear-comunidad-con-aviso');
  await pagina.getByRole('button', { name: 'Crear comunidad' }).click();
  await pagina.waitForURL((u) => /^\/comunidades\/[^/]+$/.test(u.pathname) && !u.pathname.endsWith('/nueva'));
  slugComunidad = new URL(pagina.url()).pathname.split('/').pop()!;
  await expect(pagina.getByText('[número oculto]')).toBeVisible();
  await expect(pagina.getByText('5555-1234')).toHaveCount(0);
  await capturar(pagina, 'sala-de-espera');
  await sinDesborde(pagina);
  await pagina.context().close();
});

test('3 · cuatro personas se unen y la comunidad nace', async ({ browser }) => {
  for (const persona of OTRAS) {
    const pagina = await abrirComo(browser, persona);
    await pagina.goto(`/comunidades/${slugComunidad}`);
    await pagina.getByRole('button', { name: 'Unirme' }).click();
    await expect(pagina.getByRole('button', { name: 'Salir' })).toBeVisible();
    if (persona === OTRAS.at(-1)) await capturar(pagina, `se-une-${persona.numero}`);
    await pagina.context().close();
  }
  const pagina = await abrirComo(browser, UNO);
  await pagina.goto(`/comunidades/${slugComunidad}`);
  await expect(pagina.getByText('Ajedrez de prueba nació')).toBeVisible();
  await capturar(pagina, 'nacio');
  await pagina.getByRole('button', { name: 'Entrar', exact: true }).click();
  await capturar(pagina, 'comunidad-nacida');
  await sinDesborde(pagina);

  // En Inicio ya aparece su comunidad, lista para tirar unas ganas.
  await pagina.goto('/inicio');
  const tuyas = pagina.getByRole('list', { name: 'Tus comunidades' });
  await expect(tuyas.getByText('Ajedrez de prueba')).toBeVisible();
  await expect(tuyas.getByText('Ya nació · tirá unas ganas')).toBeVisible();
  await capturar(pagina, 'inicio-con-comunidad');
  await sinDesborde(pagina);

  // "+" desde cualquier lado (la barra de abajo): elige la comunidad y abre "Tengo ganas de…".
  await pagina.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Tengo ganas de…' }).click();
  await expect(pagina).toHaveURL(/\/ganas\/nueva$/);
  await expect(pagina.getByText('¿Con qué comunidad?')).toBeVisible();
  await capturar(pagina, 'mas-elegir-comunidad');
  await sinDesborde(pagina);
  await pagina.getByRole('list', { name: 'Tus comunidades' }).getByRole('link', { name: /Ajedrez de prueba/ }).click();
  await expect(pagina.getByText('¿Qué te gustaría hacer?')).toBeVisible();
  await pagina.context().close();
});

test('4 · tira unas ganas en persona, se revisan y se arman', async ({ browser }) => {
  const pagina = await abrirComo(browser, UNO);
  await pagina.goto(`/comunidades/${slugComunidad}`);
  // Si es su primera visita después del nacimiento, primero ve la celebración.
  await pagina.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 5_000 }).catch(() => {});
  // El de la comunidad (la barra de abajo también tiene "Tengo ganas de…").
  await pagina.getByRole('main').getByRole('link', { name: 'Tengo ganas de…' }).click();
  await expect(pagina.getByText('¿Qué te gustaría hacer?')).toBeVisible();
  await pagina.getByLabel('Nombre', { exact: true }).fill('Partida del sábado');
  await pagina.getByLabel('En persona').check();
  await pagina.getByLabel('Lugar', { exact: true }).fill('Biblioteca');
  await pagina.getByRole('list', { name: 'En DORA' }).getByRole('button', { name: new RegExp(LUGAR_DE_PRUEBA) }).click();
  await expect(pagina.getByRole('button', { name: 'Cambiar' })).toBeVisible();
  await pagina.getByLabel('Punto de encuentro (opcional)').fill('Mesa del fondo, tablero amarillo');
  await pagina.getByLabel('¿Por qué y para quién es?').fill('Jugar en grupo, para quienes están empezando.');
  await pagina.getByLabel('Día', { exact: true }).fill(diaDentroDe(3));
  await pagina.getByLabel('Hora', { exact: true }).fill('10:00');
  // ¿Cuánto gasto? es obligatorio: sin elegir no publica.
  await pagina.getByRole('button', { name: 'Publicar' }).click();
  await expect(pagina.getByText('Elegí cuánto se gasta más o menos.')).toBeVisible();
  await pagina.getByLabel('Medio · Q50 a Q150').check();
  await capturar(pagina, 'armar-encuentro');
  await sinDesborde(pagina);
  await pagina.getByRole('button', { name: 'Publicar' }).click();
  await expect(pagina).toHaveURL(/\/eventos\/[0-9a-f-]{36}$/);
  await expect(pagina.getByText('Cuánto gastás aprox.: Medio · Q50 a Q150')).toBeVisible();
  urlEncuentro = new URL(pagina.url()).pathname;
  await expect(pagina.getByText('En revisión')).toBeVisible();
  await capturar(pagina, 'encuentro-en-revision');

  // Quien no es admin no puede revisar.
  const dos = await abrirComo(browser, PERSONAS[1]);
  await dos.goto('/admin/revisar');
  await expect(dos.getByText('Esta página no está disponible')).toBeVisible();
  await dos.context().close();

  // Una persona de DORA lo revisa en /admin/revisar y lo aprueba.
  const quitarAdmin = await hacerAdmin(PERSONAS[4]);
  try {
    const admin = await abrirComo(browser, PERSONAS[4]);
    await admin.goto('/admin/revisar');
    const porRevisar = admin.getByRole('list', { name: 'Encuentros por revisar' });
    await expect(porRevisar.getByText('Partida del sábado')).toBeVisible();
    await expect(porRevisar.getByText('Recién llegó · quedan 24 h')).toBeVisible();
    await expect(porRevisar.getByText(UNO.nombre)).toBeVisible();
    await capturar(admin, 'admin-por-revisar');
    await sinDesborde(admin);
    await admin.getByRole('button', { name: 'Aprobar Partida del sábado' }).click();
    await expect(admin.getByText('Nada por revisar')).toBeVisible();
    await capturar(admin, 'admin-nada-por-revisar');
    await admin.context().close();
  } finally {
    await quitarAdmin();
  }

  // Aprobado: ya lo ve alguien más en la comunidad.
  const tres = await abrirComo(browser, PERSONAS[2]);
  await tres.goto(`/comunidades/${slugComunidad}`);
  await tres.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 5_000 }).catch(() => {});
  await expect(tres.getByText('Partida del sábado')).toBeVisible();
  await tres.context().close();

  // Quien lo armó ya va: la aprobación lo apuntó solo.
  await pagina.goto(urlEncuentro);
  await expect(pagina.getByRole('button', { name: 'Ya no voy' })).toBeVisible();
  await capturar(pagina, 'organizador-ya-apuntado');

  for (const persona of PERSONAS.filter((p) => p !== UNO)) {
    const p = await abrirComo(browser, persona);
    await p.goto(urlEncuentro);
    // El punto de encuentro solo se ve después de sumarse.
    await expect(p.getByText('Mesa del fondo, tablero amarillo')).toHaveCount(0);
    await expect(p.getByText('El punto de encuentro se ve al sumarte.')).toBeVisible();
    await p.getByRole('button', { name: 'Yo también' }).click();
    await expect(p.getByRole('button', { name: 'Ya no voy' })).toBeVisible();
    await expect(p.getByText('Punto de encuentro: Mesa del fondo, tablero amarillo')).toBeVisible();
    if (persona === PERSONAS[2]) {
      // Van 3 de 5: a quien ya va le sale "Traé a alguien".
      await expect(p.getByText('Faltan 2 para armarla.')).toBeVisible();
      await expect(p.getByRole('link', { name: 'Invitar', exact: true })).toHaveAttribute('href', /wa\.me/);
      await capturar(p, 'trae-a-alguien');
      await sinDesborde(p);
    }
    await p.context().close();
  }
  await pagina.reload();
  await expect(pagina.getByText('Se armó')).toBeVisible();
  await capturar(pagina, 'ganas-se-armo');

  // La campana avisa: "Se armó" (y antes, "Ganas aprobadas").
  await pagina.getByRole('link', { name: /^Avisos, \d+ sin leer$/ }).click();
  const avisos = pagina.getByRole('list', { name: 'Avisos' });
  await expect(avisos.getByText('Se armó: Partida del sábado')).toBeVisible();
  await expect(avisos.getByText('Ganas aprobadas: Partida del sábado')).toBeVisible();
  await capturar(pagina, 'avisos');
  await sinDesborde(pagina);
  await pagina.reload();
  await expect(pagina.getByRole('link', { name: 'Avisos', exact: true })).toBeVisible();
  await pagina.goto(urlEncuentro);
  await sinDesborde(pagina);

  await pagina.goto(`/comunidades/${slugComunidad}`);
  await expect(pagina.getByRole('heading', { name: 'Lo que viene' })).toBeVisible();
  await expect(pagina.getByText('Partida del sábado')).toBeVisible();
  await capturar(pagina, 'lo-que-viene');
  await sinDesborde(pagina);

  // Y en Mi semana, en "Se armó", con su comunidad.
  await pagina.goto('/semana');
  const seArmo = pagina.getByRole('region', { name: 'Se armó' });
  await expect(seArmo.getByText('Partida del sábado')).toBeVisible();
  await expect(seArmo.getByText('Ajedrez de prueba')).toBeVisible();
  await expect(pagina.getByRole('region', { name: 'Por armarse' })).toHaveCount(0);
  await capturar(pagina, 'mi-semana');
  await sinDesborde(pagina);
});

test('5 · una admin agrega un lugar público y lo apaga', async ({ browser }) => {
  const CINCO = PERSONAS[4];
  const LUGAR_NUEVO = 'Café de prueba';

  // Quien no es admin no ve nada del panel.
  const dos = await abrirComo(browser, PERSONAS[1]);
  await dos.goto('/admin/lugares');
  await expect(dos.getByText('Esta página no está disponible')).toBeVisible();
  await capturar(dos, 'admin-no-disponible');
  await dos.context().close();

  const quitarAdmin = await hacerAdmin(CINCO);

  try {
    const pagina = await abrirComo(browser, CINCO);
    await pagina.goto('/admin/lugares');
    await expect(pagina.getByRole('heading', { name: 'Lugares públicos' })).toBeVisible();
    await pagina.getByRole('button', { name: 'Agregar al catálogo' }).click();
    await expect(pagina.getByText('Escribí la zona o el municipio.')).toBeVisible();

    await pagina.getByLabel('Nombre del lugar').fill(LUGAR_NUEVO);
    await pagina.getByLabel('Tipo').selectOption({ label: 'Café o restaurante' });
    await pagina.getByLabel('Dirección').fill('Dirección de prueba, zona 10');
    await pagina.getByLabel('Zona o municipio').fill('Zona 10');
    await pagina.getByLabel(/compre algo/).check();
    await pagina.getByRole('button', { name: 'Agregar al catálogo' }).click();
    await expect(pagina.getByText(`Listo: ${LUGAR_NUEVO} ya está en el catálogo.`)).toBeVisible();
    const lista = pagina.getByRole('list', { name: 'Lugares del catálogo' });
    await expect(lista.getByText(LUGAR_NUEVO)).toBeVisible();
    await capturar(pagina, 'admin-lugar-agregado');
    await sinDesborde(pagina);

    await pagina.getByRole('button', { name: `Apagar ${LUGAR_NUEVO}` }).click();
    await expect(pagina.getByRole('button', { name: `Encender ${LUGAR_NUEVO}` })).toBeVisible();
    await capturar(pagina, 'admin-lugar-apagado');
    await pagina.context().close();

    // Apagado, ya no aparece al armar un encuentro.
    const uno = await abrirComo(browser, UNO);
    await uno.goto(`/comunidades/${slugComunidad}/eventos/nuevo`);
    await uno.getByLabel('En persona').check();
    await uno.getByLabel('Lugar', { exact: true }).fill('de prueba');
    const enDora = uno.getByRole('list', { name: 'En DORA' });
    await expect(enDora.getByText(LUGAR_DE_PRUEBA)).toBeVisible();
    await expect(enDora.getByText(LUGAR_NUEVO, { exact: true })).toHaveCount(0);
    await uno.context().close();
  } finally {
    await quitarAdmin();
  }
});

test('6 · arma unas ganas en un lugar del mapa y, al aprobarse, el lugar queda para todos', async ({ browser }) => {
  const DOS = PERSONAS[1];
  const LUGAR_DEL_MAPA = 'Café del Mapa de prueba';
  const GANAS = 'Café y ajedrez';

  const dos = await abrirComo(browser, DOS);
  await dos.goto(`/comunidades/${slugComunidad}/eventos/nuevo`);
  await expect(dos.getByText('¿Qué te gustaría hacer?')).toBeVisible();
  await dos.getByLabel('Nombre', { exact: true }).fill(GANAS);
  await dos.getByLabel('En persona').check();
  // 'Un rato': en persona con gente nueva nace de 1 hora, y se cambia con un toque.
  await expect(dos.getByLabel('Un rato (1 h)')).toBeChecked();
  await dos.getByLabel('Un buen rato (2 h)').check();
  await expect(dos.getByLabel('Un buen rato (2 h)')).toBeChecked();
  await expect(dos.getByLabel('Un rato (1 h)')).not.toBeChecked();
  await capturar(dos, 'ganas-cuanto-rato');
  await sinDesborde(dos);
  await dos.getByLabel('Lugar', { exact: true }).fill('Café del Mapa');
  const delMapa = dos.getByRole('list', { name: 'En el mapa' });
  await expect(delMapa.getByText(LUGAR_DEL_MAPA)).toBeVisible();
  await expect(dos.getByRole('link', { name: '© OpenStreetMap' })).toBeVisible();
  await capturar(dos, 'buscador-mapa');
  await sinDesborde(dos);
  await delMapa.getByRole('button', { name: new RegExp(LUGAR_DEL_MAPA) }).click();
  await expect(dos.getByText(/Lugar nuevo en DORA/)).toBeVisible();
  await capturar(dos, 'lugar-del-mapa-elegido');
  await dos.getByLabel('¿Por qué y para quién es?').fill('Jugar ajedrez con café, para quienes quieren practicar.');
  await dos.getByLabel('Día', { exact: true }).fill(diaDentroDe(3));
  await dos.getByLabel('Hora', { exact: true }).fill('11:00');
  await dos.getByLabel('Gratis').check();
  await dos.getByRole('button', { name: 'Publicar' }).click();
  await expect(dos).toHaveURL(/\/eventos\/[0-9a-f-]{36}$/);
  await expect(dos.getByText('En revisión')).toBeVisible();
  await expect(dos.getByText(LUGAR_DEL_MAPA).first()).toBeVisible();
  // 'Un rato' (2/2): la primera línea dice cuánto dura y cuándo.
  await expect(dos.getByText(/^Dos horas · \S+ 11 a\. m\.$/)).toBeVisible();
  await capturar(dos, 'ganas-en-lugar-nuevo');
  await dos.context().close();

  // Mientras se revisa, para las demás personas todavía no está en DORA.
  const tres = await abrirComo(browser, PERSONAS[2]);
  await tres.goto(`/comunidades/${slugComunidad}/eventos/nuevo`);
  await tres.getByLabel('En persona').check();
  await tres.getByLabel('Lugar', { exact: true }).fill('Café del Mapa');
  await expect(tres.getByRole('list', { name: 'En el mapa' }).getByText(LUGAR_DEL_MAPA)).toBeVisible();
  await expect(tres.getByRole('list', { name: 'En DORA' })).toHaveCount(0);

  const quitarAdmin = await hacerAdmin(PERSONAS[4]);
  try {
    const admin = await abrirComo(browser, PERSONAS[4]);
    await admin.goto('/admin/revisar');
    const porRevisar = admin.getByRole('list', { name: 'Encuentros por revisar' });
    await expect(porRevisar.getByText('Lugar nuevo')).toBeVisible();
    await expect(porRevisar.getByRole('link', { name: 'Ver en el mapa' })).toHaveAttribute('href', /openstreetmap\.org\/node\//);
    await capturar(admin, 'admin-lugar-nuevo');
    await sinDesborde(admin);
    await admin.getByRole('button', { name: `Aprobar ${GANAS}` }).click();
    await expect(admin.getByText('Nada por revisar')).toBeVisible();
    await admin.context().close();
  } finally {
    await quitarAdmin();
  }

  // Aprobado: el lugar ya es de DORA para todos.
  await tres.reload();
  await tres.getByLabel('En persona').check();
  await tres.getByLabel('Lugar', { exact: true }).fill('Café del Mapa');
  await expect(tres.getByRole('list', { name: 'En DORA' }).getByText(LUGAR_DEL_MAPA)).toBeVisible();
  await expect(tres.getByRole('list', { name: 'En el mapa' })).toHaveCount(0);
  await capturar(tres, 'lugar-del-mapa-en-dora');
  await sinDesborde(tres);

  // Y como Tres todavía no dijo "Yo también", esas ganas le salen en Cerca.
  await tres.goto('/inicio');
  const cerca = tres.getByRole('region', { name: 'Cerca' });
  await expect(cerca.getByText(GANAS)).toBeVisible();
  await expect(cerca.getByRole('link', { name: new RegExp(GANAS) }).getByText(/^Dos horas · /)).toBeVisible();
  await capturar(tres, 'cerca');
  await sinDesborde(tres);
  await tres.context().close();
});

test('7 · un lugar del mapa que no sirve se rechaza junto con sus ganas', async ({ browser }) => {
  const CUATRO = PERSONAS[3];
  const GANAS = 'Lectura en grupo';

  const cuatro = await abrirComo(browser, CUATRO);
  await cuatro.goto(`/comunidades/${slugComunidad}/eventos/nuevo`);
  await cuatro.getByLabel('Nombre', { exact: true }).fill(GANAS);
  await cuatro.getByLabel('En persona').check();
  await cuatro.getByLabel('Lugar', { exact: true }).fill('Biblioteca del Mapa');
  await cuatro.getByRole('list', { name: 'En el mapa' }).getByRole('button', { name: /Biblioteca del Mapa de prueba/ }).click();
  await cuatro.getByLabel('¿Por qué y para quién es?').fill('Leer juntos un libro al mes, para quienes quieren retomar la lectura.');
  await cuatro.getByLabel('Día', { exact: true }).fill(diaDentroDe(3));
  await cuatro.getByLabel('Hora', { exact: true }).fill('16:00');
  await cuatro.getByLabel('Gratis').check();
  await cuatro.getByRole('button', { name: 'Publicar' }).click();
  // En esta comunidad ya hay unas ganas a medio armar ("Café y ajedrez"): DORA ofrece sumarse; Cuatro arma las suyas.
  await cuatro.getByRole('region', { name: 'Ya hay unas ganas así' }).getByRole('button', { name: 'Armar las mías' }).click();
  await expect(cuatro).toHaveURL(/\/eventos\/[0-9a-f-]{36}$/);
  await expect(cuatro.getByText(/El lugar es nuevo en DORA/)).toBeVisible();
  const urlGanas = new URL(cuatro.url()).pathname;

  const quitarAdmin = await hacerAdmin(PERSONAS[4]);
  try {
    const admin = await abrirComo(browser, PERSONAS[4]);
    await admin.goto('/admin/revisar');
    await admin.getByRole('button', { name: `Rechazar el lugar de ${GANAS}` }).click();
    await expect(admin.getByText('Nada por revisar')).toBeVisible();
    await admin.context().close();
  } finally {
    await quitarAdmin();
  }

  await cuatro.goto(urlGanas);
  await expect(cuatro.getByText(/Ese lugar no se aprobó para DORA/)).toBeVisible();
  await capturar(cuatro, 'lugar-rechazado');
  await sinDesborde(cuatro);
  await cuatro.context().close();
});

test('8 · a la hora de las ganas, "Ya llegué" y quiénes ya están', async ({ browser }) => {
  const [DOS, TRES] = [PERSONAS[1], PERSONAS[2]];
  const base = baseLocal();
  const { data: ganas } = await base.from('eventos').select('id').eq('titulo', 'Café y ajedrez').single();
  const { data: tres } = await base.from('perfiles').select('id').eq('nombre', TRES.nombre).single();
  expect(ganas && tres).toBeTruthy();
  // Tres se suma mientras todavía se puede; después, las ganas "empiezan" en 10 minutos.
  expect((await base.from('inscripciones').insert({ evento_id: ganas!.id, perfil_id: tres!.id })).error).toBeNull();
  const inicia = new Date(Date.now() + 10 * 60_000);
  const cierra = new Date(inicia.getTime() - 24 * 3_600_000);
  expect((await base.from('eventos').update({ inicia_en: inicia.toISOString(), cierra_en: cierra.toISOString() }).eq('id', ganas!.id)).error).toBeNull();

  // Dos está en el café (a ~15 m del lugar de prueba): su llegada queda verificada por el teléfono.
  const dos = await abrirConUbicacion(browser, DOS, { latitude: 14.6201, longitude: -90.5101 });
  await dos.goto(`/eventos/${ganas!.id}`);
  await dos.getByRole('button', { name: 'Ya llegué' }).click();
  await expect(dos.getByText(/^Llegaste\. Sello n\.º \d+$/)).toBeVisible();
  await capturar(dos, 'ya-llegue');
  await sinDesborde(dos);
  await dos.context().close();

  // Tres no da permiso de ubicación: ve a Dos con ✓, y su propia llegada cuenta igual, sin ✓.
  const pagina = await abrirConUbicacion(browser, TRES, null);
  await pagina.goto(`/eventos/${ganas!.id}`);
  // Deja su seña para que lo encuentren.
  await pagina.getByLabel('Tu seña (opcional)').fill('camisa roja, mochila verde');
  await pagina.getByRole('button', { name: 'Guardar' }).click();
  await expect(pagina.getByText('Listo.')).toBeVisible();
  // Puede avisarle a alguien de confianza por WhatsApp adónde va, con su enlace de "Seguí mi encuentro" (DORA no guarda el contacto).
  // WhatsApp no se abre de verdad: se atrapa la ida a wa.me y se lee el mensaje.
  await pagina.context().route('https://wa.me/**', (r) => r.fulfill({ contentType: 'text/html', body: 'WhatsApp' }));
  const idaAWhatsApp = pagina.waitForRequest((r) => r.url().startsWith('https://wa.me/'));
  await pagina.getByRole('button', { name: 'Avisar a alguien de confianza', exact: true }).click();
  const confianza = (await idaAWhatsApp).url();
  expect(new URL(confianza).searchParams.get('text') ?? '').toMatch(/^Voy a Café y ajedrez \(DORA\) .* Si no te escribo para las \d{1,2}:\d{2}, llamame\. Así cuida DORA: https?:\/\/[^ ]+\/familias Seguí cómo voy acá: https?:\/\/[^ ]+\/sigo\/[0-9a-f]{64}$/);
  await pagina.goto(`/eventos/${ganas!.id}`);
  await expect(pagina.getByText('Ya está aquí: Prueba D. ✓')).toBeVisible();
  // Tres viene por primera vez a esta comunidad: sabe quién lo recibe.
  await expect(pagina.getByText('Te recibe Prueba D.')).toBeVisible();
  await expect(pagina.getByText('Es tu primera vez: Prueba sabe que venís.')).toBeVisible();
  await capturar(pagina, 'ya-estan-aqui');
  await sinDesborde(pagina);
  await pagina.getByRole('button', { name: 'Ya llegué' }).click();
  await expect(pagina.getByText(/^Llegaste\. Sello n\.º \d+$/)).toBeVisible();
  await pagina.context().close();

  const otraVez = await abrirComo(browser, DOS);
  await otraVez.goto(`/eventos/${ganas!.id}`);
  await expect(otraVez.getByText('Ya está aquí: Prueba T.', { exact: true })).toBeVisible();
  // Cerca de la hora, ve la seña de Tres.
  await expect(otraVez.getByRole('list', { name: 'Señas' }).getByText('camisa roja, mochila verde')).toBeVisible();
  // Quien organiza ve quién viene por primera vez y, como ya llegó, le da la bienvenida.
  const primeraVez = otraVez.getByRole('list', { name: 'Primera vez' });
  await expect(primeraVez.getByText('Prueba T.')).toBeVisible();
  await capturar(otraVez, 'primera-vez');
  await sinDesborde(otraVez);
  await primeraVez.getByRole('button', { name: 'Dar la bienvenida a Prueba T.' }).click();
  await expect(primeraVez.getByText('✓ Bienvenida')).toBeVisible();
  await otraVez.context().close();

  // A Tres le llega el aviso.
  const avisos = await abrirComo(browser, TRES);
  await avisos.goto('/avisos');
  await expect(avisos.getByText('Te dieron la bienvenida en Café y ajedrez. Ya sos parte de la comunidad.')).toBeVisible();
  await capturar(avisos, 'aviso-bienvenida');
  await avisos.context().close();
});

test('9 · ya terminadas, "¿Repetimos?" y quien organiza ve cuántos', async ({ browser }) => {
  const [DOS, TRES] = [PERSONAS[1], PERSONAS[2]];
  const base = baseLocal();
  const { data: ganas } = await base.from('eventos').select('id').eq('titulo', 'Café y ajedrez').single();
  // Las ganas del recorrido 8 terminaron hace una hora.
  const inicia = new Date(Date.now() - 3 * 3_600_000);
  const cierra = new Date(inicia.getTime() - 24 * 3_600_000);
  expect((await base.from('eventos').update({ inicia_en: inicia.toISOString(), cierra_en: cierra.toISOString() }).eq('id', ganas!.id)).error).toBeNull();
  const url = `/eventos/${ganas!.id}`;

  const tres = await abrirComo(browser, TRES);
  await tres.goto(url);
  const repetimos = tres.getByRole('form', { name: '¿Repetimos?' });
  await repetimos.getByRole('button', { name: 'Esta vez no' }).click();
  await expect(tres.getByText('Te avisamos si lo armamos otra vez.')).toBeVisible();
  await repetimos.getByRole('button', { name: 'Repetimos' }).click();
  await expect(repetimos.getByRole('button', { name: 'Repetimos' })).toHaveAttribute('aria-pressed', 'true');
  await capturar(tres, 'repetimos');
  await sinDesborde(tres);
  await tres.context().close();

  // Quien organiza (Dos) ve cuántos, nunca quién; también vota porque llegó.
  const dos = await abrirComo(browser, DOS);
  await dos.goto(url);
  await expect(dos.getByText('1 persona quiere repetir')).toBeVisible();
  await dos.getByRole('form', { name: '¿Repetimos?' }).getByRole('button', { name: 'Repetimos' }).click();
  await expect(dos.getByText('2 quieren repetir')).toBeVisible();
  await capturar(dos, 'repetimos-organizador');
  await dos.context().close();

  // Quien no fue no ve nada de esto.
  const uno = await abrirComo(browser, UNO);
  await uno.goto(url);
  await expect(uno.getByRole('form', { name: '¿Repetimos?' })).toHaveCount(0);
  await uno.context().close();
});

test('10 · con 3 "Repetimos", quien organiza las arma otra vez con un toque', async ({ browser }) => {
  const DOS = PERSONAS[1];
  const base = baseLocal();
  const { data: ganas } = await base.from('eventos').select('id').eq('titulo', 'Café y ajedrez').single();
  const { data: cuatro } = await base.from('perfiles').select('id').eq('nombre', PERSONAS[3].nombre).single();
  // Una tercera persona que llegó dice "Repetimos" (directo en la base local, como si lo hubiera tocado).
  expect((await base.from('llegadas').insert({ evento_id: ganas!.id, perfil_id: cuatro!.id })).error).toBeNull();
  expect((await base.from('repeticiones').insert({ evento_id: ganas!.id, perfil_id: cuatro!.id, quiere: true })).error).toBeNull();

  const dos = await abrirComo(browser, DOS);
  await dos.goto(`/eventos/${ganas!.id}`);
  await expect(dos.getByText('3 quieren repetir')).toBeVisible();
  await expect(dos.getByText(/Varios quieren repetir\. ¿Lo armamos el próximo \S+ a la misma hora\?/)).toBeVisible();
  await capturar(dos, 'propuesta-repetir');
  await sinDesborde(dos);

  // También le sale en Mi semana.
  await dos.goto('/semana');
  await expect(dos.getByRole('region', { name: 'Para repetir' }).getByText('Café y ajedrez')).toBeVisible();
  await dos.getByRole('region', { name: 'Para repetir' }).getByRole('link', { name: 'Armarlas otra vez' }).click();

  // El formulario arranca lleno: mismo nombre y lugar; fecha una semana después.
  await expect(dos.getByLabel('Nombre', { exact: true })).toHaveValue('Café y ajedrez');
  await expect(dos.getByText('Café del Mapa de prueba', { exact: true })).toBeVisible();
  await expect(dos.getByLabel('Día', { exact: true })).not.toHaveValue('');
  await capturar(dos, 'repetir-formulario-lleno');
  await sinDesborde(dos);
  await dos.getByRole('button', { name: 'Publicar' }).click();
  await expect(dos).toHaveURL(/\/eventos\/[0-9a-f-]{36}$/);
  expect(dos.url()).not.toContain(ganas!.id);
  await expect(dos.getByText(/Faltan \d personas|Falta 1 persona/)).toBeVisible();
  await capturar(dos, 'repetidas');
  await dos.context().close();

  // A quienes dijeron "Yo también" en las anteriores les llega "Otra vez".
  const tres = await abrirComo(browser, PERSONAS[2]);
  await tres.goto('/avisos');
  await tres.getByText('Otra vez: Café y ajedrez').click();
  await expect(tres).toHaveURL(/\/eventos\/[0-9a-f-]{36}$/);
  expect(tres.url()).not.toContain(ganas!.id);
  await tres.context().close();
});

test('11 · una comunidad "Al primer encuentro": ya nacida, quien no es parte ve el camino', async ({ browser }) => {
  const [DOS, TRES, CUATRO, CINCO] = PERSONAS.slice(1);
  const base = baseLocal();

  const uno = await abrirComo(browser, UNO);
  await uno.goto('/comunidades/nueva');
  await uno.getByLabel('Nombre', { exact: true }).fill('Lectura de prueba');
  await uno.getByLabel('¿De qué se trata?').selectOption({ index: 1 });
  await uno.getByLabel(/^Al primer encuentro/).check();
  await capturar(uno, 'crear-al-primer-encuentro');
  await sinDesborde(uno);
  await uno.getByRole('button', { name: 'Crear comunidad' }).click();
  await expect(uno).toHaveURL(/\/comunidades\/lectura-de-prueba/);
  const slug = new URL(uno.url()).pathname.split('/').pop()!;

  // Nace con Uno, Dos, Tres, Cuatro y una sexta persona de prueba (directo en la base local).
  const { data: com } = await base.from('comunidades').select('id').eq('slug', slug).single();
  const { data: seis, error } = await base.auth.admin.createUser({ email: 'prueba6@dora.test', password: CONTRASENA, email_confirm: true });
  expect(error).toBeNull();
  expect((await base.from('perfiles').insert({ id: seis.user!.id, nombre: 'Prueba Seis', rol: 'Profesional', intereses: ['lectura'], confirmo_mayoria_en: new Date().toISOString() })).error).toBeNull();
  const ids = await base.from('perfiles').select('id, nombre').in('nombre', [DOS.nombre, TRES.nombre, CUATRO.nombre, 'Prueba Seis']);
  for (const p of ids.data!) expect((await base.from('miembros').insert({ comunidad_id: com!.id, perfil_id: p.id })).error).toBeNull();

  // Cinco no es parte: no hay "Unirme", hay camino.
  const cinco = await abrirComo(browser, CINCO);
  await cinco.goto(`/comunidades/${slug}`);
  await cinco.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 3_000 }).catch(() => {});
  await expect(cinco.getByText('Vení a unas ganas para entrar: ahí te reciben.')).toBeVisible();
  await expect(cinco.getByRole('button', { name: 'Unirme' })).toHaveCount(0);
  await capturar(cinco, 'camino-para-entrar');
  await sinDesborde(cinco);

  // Quien la creó la vuelve abierta: aparece "Unirme".
  await uno.reload();
  await uno.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 3_000 }).catch(() => {});
  await uno.getByLabel('Cómo se entra').selectOption('abierta');
  await uno.getByRole('button', { name: 'Guardar' }).click();
  await expect(uno.getByText('Listo.')).toBeVisible();
  await uno.context().close();
  await cinco.reload();
  await expect(cinco.getByRole('button', { name: 'Unirme' })).toBeVisible();
  await cinco.context().close();
});

test('12 · antes de publicar, "Ya hay unas ganas así": armar las mías o sumarme', async ({ browser }) => {
  const TRES = PERSONAS[2];
  const tres = await abrirComo(browser, TRES);
  const tirarGanas = async (nombre: string) => {
    await tres.goto(`/comunidades/${slugComunidad}/eventos/nuevo`);
    await tres.getByLabel('Nombre', { exact: true }).fill(nombre);
    await tres.getByLabel('En persona').check();
    await tres.getByLabel('Lugar', { exact: true }).fill('Biblioteca');
    await tres.getByRole('list', { name: 'En DORA' }).getByRole('button', { name: new RegExp(LUGAR_DE_PRUEBA) }).click();
    const proposito = tres.getByLabel('¿Por qué y para quién es?');
    if (await proposito.count()) await proposito.fill('Jugar ajedrez por la tarde, para quienes salen del trabajo.');
    await tres.getByLabel('Día', { exact: true }).fill(diaDentroDe(3));
    await tres.getByLabel('Hora', { exact: true }).fill('17:00');
    await tres.getByLabel('Gratis').check();
    await tres.getByRole('button', { name: 'Publicar' }).click();
  };

  // Las "Café y ajedrez" que Dos repitió todavía no se arman: DORA las ofrece antes de publicar.
  await tirarGanas('Ajedrez de tarde');
  const parecidas = tres.getByRole('region', { name: 'Ya hay unas ganas así' });
  await expect(parecidas.getByText('Café y ajedrez')).toBeVisible();
  await expect(tres.getByRole('button', { name: 'Publicar' })).toHaveCount(0);
  await capturar(tres, 'ya-hay-unas-ganas-asi');
  await sinDesborde(tres);
  // "Armar las mías" publica como siempre.
  await parecidas.getByRole('button', { name: 'Armar las mías' }).click();
  await expect(tres).toHaveURL(/\/eventos\/[0-9a-f-]{36}$/);
  await expect(tres.getByRole('heading', { name: 'Ajedrez de tarde' })).toBeVisible();

  // Otra vez: ahora "Sumarme" la apunta a las que ya existían.
  await tirarGanas('Ajedrez otra tarde');
  await tres.getByRole('region', { name: 'Ya hay unas ganas así' }).getByRole('button', { name: 'Sumarme a Café y ajedrez' }).click();
  await expect(tres).toHaveURL(/\/eventos\/[0-9a-f-]{36}$/);
  await expect(tres.getByRole('heading', { name: 'Café y ajedrez' })).toBeVisible();
  await expect(tres.getByRole('button', { name: 'Ya no voy' })).toBeVisible();
  await tres.context().close();
});

test('13 · "Te invitó Ana": el enlace lleva el código de quien comparte', async ({ browser }) => {
  const [TRES, CUATRO] = [PERSONAS[2], PERSONAS[3]];
  const base = baseLocal();
  const { data: ganas } = await base.from('eventos').select('id').eq('titulo', 'Café y ajedrez').gt('inicia_en', new Date().toISOString()).single();

  // Tres ya va: lo que comparte lleva su código (nunca su id).
  const tres = await abrirComo(browser, TRES);
  await tres.goto(`/eventos/${ganas!.id}`);
  const href = await tres.getByRole('link', { name: 'Compartir', exact: true }).getAttribute('href');
  const texto = decodeURIComponent(new URL(href!).searchParams.get('text') ?? '');
  const enlace = texto.match(/\/eventos\/[0-9a-f-]{36}\?de=([a-z0-9]{8})/);
  expect(enlace, 'el enlace compartido lleva ?de=<código>').not.toBeNull();
  await tres.context().close();

  // Cuatro abre ese enlace: ve quién lo invitó y se suma.
  const cuatro = await abrirComo(browser, CUATRO);
  await cuatro.goto(enlace![0]);
  await expect(cuatro.getByText('Te invitó Prueba T. · ya está dentro')).toBeVisible();
  await capturar(cuatro, 'te-invito');
  await sinDesborde(cuatro);
  await cuatro.getByRole('button', { name: 'Yo también' }).click();
  await expect(cuatro.getByRole('button', { name: 'Ya no voy' })).toBeVisible();
  await cuatro.context().close();

  // Quedó quién invitó (lo lee la base local; la app no lo muestra a nadie más).
  const { data: tresPerfil } = await base.from('perfiles').select('id').eq('nombre', TRES.nombre).single();
  const { data: cuatroPerfil } = await base.from('perfiles').select('id').eq('nombre', CUATRO.nombre).single();
  const { data: inscripcion } = await base.from('inscripciones').select('invitado_por').eq('evento_id', ganas!.id).eq('perfil_id', cuatroPerfil!.id).single();
  expect(inscripcion!.invitado_por).toBe(tresPerfil!.id);

  // A Tres le llega el aviso, y en Mi semana los dos ven "Van juntos".
  const tresOtraVez = await abrirComo(browser, TRES);
  await tresOtraVez.goto('/avisos');
  await expect(tresOtraVez.getByText('Prueba C. se sumó por tu invitación a Café y ajedrez.')).toBeVisible();
  await tresOtraVez.goto('/semana');
  await expect(tresOtraVez.getByText('Van juntos · Prueba C.')).toBeVisible();
  await capturar(tresOtraVez, 'van-juntos');
  await sinDesborde(tresOtraVez);
  await tresOtraVez.context().close();
  const cuatroOtraVez = await abrirComo(browser, CUATRO);
  await cuatroOtraVez.goto('/semana');
  await expect(cuatroOtraVez.getByText('Van juntos · Prueba T.')).toBeVisible();
  await cuatroOtraVez.context().close();
});

test('14 · sin cuenta, el enlace muestra la vista previa y "Yo también" lleva a entrar', async ({ browser }) => {
  const base = baseLocal();
  const { data: ganas } = await base.from('eventos').select('id').eq('titulo', 'Café y ajedrez').gt('inicia_en', new Date().toISOString()).single();
  const { data: tres } = await base.from('perfiles').select('id').eq('nombre', PERSONAS[2].nombre).single();
  const { data: invitacion } = await base.from('invitaciones').select('codigo').eq('evento_id', ganas!.id).eq('perfil_id', tres!.id).single();
  const destino = `/eventos/${ganas!.id}?de=${invitacion!.codigo}`;

  const contexto = await browser.newContext();
  const visita = await contexto.newPage();
  await visita.goto(destino);
  await expect(visita.getByText('Te invitó Prueba T. · ya está dentro')).toBeVisible();
  await expect(visita.getByRole('heading', { name: 'Café y ajedrez' })).toBeVisible();
  await expect(visita.getByText('El lugar exacto, la hora y quiénes van se ven al sumarte.')).toBeVisible();
  // La tarjeta de WhatsApp dice lo mismo que la vista previa: nunca lugar exacto ni hora.
  await expect(visita.locator('meta[property="og:title"]')).toHaveAttribute('content', 'Tengo ganas de… Café y ajedrez');
  await expect(visita.locator('meta[property="og:description"]').first())
    .toHaveAttribute('content', /^Te invitó Prueba T\. · \S+ \d+ \S+ · .+ · (Faltan \d+ personas|Falta 1 persona|Se armó) \(se arma con \d+\)\.$/);
  // Nada de lo que es solo para quienes van.
  await expect(visita.getByRole('heading', { name: 'Quiénes van' })).toHaveCount(0);
  await expect(visita.getByText(/Punto de encuentro/)).toHaveCount(0);
  await capturar(visita, 'vista-sin-cuenta');
  await sinDesborde(visita);

  await visita.getByRole('button', { name: 'Yo también' }).click();
  await expect(visita).toHaveURL(/\/entrar\?para=ganas$/);
  await expect(visita.getByText('Al entrar, se vuelve directo a esas ganas.')).toBeVisible();
  const volver = (await contexto.cookies()).find((c) => c.name === 'dora_volver');
  expect(decodeURIComponent(volver?.value ?? '')).toBe(`${destino}&sumarme=1`);
  await capturar(visita, 'entrar-para-sumarte');
  await contexto.close();
});

test('15 · una admin ve los resultados de cada encuentro; nadie más', async ({ browser }) => {
  const dos = await abrirComo(browser, PERSONAS[1]);
  await dos.goto('/admin/resultados');
  await expect(dos.getByText('Esta página no está disponible')).toBeVisible();
  await dos.context().close();

  const quitarAdmin = await hacerAdmin(PERSONAS[4]);
  try {
    const admin = await abrirComo(browser, PERSONAS[4]);
    await admin.goto('/admin/resultados');
    const lista = admin.getByRole('list', { name: 'Resultados de encuentros' });
    await expect(lista.getByText('Café y ajedrez')).toBeVisible();
    await expect(lista.getByText('Con ✓').first()).toBeVisible();
    await capturar(admin, 'admin-resultados');
    await sinDesborde(admin);
    await admin.context().close();
  } finally {
    await quitarAdmin();
  }
});

test('16 · una comunidad "Con invitación": sin cuenta se ve la vista previa y se entra con el enlace de un miembro', async ({ browser }) => {
  const CINCO = PERSONAS[4];
  const base = baseLocal();
  const { data: com } = await base.from('comunidades').select('slug').eq('nombre', 'Lectura de prueba').single();
  const pagina = `/comunidades/${com!.slug}`;

  // Quien la creó la pasa a "Con invitación": lo que comparte lleva su código.
  const uno = await abrirComo(browser, UNO);
  await uno.goto(pagina);
  await uno.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 3_000 }).catch(() => {});
  await uno.getByLabel('Cómo se entra').selectOption('invitacion');
  await uno.getByRole('button', { name: 'Guardar' }).click();
  await expect(uno.getByText('Listo.')).toBeVisible();
  await uno.reload();
  const href = await uno.getByRole('link', { name: 'Invitar', exact: true }).getAttribute('href');
  const texto = decodeURIComponent(new URL(href!).searchParams.get('text') ?? '');
  const enlace = texto.match(/\/comunidades\/[a-z0-9-]+\?de=[a-z0-9]{8}/);
  expect(enlace, 'el enlace de la comunidad lleva ?de=<código>').not.toBeNull();
  await uno.context().close();

  // Sin cuenta: la vista previa (cuántos son y quién invita, nunca quiénes) y "Quiero entrar" guarda adónde volver.
  const contexto = await browser.newContext();
  const visita = await contexto.newPage();
  await visita.goto(enlace![0]);
  await expect(visita.getByRole('heading', { name: 'Lectura de prueba' })).toBeVisible();
  await expect(visita.getByText('Te invitó Prueba U. · ya está dentro')).toBeVisible();
  await expect(visita.getByText(/^Son \d+/)).toBeVisible();
  await expect(visita.getByRole('heading', { name: 'Quiénes están' })).toHaveCount(0);
  const tarjeta = await visita.locator('meta[property="og:description"]').getAttribute('content');
  expect(tarjeta).toMatch(/^Te invitó Prueba U\. · Son \d+/);
  await capturar(visita, 'comunidad-vista-previa');
  await sinDesborde(visita);
  await visita.getByRole('button', { name: 'Quiero entrar' }).click();
  await expect(visita).toHaveURL(/\/entrar\?para=comunidad$/);
  await expect(visita.getByText('Al entrar, se vuelve directo a la comunidad de la invitación.')).toBeVisible();
  const volver = (await contexto.cookies()).find((c) => c.name === 'dora_volver');
  expect(decodeURIComponent(volver?.value ?? '')).toBe(enlace![0]);
  await contexto.close();

  // Cinco sin el enlace: solo el camino. Con el enlace: quién lo invita y "Unirme".
  const cinco = await abrirComo(browser, CINCO);
  await cinco.goto(pagina);
  await expect(cinco.getByText('Entrás con el enlace de alguien que ya está.')).toBeVisible();
  await expect(cinco.getByRole('button', { name: 'Unirme' })).toHaveCount(0);
  await expect(cinco.getByRole('link', { name: 'Invitar', exact: true })).toHaveCount(0);
  await cinco.goto(enlace![0]);
  await expect(cinco.getByText('Te invitó Prueba U. · ya está dentro')).toBeVisible();
  await capturar(cinco, 'comunidad-con-invitacion');
  await sinDesborde(cinco);
  await cinco.getByRole('button', { name: 'Unirme' }).click();
  await expect(cinco.getByRole('button', { name: 'Salir' })).toBeVisible();
  await cinco.context().close();
});

test('17 · después del encuentro, "¿Todo bien?" privado: solo lo lee el equipo de DORA', async ({ browser }) => {
  const [DOS, TRES] = [PERSONAS[1], PERSONAS[2]];
  const base = baseLocal();
  const { data: ganas } = await base.from('eventos').select('id').eq('titulo', 'Café y ajedrez').lt('inicia_en', new Date().toISOString()).single();
  const url = `/eventos/${ganas!.id}`;
  // Cinco es del equipo de DORA desde antes, para recibir el aviso.
  const quitarAdmin = await hacerAdmin(PERSONAS[4]);
  try {
    // Tres fue: en Mi semana le pregunta en privado. Cuenta que algo no estuvo bien.
    const tres = await abrirComo(browser, TRES);
    await tres.goto('/semana');
    await todaviaNoEstoyEnCasa(tres, 'Café y ajedrez');
    const pregunta = tres.getByRole('form', { name: '¿Todo bien?' }).filter({ hasText: '¿Todo bien en Café y ajedrez?' });
    await expect(pregunta.getByText('Solo lo lee el equipo de DORA. Nadie del grupo lo ve.')).toBeVisible();
    await pregunta.getByRole('button', { name: 'Algo no estuvo bien' }).click();
    await pregunta.getByLabel('¿Qué pasó? (opcional)').fill('Alguien insistió en pedirme el número.');
    await expect(pregunta.getByText('Si es una emergencia, llamá al 110.')).toBeVisible();
    await capturar(tres, 'todo-bien');
    await sinDesborde(tres);
    await pregunta.getByRole('button', { name: 'Mandar' }).click();
    await expect(tres.getByText('¿Todo bien en Café y ajedrez?')).toHaveCount(0);
    await tres.goto(url);
    await expect(tres.getByText('Gracias por contarnos. Una persona de DORA lo lee. Si es una emergencia, llamá al 110.')).toBeVisible();
    await tres.context().close();

    // Quien organiza no ve lo que contó Tres: solo su propia pregunta.
    const dos = await abrirComo(browser, DOS);
    await dos.goto(url);
    await expect(dos.getByText('Alguien insistió en pedirme el número.')).toHaveCount(0);
    await todaviaNoEstoyEnCasa(dos, 'Café y ajedrez');
    await dos.getByRole('form', { name: '¿Todo bien?' }).getByRole('button', { name: 'Todo bien' }).click();
    await expect(dos.getByRole('form', { name: '¿Todo bien?' }).getByRole('button', { name: 'Todo bien' })).toHaveAttribute('aria-pressed', 'true');
    await dos.goto('/admin/cuidado');
    await expect(dos.getByRole('heading', { name: 'Esta página no está disponible' })).toBeVisible();
    await capturar(dos, 'admin-no-disponible');
    await sinDesborde(dos);
    await dos.getByRole('link', { name: 'Ir a Inicio' }).click();
    await expect(dos).toHaveURL(/\/inicio/);
    await dos.context().close();

    // El equipo de DORA recibe el aviso y lo lee en Cuidado.
    const admin = await abrirComo(browser, PERSONAS[4]);
    await admin.goto('/avisos');
    await admin.getByText('Algo no estuvo bien en Café y ajedrez. Revisar en Cuidado.').click();
    await expect(admin).toHaveURL(/\/admin\/cuidado$/);
    const lista = admin.getByRole('list', { name: 'Algo no estuvo bien' });
    await expect(lista.getByText('Alguien insistió en pedirme el número.')).toBeVisible();
    await expect(lista.getByText(/lo contó Prueba Tres/)).toBeVisible();
    await capturar(admin, 'admin-cuidado');
    await sinDesborde(admin);
    await admin.context().close();
  } finally {
    await quitarAdmin();
  }
});

test('18 · alguien reporta una publicación del muro y el equipo de DORA la oculta', async ({ browser }) => {
  const [DOS, TRES] = [PERSONAS[1], PERSONAS[2]];
  const pagina = `/comunidades/${slugComunidad}`;

  const uno = await abrirComo(browser, UNO);
  await uno.goto(pagina);
  await uno.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 3_000 }).catch(() => {});
  await uno.getByLabel('Escribile a la comunidad').fill('Vendo tableros de ajedrez, escribanme');
  await uno.getByRole('button', { name: 'Publicar' }).click();
  await expect(uno.getByText('Vendo tableros de ajedrez, escribanme')).toBeVisible();
  // Lo propio no se reporta.
  await expect(uno.getByRole('article').filter({ hasText: 'Vendo tableros' }).getByRole('button', { name: 'Reportar' })).toHaveCount(0);
  await uno.context().close();

  const dos = await abrirComo(browser, DOS);
  await dos.goto(pagina);
  await dos.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 3_000 }).catch(() => {});
  const publicacion = dos.getByRole('article').filter({ hasText: 'Vendo tableros' });
  await publicacion.getByRole('button', { name: 'Reportar' }).click();
  await publicacion.getByLabel('Venta o publicidad').check();
  await capturar(dos, 'reportar-publicacion');
  await sinDesborde(dos);
  await publicacion.getByRole('form', { name: 'Reportar publicación' }).getByRole('button', { name: 'Reportar' }).click();
  await expect(publicacion.getByText('Gracias. El equipo de DORA lo revisa.')).toBeVisible();
  await dos.context().close();

  const quitarAdmin = await hacerAdmin(PERSONAS[4]);
  try {
    const admin = await abrirComo(browser, PERSONAS[4]);
    await admin.goto('/admin/reportes');
    const fila = admin.getByRole('list', { name: 'Publicaciones reportadas' }).getByRole('listitem').filter({ hasText: 'Vendo tableros' });
    await expect(fila.getByText('1 persona la reportó')).toBeVisible();
    await expect(fila.getByText('Venta o publicidad')).toBeVisible();
    await capturar(admin, 'admin-reportes');
    await sinDesborde(admin);
    await fila.getByRole('button', { name: 'Ocultarla' }).click();
    await expect(admin.getByText('No hay reportes por revisar.')).toBeVisible();
    await admin.context().close();
  } finally {
    await quitarAdmin();
  }

  // Ya no la ve el grupo; quien la escribió, sí, con el aviso.
  const tres = await abrirComo(browser, TRES);
  await tres.goto(pagina);
  await expect(tres.getByText('Vendo tableros de ajedrez, escribanme')).toHaveCount(0);
  await tres.context().close();
  const unoOtraVez = await abrirComo(browser, UNO);
  await unoOtraVez.goto(pagina);
  await expect(unoOtraVez.getByText('Solo vos la ves: se ocultó del muro.')).toBeVisible();
  await unoOtraVez.context().close();
});

test('19 · quien creó la comunidad oculta una publicación ajena de su muro', async ({ browser }) => {
  const DOS = PERSONAS[1];
  const pagina = `/comunidades/${slugComunidad}`;

  const dos = await abrirComo(browser, DOS);
  await dos.goto(pagina);
  await dos.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 3_000 }).catch(() => {});
  await dos.getByLabel('Escribile a la comunidad').fill('Rifa de un celular, compren números');
  await dos.getByRole('button', { name: 'Publicar' }).click();
  await expect(dos.getByText('Rifa de un celular, compren números')).toBeVisible();
  // Solo quien la creó ve "Ocultar".
  await expect(dos.getByRole('button', { name: 'Ocultar' })).toHaveCount(0);
  await dos.context().close();

  const uno = await abrirComo(browser, UNO);
  await uno.goto(pagina);
  await uno.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 3_000 }).catch(() => {});
  const publicacion = uno.getByRole('article').filter({ hasText: 'Rifa de un celular' });
  await publicacion.getByRole('button', { name: 'Ocultar' }).click();
  await expect(publicacion.getByText('¿Ocultarla del muro? Quien la escribió la sigue viendo.')).toBeVisible();
  await capturar(uno, 'ocultar-del-muro');
  await sinDesborde(uno);
  await publicacion.getByRole('button', { name: 'Sí, ocultar' }).click();
  await expect(uno.getByText('Rifa de un celular, compren números')).toHaveCount(0);
  await uno.context().close();

  const dosOtraVez = await abrirComo(browser, DOS);
  await dosOtraVez.goto(pagina);
  await expect(dosOtraVez.getByText('Solo vos la ves: se ocultó del muro.')).toBeVisible();
  await dosOtraVez.context().close();
});

test('20 · quien creó la comunidad la edita; nadie más', async ({ browser }) => {
  const pagina = `/comunidades/${slugComunidad}`;
  const uno = await abrirComo(browser, UNO);
  await uno.goto(pagina);
  await uno.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 3_000 }).catch(() => {});
  await uno.getByRole('link', { name: 'Editar comunidad' }).click();
  await expect(uno).toHaveURL(new RegExp(`${pagina}/editar$`));
  await expect(uno.getByLabel('Nombre', { exact: true })).toHaveValue('Ajedrez de prueba');
  await uno.getByLabel(/Contá en una frase/).fill('Partidas los sábados en la tarde.');
  await capturar(uno, 'editar-comunidad');
  await sinDesborde(uno);
  await uno.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(uno).toHaveURL(new RegExp(`${pagina}$`));
  // Al volver, Next puede dejar un momento el formulario anterior escondido en la página: se busca el párrafo, no el cuadro de texto.
  await expect(uno.getByRole('paragraph').filter({ hasText: 'Partidas los sábados en la tarde.' })).toBeVisible();
  await uno.context().close();

  const dos = await abrirComo(browser, PERSONAS[1]);
  await dos.goto(pagina);
  await expect(dos.getByRole('link', { name: 'Editar comunidad' })).toHaveCount(0);
  await dos.goto(`${pagina}/editar`);
  await expect(dos.getByText('Solo quien creó la comunidad la edita')).toBeVisible();
  await dos.context().close();
});

test('21 · quien organiza edita de qué se tratan sus ganas; quien se sumó lo ve, sin el botón', async ({ browser }) => {
  const base = baseLocal();
  const { data: ganas } = await base.from('eventos').select('id, organizador_id').eq('titulo', 'Café y ajedrez').gt('inicia_en', new Date().toISOString()).single();
  const { data: quienOrganiza } = await base.from('perfiles').select('nombre').eq('id', ganas!.organizador_id).single();
  const organiza = PERSONAS.find((p) => p.nombre === quienOrganiza!.nombre)!;
  const pagina = `/eventos/${ganas!.id}`;

  const yo = await abrirComo(browser, organiza);
  await yo.goto(pagina);
  await yo.getByRole('button', { name: 'Editar', exact: true }).click();
  await expect(yo.getByLabel('Qué', { exact: true })).toHaveValue('Café y ajedrez');
  await yo.getByLabel('De qué se trata').fill('Traé tu tablero si tenés. Dudas al 5555-1234.');
  await capturar(yo, 'editar-ganas');
  await sinDesborde(yo);
  await yo.getByRole('form', { name: 'Editar las ganas' }).getByRole('button', { name: 'Guardar' }).click();
  await expect(yo.getByText('Traé tu tablero si tenés. Dudas al [número oculto].')).toBeVisible();
  await expect(yo.getByText('Listo, ya lo ven así quienes se sumaron.')).toBeVisible();
  await yo.context().close();

  const otra = await abrirComo(browser, PERSONAS.find((p) => p !== organiza && p !== UNO) ?? OTRAS[0]);
  await otra.goto(pagina);
  await expect(otra.getByText('Traé tu tablero si tenés. Dudas al [número oculto].')).toBeVisible();
  await expect(otra.getByRole('button', { name: 'Editar', exact: true })).toHaveCount(0);
  await capturar(otra, 'ganas-editadas');
  await otra.context().close();
});

test('22 · Tres entra con su correo: le llega su código con la cara de DORA y entra', async ({ browser }) => {
  const tres = PERSONAS[2];
  const contexto = await browser.newContext();
  const pagina = await contexto.newPage();
  await pagina.goto('/entrar');
  await pagina.getByLabel('Tu correo').fill(tres.correo);
  await pagina.getByRole('button', { name: /^Mandarme (un código|el enlace)$/ }).click();
  await expect(pagina.getByText('Revisá tu correo')).toBeVisible();
  await capturar(pagina, 'entrar-revisa-tu-correo');
  await sinDesborde(pagina);

  const correo = await ultimoCorreoDe(tres);
  expect(correo.asunto).toBe('Tu código para entrar a DORA');
  const codigo = correo.html.match(/>\s*(\d{6})\s*</)?.[1];
  expect(codigo, 'el correo no trae el código de 6 números').toBeTruthy();
  expect(correo.html).toContain('Si no lo pediste, ignorá este correo.');
  expect(correo.html).not.toMatch(/Libera tu potencial/i);
  // Ningún enlace ni imagen de terceros: todo sale de la misma DORA.
  const direcciones = [...correo.html.matchAll(/(?:href|src)="([^"]+)"/g)].map(([, url]) => url);
  expect(direcciones.length).toBeGreaterThanOrEqual(2);
  for (const url of direcciones) expect(url.startsWith('http://localhost:3000/'), url).toBe(true);

  const vistaCorreo = await contexto.newPage();
  // Las apps de correo lo muestran al ancho del teléfono; el viewport hace lo mismo aquí.
  await vistaCorreo.setContent(`<meta name="viewport" content="width=device-width, initial-scale=1">${correo.html}`);
  await capturar(vistaCorreo, 'correo-del-codigo');
  await sinDesborde(vistaCorreo);
  await vistaCorreo.close();

  if (CORREO_TRAE_CODIGO) {
    await pagina.getByLabel('Código').fill(codigo!);
    await pagina.getByRole('button', { name: 'Entrar', exact: true }).click();
  } else {
    const enlace = direcciones.find((url) => url.includes('/auth/confirmar?'))!;
    await pagina.goto(enlace.replaceAll('&amp;', '&'));
  }
  await expect(pagina).toHaveURL(/\/inicio$/);
  await contexto.close();
});

test('24 · un correo mal escrito, un enlace vencido o una página que no existe: cada aviso dice qué hacer', async ({ browser }) => {
  const pagina = await (await browser.newContext()).newPage();
  await pagina.goto('/entrar');
  await pagina.getByLabel('Tu correo').fill('ana@');
  await pagina.getByRole('button', { name: /^Mandarme (un código|el enlace)$/ }).click();
  // Por texto: getByRole('alert') también encuentra el anunciador de rutas de Next (vacío).
  await expect(pagina.getByText('Revisá tu correo: parece incompleto.')).toBeVisible();
  await capturar(pagina, 'entrar-correo-incompleto');
  await sinDesborde(pagina);

  await pagina.goto('/entrar?error=enlace');
  await expect(pagina.getByText(/^Ese enlace no se pudo abrir/)).toBeVisible();

  await pagina.goto('/esto-no-existe');
  await expect(pagina.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible();
  await expect(pagina.getByText(/404|not found/i)).toHaveCount(0);
  await capturar(pagina, 'pagina-no-encontrada');
  await sinDesborde(pagina);
  await pagina.getByRole('link', { name: 'Ir a Inicio' }).click();
  await expect(pagina).toHaveURL(/\/(inicio|entrar)/);
  await pagina.context().close();
});

/** Una foto de prueba de 1600×1200 (PNG), dibujada en el navegador: nada de fotos de personas reales. */
async function fotoDePrueba(pagina: Page): Promise<Buffer> {
  const datos = await pagina.evaluate(() => {
    const lienzo = document.createElement('canvas');
    lienzo.width = 1600;
    lienzo.height = 1200;
    const pincel = lienzo.getContext('2d')!;
    for (let fila = 0; fila < 8; fila++) {
      for (let col = 0; col < 8; col++) {
        pincel.fillStyle = (fila + col) % 2 ? '#2b2b2b' : '#f4efe6';
        pincel.fillRect(col * 200, fila * 150, 200, 150);
      }
    }
    return lienzo.toDataURL('image/png').split(',')[1];
  });
  return Buffer.from(datos, 'base64');
}

test('23 · Recuerdos: Dos (llegó) sube una foto; Tres la ve y la reporta; Uno no ve la sección', async ({ browser }) => {
  const [DOS, TRES] = [PERSONAS[1], PERSONAS[2]];
  const base = baseLocal();
  // Las de los recorridos 8 y 9: ya terminaron, Dos y Tres llegaron, Uno no se apuntó.
  const { data: ganas } = await base.from('eventos').select('id').eq('titulo', 'Café y ajedrez').lt('inicia_en', new Date().toISOString()).single();
  const pagina = `/eventos/${ganas!.id}`;

  const dos = await abrirComo(browser, DOS);
  await dos.goto(pagina);
  const recuerdos = dos.getByRole('region', { name: 'Recuerdos' });
  await expect(recuerdos.getByText('Todavía no hay fotos. ¿Subís la primera?')).toBeVisible();
  await expect(recuerdos.getByText('Solo las ven quienes se apuntaron.')).toBeVisible();
  await capturar(dos, 'recuerdos-vacio');
  await sinDesborde(dos);
  await recuerdos.getByLabel('Subir foto').setInputFiles({ name: 'tablero.png', mimeType: 'image/png', buffer: await fotoDePrueba(dos) });
  await expect(recuerdos.getByText('¡Listo! Ya la ven quienes se apuntaron. Podés subir 2 más.')).toBeVisible();
  const foto = recuerdos.getByRole('img', { name: 'Foto 1 del encuentro' });
  await expect(foto).toBeVisible();
  await expect.poll(() => foto.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  // Lo propio no se reporta.
  await expect(recuerdos.getByRole('button', { name: 'Reportar' })).toHaveCount(0);
  await capturar(dos, 'recuerdos-foto-subida');
  await sinDesborde(dos);
  await dos.context().close();

  // En la base quedó comprimida: 1 MB o menos, en JPEG.
  const { data: fila } = await base.from('recuerdos').select('ruta').eq('evento_id', ganas!.id).single();
  const { data: archivo } = await base.storage.from('recuerdos').download(fila!.ruta);
  expect(archivo!.size).toBeLessThanOrEqual(1_048_576);
  expect(fila!.ruta).toMatch(/\.jpg$/);

  // A Tres le llega el aviso; la ve, sin "Subir foto" de más si ya no le toca, y la reporta.
  const tres = await abrirComo(browser, TRES);
  await tres.goto('/avisos');
  await tres.getByText('Ya hay fotos de Café y ajedrez').click();
  await expect(tres).toHaveURL(new RegExp(`${pagina}$`));
  const enTres = tres.getByRole('region', { name: 'Recuerdos' });
  await expect(enTres.getByRole('img', { name: 'Foto 1 del encuentro' })).toBeVisible();
  const enLaFoto = enTres.getByRole('listitem').first();
  await enLaFoto.getByRole('button', { name: 'Reportar' }).click();
  await enLaFoto.getByLabel('Venta o publicidad').check();
  await capturar(tres, 'recuerdos-reportar');
  await sinDesborde(tres);
  await enLaFoto.getByRole('form', { name: 'Reportar foto' }).getByRole('button', { name: 'Reportar' }).click();
  await expect(enLaFoto.getByText('Gracias. El equipo de DORA lo revisa.')).toBeVisible();
  await tres.context().close();

  // Uno no fue: ni la sección.
  const uno = await abrirComo(browser, UNO);
  await uno.goto(pagina);
  await expect(uno.getByRole('heading', { name: 'Café y ajedrez' })).toBeVisible();
  await expect(uno.getByRole('region', { name: 'Recuerdos' })).toHaveCount(0);
  await uno.context().close();
});

test('25 · de punta a punta: Siete llega por WhatsApp sin cuenta y termina diciendo "Repetimos"', async ({ browser }) => {
  const SIETE = PERSONA_NUEVA;
  const base = baseLocal();

  // Uno tira unas ganas en su comunidad (lejos en el calendario, para que no se parezcan a otras).
  const uno = await abrirComo(browser, UNO);
  await uno.goto(`/comunidades/${slugComunidad}`);
  await uno.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 3_000 }).catch(() => {});
  await uno.getByRole('main').getByRole('link', { name: 'Tengo ganas de…' }).click();
  await uno.getByLabel('Nombre', { exact: true }).fill('Caminata de prueba');
  await uno.getByLabel('En persona').check();
  await uno.getByLabel('Lugar', { exact: true }).fill('Biblioteca');
  await uno.getByRole('list', { name: 'En DORA' }).getByRole('button', { name: new RegExp(LUGAR_DE_PRUEBA) }).click();
  // Ya no es su primer presencial: no le pide el porqué ni pasa por revisión.
  await expect(uno.getByLabel('¿Por qué y para quién es?')).toHaveCount(0);
  await uno.getByLabel('Día', { exact: true }).fill(diaDentroDe(20));
  await uno.getByLabel('Hora', { exact: true }).fill('09:00');
  await uno.getByLabel('Gratis').check();
  await uno.getByRole('button', { name: 'Publicar' }).click();
  await expect(uno).toHaveURL(/\/eventos\/[0-9a-f-]{36}$/);
  const id = new URL(uno.url()).pathname.split('/').pop()!;
  // Quien la armó ya va.
  await expect(uno.getByRole('button', { name: 'Ya no voy' })).toBeVisible();
  const href = await uno.getByRole('link', { name: 'Compartir', exact: true }).getAttribute('href');
  const enlace = decodeURIComponent(new URL(href!).searchParams.get('text') ?? '').match(/\/eventos\/[0-9a-f-]{36}\?de=[a-z0-9]{8}/)?.[0];
  expect(enlace, 'lo que comparte Uno lleva su código').toBeTruthy();
  await uno.context().close();

  // Dos, Tres y Cuatro se suman: van 4 de 5.
  for (const persona of PERSONAS.slice(1, 4)) {
    const p = await abrirComo(browser, persona);
    await p.goto(`/eventos/${id}`);
    await p.getByRole('button', { name: 'Yo también' }).click();
    await expect(p.getByRole('button', { name: 'Ya no voy' })).toBeVisible();
    await p.context().close();
  }

  // Siete no tiene cuenta. Toca el enlace en WhatsApp: ve la vista previa.
  const contexto = await browser.newContext();
  const siete = await contexto.newPage();
  await siete.goto(enlace!);
  await expect(siete.getByText('Te invitó Prueba U. · ya está dentro')).toBeVisible();
  await expect(siete.getByRole('heading', { name: 'Caminata de prueba' })).toBeVisible();
  await capturar(siete, 'punta-vista-previa');
  await sinDesborde(siete);

  // "Yo también" la lleva a entrar con su correo; el enlace del correo la trae de vuelta.
  await siete.getByRole('button', { name: 'Yo también' }).click();
  await expect(siete).toHaveURL(/\/entrar\?para=ganas$/);
  await siete.getByLabel('Tu correo').fill(SIETE.correo);
  await siete.getByRole('button', { name: /^Mandarme (un código|el enlace)$/ }).click();
  await expect(siete.getByText('Revisá tu correo')).toBeVisible();
  const correo = await ultimoCorreoDe(SIETE);
  const direcciones = [...correo.html.matchAll(/href="([^"]+)"/g)].map(([, url]) => url.replaceAll('&amp;', '&'));
  if (CORREO_TRAE_CODIGO) {
    await siete.getByLabel('Código').fill(correo.html.match(/>\s*(\d{6})\s*</)![1]);
    await siete.getByRole('button', { name: 'Entrar', exact: true }).click();
  } else {
    await siete.goto(direcciones.find((url) => url.includes('/auth/confirmar?'))!);
  }

  // Es nueva: primero su perfil (18+), y de ahí vuelve directo a las ganas.
  await expect(siete).toHaveURL(/\/bienvenida$/);
  await siete.getByLabel('Tu nombre').fill(SIETE.nombre);
  await siete.getByLabel('Deporte').check();
  await siete.getByLabel(/Tengo 18 años o más/).check();
  await capturar(siete, 'punta-perfil');
  await sinDesborde(siete);
  await siete.getByRole('button', { name: 'Entrar a DORA' }).click();
  await expect(siete).toHaveURL(new RegExp(`/eventos/${id}\\?de=[a-z0-9]{8}&sumarme=1$`));

  // Vuelve con "Te estás sumando a…" arriba y un solo botón: no tiene que buscar "Yo también" otra vez (t01).
  await expect(siete.getByText('Te estás sumando a Caminata de prueba')).toBeVisible();
  await expect(siete.getByRole('button', { name: 'Yo también' })).toHaveCount(0);
  await capturar(siete, 'punta-te-estas-sumando');
  await sinDesborde(siete);

  // Es la quinta: "Sí, me sumo" y se arma.
  await siete.getByRole('button', { name: 'Sí, me sumo' }).click();
  await expect(siete.getByRole('button', { name: 'Ya no voy' })).toBeVisible();
  await expect(siete.getByText('Se armó')).toBeVisible();
  await capturar(siete, 'punta-se-armo');
  await sinDesborde(siete);

  // Llega el día: faltan 10 minutos y Siete está en el lugar.
  const mover = async (inicia: Date) => {
    const cierra = new Date(inicia.getTime() - 24 * 3_600_000);
    expect((await base.from('eventos').update({ inicia_en: inicia.toISOString(), cierra_en: cierra.toISOString() }).eq('id', id)).error).toBeNull();
  };
  await mover(new Date(Date.now() + 10 * 60_000));
  await contexto.grantPermissions(['geolocation']);
  await contexto.setGeolocation({ latitude: 14.6201, longitude: -90.5101 });
  await siete.reload();
  await siete.getByRole('button', { name: 'Ya llegué' }).click();
  await expect(siete.getByText(/^Llegaste\. Sello n\.º \d+$/)).toBeVisible();
  await capturar(siete, 'punta-ya-llegue');
  await sinDesborde(siete);

  // Ya pasó: "¿Repetimos?" en las ganas…
  await mover(new Date(Date.now() - 3 * 3_600_000));
  await siete.reload();
  const repetimos = siete.getByRole('form', { name: '¿Repetimos?' });
  await repetimos.getByRole('button', { name: 'Repetimos' }).click();
  await expect(repetimos.getByRole('button', { name: 'Repetimos' })).toHaveAttribute('aria-pressed', 'true');
  await capturar(siete, 'punta-repetimos');
  await sinDesborde(siete);

  // …y el "¿Todo bien?" privado en Mi semana, tocando la barra de abajo.
  await siete.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Mi semana' }).click();
  // Las dos tarjetas también salen en la página del encuentro: esperar a estar en Mi semana.
  await siete.waitForURL(/\/semana/);
  await todaviaNoEstoyEnCasa(siete, 'Caminata de prueba');
  const pregunta = siete.getByRole('form', { name: '¿Todo bien?' }).filter({ hasText: '¿Todo bien en Caminata de prueba?' });
  await expect(pregunta.getByText('Solo lo lee el equipo de DORA. Nadie del grupo lo ve.')).toBeVisible();
  await capturar(siete, 'punta-todo-bien');
  await sinDesborde(siete);
  await pregunta.getByRole('button', { name: 'Todo bien' }).click();
  await expect(siete.getByText('¿Todo bien en Caminata de prueba?')).toHaveCount(0);
  await contexto.close();
});

test('26 · ¿Seguís yendo?: el día antes, Dos dice "Sí, voy" en la campana, Tres "No puedo" y quien organiza ve el contador', async ({ browser }) => {
  const [UNO_, DOS, TRES, CUATRO] = PERSONAS;
  const base = baseLocal();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const horas = horasDesdeAhora();
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: 'Caminata de prueba de mañana', modalidad: 'presencial', inicia_en: horas(96), cierra_en: horas(47), minimo: 5,
    lugar_id: lugar!.id, organizador_id: idDe(UNO_),
  }).select('id').single();
  expect(error).toBeNull();
  // Si quedó en revisión, la aprueba el equipo (al aprobar, Uno queda apuntado solo).
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  for (const p of PERSONAS) {
    const fila = { evento_id: ganas!.id, perfil_id: idDe(p) };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }
  // Ahora empiezan en 20 h (la decisión de un presencial es 24 h antes, así que ya cerró): toca preguntar,
  // y quien cancele lo hace a menos de 24 h.
  expect((await base.from('eventos').update({ inicia_en: horas(20), cierra_en: horas(-5) }).eq('id', ganas!.id)).error).toBeNull();

  // Dos contesta desde la campana con un toque.
  const dos = await abrirComo(browser, DOS);
  await dos.goto('/semana');
  await dos.goto('/avisos');
  await expect(dos.getByText('¿Seguís yendo mañana a Caminata de prueba de mañana?')).toBeVisible();
  await capturar(dos, 'seguis-yendo-campana');
  await sinDesborde(dos);
  await dos.getByRole('form', { name: '¿Seguís yendo?' }).getByRole('button', { name: 'Sí, voy' }).click();
  await expect(dos.getByText('✓ Confirmaste que vas')).toBeVisible();
  await dos.reload();
  await expect(dos.getByRole('form', { name: '¿Seguís yendo?' })).toHaveCount(0);
  // Quien no organiza no ve el contador.
  await dos.goto(`/eventos/${ganas!.id}`);
  await expect(dos.getByText('✓ Confirmaste que vas')).toBeVisible();
  await expect(dos.getByText(/sin responder/)).toHaveCount(0);

  // Quien organiza ve cuántos confirmaron, sin nombres.
  const uno = await abrirComo(browser, UNO_);
  await uno.goto(`/eventos/${ganas!.id}`);
  await expect(uno.getByText('1 confirmado · 4 sin responder')).toBeVisible();
  await capturar(uno, 'seguis-yendo-contador');
  await sinDesborde(uno);

  // Tres no puede: libera el lugar con un gracias, sin castigo.
  const tres = await abrirComo(browser, TRES);
  await tres.goto(`/eventos/${ganas!.id}`);
  await tres.getByRole('form', { name: '¿Seguís yendo?' }).getByRole('button', { name: 'No puedo' }).click();
  await expect(tres.getByText('Gracias por avisar a tiempo: así los demás se pueden organizar.')).toBeVisible();
  await capturar(tres, 'seguis-yendo-no-puedo');
  await sinDesborde(tres);

  // El contador baja y los que siguen se enteran de que quedaron pocos.
  await uno.reload();
  await expect(uno.getByText('1 confirmado · 3 sin responder')).toBeVisible();
  const cuatro = await abrirComo(browser, CUATRO);
  await cuatro.goto('/avisos');
  await expect(cuatro.getByText('Quedaron pocos en Caminata de prueba de mañana. Traé a alguien o probemos otro día.')).toBeVisible();
  for (const pagina of [dos, uno, tres, cuatro]) await pagina.context().close();
});

test('27 · Sin confirmar a las 12 h: la admin ve cuántos llegaron y no contestaron "¿Todo bien?"; nadie más', async ({ browser }) => {
  const [UNO_, DOS, TRES] = PERSONAS;
  const base = baseLocal();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const horas = horasDesdeAhora();
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: 'Caminata de prueba de anoche', modalidad: 'presencial', inicia_en: horas(96), cierra_en: horas(47), minimo: 5,
    duracion_min: 120, lugar_id: lugar!.id, organizador_id: idDe(UNO_),
  }).select('id').single();
  expect(error).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  for (const p of PERSONAS) {
    const fila = { evento_id: ganas!.id, perfil_id: idDe(p) };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }
  // Empezó hace 16 h y duró 2: terminó hace 14 h. Dos y Tres llegaron; solo Tres contestó.
  expect((await base.from('eventos').update({ inicia_en: horas(-16), cierra_en: horas(-41) }).eq('id', ganas!.id)).error).toBeNull();
  for (const p of [DOS, TRES]) expect((await base.from('llegadas').insert({ evento_id: ganas!.id, perfil_id: idDe(p) })).error).toBeNull();
  expect((await base.from('todo_bien').insert({ evento_id: ganas!.id, perfil_id: idDe(TRES), bien: true })).error).toBeNull();

  const dos = await abrirComo(browser, DOS);
  await dos.goto('/admin/resultados');
  await expect(dos.getByText('Esta página no está disponible')).toBeVisible();
  await expect(dos.getByText('Sin confirmar a las 12 h')).toHaveCount(0);
  await dos.context().close();

  const quitarAdmin = await hacerAdmin(PERSONAS[4]);
  try {
    const admin = await abrirComo(browser, PERSONAS[4]);
    await admin.goto('/admin/resultados');
    const fila = admin.getByRole('list', { name: 'Sin confirmar a las 12 h' }).getByRole('listitem').filter({ hasText: 'Caminata de prueba de anoche' });
    await expect(fila.getByText('1 sin confirmar')).toBeVisible();
    await expect(fila.getByText(/llegaron 2/)).toBeVisible();
    await capturar(admin, 'admin-sin-confirmar-12h');
    await sinDesborde(admin);
    await admin.context().close();
  } finally {
    await quitarAdmin();
  }
});

test('28 · ¿Ya estás en casa?: Dos dice "Sí, ya estoy" y sale WhatsApp; Tres no ve la tarjeta; la admin ve que Dos ya contestó', async ({ browser }) => {
  const [UNO_, DOS, TRES, CUATRO] = PERSONAS;
  const TITULO = 'Cena de prueba de hoy';
  const base = baseLocal();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const horas = horasDesdeAhora();
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: TITULO, modalidad: 'presencial', inicia_en: horas(96), cierra_en: horas(47), minimo: 5,
    duracion_min: 120, lugar_id: lugar!.id, organizador_id: idDe(UNO_),
  }).select('id').single();
  expect(error).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  for (const p of PERSONAS) {
    const fila = { evento_id: ganas!.id, perfil_id: idDe(p) };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }
  // Empezó hace 2 h 40 min y duró 2 h: terminó hace 40 min. Dos y Cuatro marcaron "Ya llegué"; Tres no.
  expect((await base.from('eventos').update({ inicia_en: horas(-160 / 60), cierra_en: horas(-30) }).eq('id', ganas!.id)).error).toBeNull();
  for (const p of [DOS, CUATRO]) expect((await base.from('llegadas').insert({ evento_id: ganas!.id, perfil_id: idDe(p) })).error).toBeNull();

  const dos = await abrirComo(browser, DOS);
  await dos.context().route('https://wa.me/**', (ruta) => ruta.fulfill({ body: 'WhatsApp de prueba' }));
  await dos.goto('/semana');
  const tarjeta = dos.getByRole('form', { name: '¿Ya estás en casa?' }).filter({ hasText: TITULO });
  await expect(tarjeta).toBeVisible();
  await expect(dos.getByText(`¿Todo bien en ${TITULO}?`)).toHaveCount(0);
  await capturar(dos, 'ya-en-casa-pregunta');
  await sinDesborde(dos);
  const [whatsapp] = await Promise.all([dos.context().waitForEvent('page'), tarjeta.getByRole('button', { name: 'Sí, ya estoy' }).click()]);
  await whatsapp.waitForLoadState();
  expect(whatsapp.url()).toContain('https://wa.me/?text=');
  expect(decodeURIComponent(whatsapp.url())).toContain(`Ya llegué a casa de «${TITULO}», todo bien.`);
  await whatsapp.close();
  await expect(tarjeta).toHaveCount(0);
  await dos.reload();
  await expect(dos.getByRole('form', { name: '¿Ya estás en casa?' }).filter({ hasText: TITULO })).toHaveCount(0);
  await expect(dos.getByText(`¿Todo bien en ${TITULO}?`)).toHaveCount(0);
  await dos.context().close();

  const tres = await abrirComo(browser, TRES);
  await tres.goto('/semana');
  await expect(tres.getByRole('form', { name: '¿Ya estás en casa?' }).filter({ hasText: TITULO })).toHaveCount(0);
  await expect(tres.getByText(`¿Todo bien en ${TITULO}?`)).toBeVisible();
  await tres.context().close();

  // Pasan las 12 h: Dos ya contestó con su "Sí"; solo Cuatro queda sin confirmar.
  expect((await base.from('eventos').update({ inicia_en: horas(-16), cierra_en: horas(-41) }).eq('id', ganas!.id)).error).toBeNull();
  const quitarAdmin = await hacerAdmin(PERSONAS[4]);
  try {
    const admin = await abrirComo(browser, PERSONAS[4]);
    await admin.goto('/admin/resultados');
    const fila = admin.getByRole('list', { name: 'Sin confirmar a las 12 h' }).getByRole('listitem').filter({ hasText: TITULO });
    await expect(fila.getByText('1 sin confirmar')).toBeVisible();
    await expect(fila.getByText(/llegaron 2/)).toBeVisible();
    await admin.context().close();
  } finally {
    await quitarAdmin();
  }
});

test('29 · "Fuimos 6": Dos comparte lo que fue por WhatsApp, sin nombres y con su enlace; Uno no ve el botón', async ({ browser }) => {
  const DOS = PERSONAS[1];
  const base = baseLocal();
  // Las de los recorridos 8 y 9: ya terminaron, Dos y Tres llegaron, Uno no se apuntó.
  const { data: ganas } = await base.from('eventos').select('id').eq('titulo', 'Café y ajedrez').lt('inicia_en', new Date().toISOString()).single();
  const pagina = `/eventos/${ganas!.id}`;

  const dos = await abrirComo(browser, DOS);
  await dos.context().route('https://wa.me/**', (ruta) => ruta.fulfill({ body: 'WhatsApp de prueba' }));
  await dos.goto(pagina);
  const loQueFue = dos.getByRole('group', { name: 'Lo que fue' });
  await expect(loQueFue).toBeVisible();
  await loQueFue.scrollIntoViewIfNeeded();
  await capturar(dos, 'fuimos-compartir');
  await sinDesborde(dos);
  const [whatsapp] = await Promise.all([dos.context().waitForEvent('page'), loQueFue.getByRole('link', { name: 'Compartir lo que fue' }).click()]);
  await whatsapp.waitForLoadState();
  const texto = decodeURIComponent(new URL(whatsapp.url()).searchParams.get('text') ?? '');
  expect(texto).toMatch(/^Fuimos \d+ a «Café y ajedrez»/);
  expect(texto).toContain('¿Te animás al próximo?');
  expect(texto).toMatch(/\/(eventos|comunidades)\/[^\s?]+\?de=[a-z0-9]{8}$/);
  for (const p of PERSONAS) expect(texto).not.toContain(p.nombre);
  await whatsapp.close();
  await dos.context().close();

  const uno = await abrirComo(browser, UNO);
  await uno.goto(pagina);
  await expect(uno.getByRole('heading', { name: 'Café y ajedrez' })).toBeVisible();
  await expect(uno.getByRole('link', { name: 'Compartir lo que fue' })).toHaveCount(0);
  await uno.context().close();
});

test('30 · Primeras ganas de tu zona: Ocho, sin ganas, elige su zona y se suma en un toque a las que ya esperan gente', async ({ browser }) => {
  const OCHO: Persona = { numero: 8, nombre: 'Prueba Ocho', correo: 'prueba8@dora.test' };
  const BLOQUE = 'Estas ganas ya están esperando gente en tu zona';
  const base = baseLocal();
  const { data: cuenta, error: errorCuenta } = await base.auth.admin.createUser({ email: OCHO.correo, password: CONTRASENA, email_confirm: true });
  expect(errorCuenta).toBeNull();
  const perfil = { id: cuenta.user!.id, nombre: OCHO.nombre, rol: 'Profesional', intereses: ['tecnologia'], confirmo_mayoria_en: new Date().toISOString() };
  expect((await base.from('perfiles').insert(perfil)).error).toBeNull();
  await writeFile(sesionDe(OCHO), JSON.stringify(await iniciarSesion(OCHO)));

  // Dos ganas reales de prueba en el lugar de prueba (Zona 1): a "Casi" le falta 1; a "Recién" le faltan 4.
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const horas = horasDesdeAhora();
  const crear = async (titulo: string, inicia: number, sumadas: Persona[]) => {
    const { data: ganas, error } = await base.from('eventos').insert({
      titulo, modalidad: 'presencial', inicia_en: horas(inicia), cierra_en: horas(inicia - 49), minimo: 5,
      duracion_min: 120, lugar_id: lugar!.id, organizador_id: idDe(UNO),
    }).select('id').single();
    expect(error).toBeNull();
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
    for (const p of [UNO, ...sumadas]) {
      const fila = { evento_id: ganas!.id, perfil_id: idDe(p) };
      expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
    }
  };
  await crear('Recién tiradas de prueba', 80, []);
  await crear('Casi armadas de prueba', 100, OTRAS.slice(0, 3));

  // Sin zona: Cerca sigue como siempre, sin el bloque, y nunca vacía.
  const ocho = await abrirComo(browser, OCHO);
  await ocho.goto('/inicio');
  await expect(ocho.getByRole('heading', { name: 'Cerca' })).toBeVisible();
  await expect(ocho.getByRole('heading', { name: BLOQUE })).toHaveCount(0);
  await expect(ocho.getByRole('region', { name: 'Cerca' }).getByRole('link').first()).toBeVisible();

  // Elige su zona en Editar perfil.
  await ocho.goto('/perfil');
  await ocho.getByLabel('Tu zona (opcional)').selectOption('Zona 1');
  await ocho.getByRole('button', { name: 'Guardar cambios' }).click();
  await ocho.waitForURL(/\/inicio/);

  const bloque = ocho.getByRole('region', { name: 'Ya esperan gente en tu zona' });
  await expect(bloque.getByRole('heading', { name: BLOQUE })).toBeVisible();
  const tarjetas = bloque.getByRole('listitem');
  await expect(tarjetas.first()).toContainText('Casi armadas de prueba');
  await expect(bloque).toContainText('Recién tiradas de prueba');
  await capturar(ocho, 'primeras-de-tu-zona');
  await sinDesborde(ocho);

  // "Yo también" en un toque: queda sumada (es la quinta, se arma) y el bloque ya no sale.
  await tarjetas.first().getByRole('button', { name: 'Yo también' }).click();
  await expect(ocho.getByRole('heading', { name: BLOQUE })).toHaveCount(0);
  const { data: armada } = await base.from('eventos').select('id').eq('titulo', 'Casi armadas de prueba').single();
  const { count } = await base.from('inscripciones').select('*', { count: 'exact', head: true }).eq('evento_id', armada!.id).eq('perfil_id', cuenta.user!.id);
  expect(count).toBe(1);
  await ocho.goto('/inicio');
  await expect(ocho.getByRole('heading', { name: 'Cerca' })).toBeVisible();
  await expect(ocho.getByRole('heading', { name: BLOQUE })).toHaveCount(0);
  await capturar(ocho, 'primeras-de-tu-zona-sumada');
  await ocho.context().close();
});

test('31 · Cuaderno de la beta: la admin ve los 7 pasos con cifras y «Del 1.º al 2.º»; Dos abre la misma página y no ve nada', async ({ browser }) => {
  const [, DOS] = PERSONAS;
  const dos = await abrirComo(browser, DOS);
  await dos.goto('/admin/cuaderno');
  await expect(dos.getByText('Esta página no está disponible')).toBeVisible();
  await expect(dos.getByRole('list', { name: 'Pasos del cuaderno' })).toHaveCount(0);
  await expect(dos.getByRole('region', { name: 'Del primero al segundo encuentro' })).toHaveCount(0);
  await dos.context().close();

  const quitarAdmin = await hacerAdmin(PERSONAS[4]);
  try {
    const admin = await abrirComo(browser, PERSONAS[4]);
    await admin.goto('/admin/resultados');
    await admin.getByRole('navigation', { name: 'Admin' }).getByRole('link', { name: 'Cuaderno' }).click();
    await expect(admin.getByRole('heading', { name: 'Cuaderno de la beta' })).toBeVisible();
    const pasos = admin.getByRole('list', { name: 'Pasos del cuaderno' }).getByRole('listitem');
    await expect(pasos).toHaveCount(7);
    await expect(pasos.first()).toContainText('Crearon su cuenta');
    await expect(pasos.first()).toContainText(/\d+/);
    await capturar(admin, 'admin-cuaderno-beta');
    await sinDesborde(admin);
    // "Del 1.º al 2.º" (s79-2): con pocos datos locales dice que son pocos, nunca un 0.
    const segundo = admin.getByRole('region', { name: 'Del primero al segundo encuentro' });
    await expect(segundo.getByRole('listitem')).toHaveCount(2);
    await expect(segundo).toContainText('Todavía pocos para sacar un porcentaje');
    await expect(segundo).not.toContainText(/(^|\s)0(\s|$)/);
    await segundo.scrollIntoViewIfNeeded();
    await capturar(admin, 'admin-cuaderno-del-primero-al-segundo');
    await sinDesborde(admin);
    await admin.context().close();
  } finally {
    await quitarAdmin();
  }
});

test('32 · Avisale al lugar: Uno, que organiza, le pide una mesa al lugar cuando ya se armó; Dos no ve el botón', async ({ browser }) => {
  const [UNO_, DOS, TRES, CUATRO, CINCO] = PERSONAS;
  const base = baseLocal();
  const { data: lugar } = await base.from('lugares').select('id, nombre').eq('nombre', LUGAR_DE_PRUEBA).single();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const horas = horasDesdeAhora();
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: 'Café para avisar al lugar', modalidad: 'presencial', inicia_en: horas(72), cierra_en: horas(47), minimo: 5,
    lugar_id: lugar!.id, organizador_id: idDe(UNO_),
  }).select('id').single();
  expect(error).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  const apuntar = async (p: Persona) => {
    const fila = { evento_id: ganas!.id, perfil_id: idDe(p) };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  };
  for (const p of [UNO_, DOS, TRES, CUATRO]) await apuntar(p);
  const pagina = `/eventos/${ganas!.id}`;

  // Con 4 todavía no se armó: no hay botón.
  const uno = await abrirComo(browser, UNO_);
  await uno.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await uno.goto(pagina);
  await expect(uno.getByRole('heading', { name: 'Café para avisar al lugar' })).toBeVisible();
  await expect(uno.getByRole('group', { name: 'Avisale al lugar' })).toHaveCount(0);

  // Con la quinta se armó: Uno ve el botón y el mensaje no lleva nombres.
  await apuntar(CINCO);
  await uno.reload();
  const aviso = uno.getByRole('group', { name: 'Avisale al lugar' });
  await expect(aviso).toBeVisible();
  await aviso.scrollIntoViewIfNeeded();
  await capturar(uno, 'avisale-al-lugar');
  await sinDesborde(uno);
  // El botón crea el enlace para el lugar y abre WhatsApp (s25-2): la prueba atrapa la ida a wa.me y lee el mensaje.
  await uno.context().route('https://wa.me/**', (r) => r.fulfill({ contentType: 'text/html', body: 'WhatsApp' }));
  const ida = uno.waitForRequest((r) => r.url().startsWith('https://wa.me/'));
  await aviso.getByRole('button', { name: 'Avisale al lugar' }).click();
  const conEnlace = new URL((await ida).url()).searchParams.get('text') ?? '';
  expect(conEnlace).toMatch(/ Para confirmar con un toque: \S+\/lugar\/[0-9a-f]{64}$/);
  const texto = conEnlace.replace(/ Para confirmar con un toque: \S+$/, '');
  await uno.goto(pagina);
  expect(texto).toMatch(/^Hola, somos 5 personas de DORA y nos vamos a juntar el .+ a las \d{2}:\d{2} en /);
  expect(texto).toContain(lugar!.nombre);
  expect(texto).toContain('¿Nos pueden guardar una mesa? Gracias.');
  for (const p of PERSONAS) expect(texto).not.toContain(p.nombre);
  await aviso.getByRole('button', { name: 'Copiar texto' }).click();
  await expect(aviso.getByRole('button', { name: 'Texto copiado' })).toBeVisible();
  expect(await uno.evaluate(() => navigator.clipboard.readText())).toBe(texto);
  await uno.context().close();

  // Quien solo se sumó no lo ve.
  const dos = await abrirComo(browser, DOS);
  await dos.goto(pagina);
  await expect(dos.getByRole('heading', { name: 'Café para avisar al lugar' })).toBeVisible();
  await expect(dos.getByRole('link', { name: 'Avisale al lugar' })).toHaveCount(0);
  await dos.context().close();
});

test('33 · Mínimos según riesgo: virtual con 2, desconocidos con 5 (quien organiza ve "Con 9 apuntados…"), ya coincidieron con 3 y la comunidad nace con 3', async ({ browser }) => {
  const [DOS, TRES] = OTRAS;
  const base = baseLocal();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const horas = horasDesdeAhora();
  const sumar = async (eventoId: string, personas: Persona[]) => {
    for (const p of personas) {
      const fila = { evento_id: eventoId, perfil_id: idDe(p) };
      expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
    }
  };
  /** Unas ganas de prueba de Uno (con Uno ya sumado); el mínimo guardado es el de siempre: la base lo baja según el riesgo. */
  const crear = async (titulo: string, modalidad: 'presencial' | 'virtual'): Promise<string> => {
    const { data: ganas, error } = await base.from('eventos').insert({
      titulo, modalidad, inicia_en: horas(120), cierra_en: horas(70), minimo: 5, duracion_min: 90,
      lugar_id: modalidad === 'presencial' ? lugar!.id : null, organizador_id: idDe(UNO),
    }).select('id').single();
    expect(error).toBeNull();
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
    await sumar(ganas!.id, [UNO]);
    return ganas!.id;
  };
  const uno = await abrirComo(browser, UNO);
  /** Abre las ganas como Uno y espera lo que se ve: "Falta 1 persona", "Faltan 4 personas" o "Se armó". */
  const veo = async (eventoId: string, texto: string, captura?: string) => {
    await uno.goto(`/eventos/${eventoId}`);
    await expect(uno.getByText(texto, { exact: true }).first()).toBeVisible();
    if (captura) await capturar(uno, captura);
    await sinDesborde(uno);
  };

  // (a) Virtual entre adultos: se arma con 2.
  const virtual = await crear('Charla virtual de prueba', 'virtual');
  await veo(virtual, 'Falta 1 persona', 'minimo-virtual-falta-1');
  await expect(uno.getByText('Se arma con 2', { exact: true })).toBeVisible();
  await sumar(virtual, [DOS]);
  await veo(virtual, 'Se armó', 'minimo-virtual-se-armo');

  // (b) En persona entre desconocidos: se arma con 5.
  const desconocidos = await crear('Caminata entre desconocidos de prueba', 'presencial');
  await veo(desconocidos, 'Faltan 4 personas', 'minimo-desconocidos-faltan-4');
  await expect(uno.getByText('Se arma con 5', { exact: true })).toBeVisible();
  // "Con 8 llegan 5": Uno, que organiza, ve a cuántas conviene apuntar; Dos, que se sumó, no.
  await expect(uno.getByText('Con 9 apuntados es muy probable que lleguen 5. Faltan 8.')).toBeVisible();
  await expect(uno.getByText('Cuenta aproximada: de cada 10 apuntados suelen llegar 6.')).toBeVisible();
  await capturar(uno, 'con-8-llegan-5-organiza');
  await sumar(desconocidos, [DOS]);
  const dos = await abrirComo(browser, DOS);
  await dos.goto(`/eventos/${desconocidos}`);
  await expect(dos.getByText('Faltan 3 personas', { exact: true }).first()).toBeVisible();
  await expect(dos.getByText(/es muy probable que lleguen/)).toHaveCount(0);
  await dos.context().close();

  // (c) En persona con gente que ya coincidió (llegada verificada juntas): se arma con 3.
  const antes = await crear('Encuentro anterior de prueba', 'presencial');
  const llegadas = [UNO, DOS, TRES].map((p) => ({ evento_id: antes, perfil_id: idDe(p), verificada: true }));
  expect((await base.from('llegadas').insert(llegadas)).error).toBeNull();
  const otraVez = await crear('Otra vez juntas de prueba', 'presencial');
  await sumar(otraVez, [DOS]);
  await veo(otraVez, 'Falta 1 persona', 'minimo-ya-coincidieron-falta-1');
  await expect(uno.getByText('Se arma con 3', { exact: true })).toBeVisible();
  await sumar(otraVez, [TRES]);
  await veo(otraVez, 'Se armó', 'minimo-ya-coincidieron-se-armo');
  await uno.context().close();

  // (d) Una comunidad abierta nace con 3: Uno la crea, Dos y Tres se unen.
  const creadora = await abrirComo(browser, UNO);
  await creadora.goto('/comunidades/nueva');
  await creadora.getByLabel('Nombre', { exact: true }).fill('Nace con tres de prueba');
  await creadora.getByLabel('¿De qué se trata?').selectOption({ label: 'Deporte' });
  await creadora.getByLabel(/Contá en una frase/).fill('Una comunidad de prueba para ver con cuántas nace.');
  await creadora.getByRole('button', { name: 'Crear comunidad' }).click();
  await creadora.waitForURL((u) => /^\/comunidades\/[^/]+$/.test(u.pathname) && !u.pathname.endsWith('/nueva'));
  const slug = new URL(creadora.url()).pathname.split('/').pop()!;
  await expect(creadora.getByRole('img', { name: '1 de 3 para nacer' })).toBeVisible();
  await creadora.context().close();
  for (const persona of [DOS, TRES]) {
    const pagina = await abrirComo(browser, persona);
    await pagina.goto(`/comunidades/${slug}`);
    await pagina.getByRole('button', { name: 'Unirme' }).click();
    await expect(pagina.getByRole('button', { name: 'Salir' })).toBeVisible();
    await pagina.context().close();
  }
  const vuelve = await abrirComo(browser, UNO);
  await vuelve.goto(`/comunidades/${slug}`);
  await expect(vuelve.getByText('Nace con tres de prueba nació')).toBeVisible();
  await capturar(vuelve, 'minimo-comunidad-nace-con-3');
  await sinDesborde(vuelve);
  await vuelve.context().close();
});

/** Espera a que el service worker de DORA ya esté a cargo de la página (sin él no hay "Sin internet"). */
async function conServiceWorker(pagina: Page) {
  await pagina.evaluate(() => navigator.serviceWorker.ready);
  await pagina.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

/** Todo lo que el service worker guardó en el teléfono, como rutas (con su ?url= si es una imagen). */
async function loGuardadoEnElTelefono(pagina: Page): Promise<string[]> {
  return pagina.evaluate(async () => {
    const rutas: string[] = [];
    for (const nombre of await caches.keys()) {
      for (const pedido of await (await caches.open(nombre)).keys()) {
        const url = new URL(pedido.url);
        rutas.push(url.pathname + url.search);
      }
    }
    return rutas;
  });
}

test('34 · DORA instalable: ícono y pantalla completa; sin red se ve "Sin internet"; nunca se guarda una página con sesión', async ({ browser }) => {
  const pagina = await (await browser.newContext()).newPage();
  const manifest = await (await pagina.request.get('/manifest.webmanifest')).json();
  expect(manifest).toMatchObject({ name: 'DORA', display: 'standalone', start_url: '/', lang: 'es-GT' });
  for (const icono of manifest.icons as { src: string }[]) {
    expect((await pagina.request.get(icono.src)).status(), icono.src).toBe(200);
  }

  await pagina.goto('/entrar');
  await conServiceWorker(pagina);
  await pagina.context().setOffline(true);
  await pagina.goto('/inicio');
  await expect(pagina.getByRole('heading', { name: 'Sin internet' })).toBeVisible();
  await expect(pagina.getByRole('button', { name: 'Intentar de nuevo' })).toBeVisible();
  await capturar(pagina, 'sin-internet');
  await sinDesborde(pagina);
  await pagina.context().setOffline(false);
  await pagina.getByRole('button', { name: 'Intentar de nuevo' }).click();
  await expect(pagina).toHaveURL(/\/(inicio|entrar)/);
  await pagina.context().close();

  const uno = await abrirComo(browser, UNO);
  await uno.goto('/semana');
  await conServiceWorker(uno);
  await uno.reload();
  await uno.context().setOffline(true);
  const guardado = await loGuardadoEnElTelefono(uno);
  expect(guardado).toContain('/sin-internet');
  const fueraDeLoFijo = guardado.filter((ruta) => ruta !== '/sin-internet' && !/^\/(_next\/static|marca)\//.test(ruta) && !ruta.startsWith('/_next/image?url=%2Fmarca%2F'));
  expect(fueraDeLoFijo, 'el service worker guardó algo que puede traer datos de la sesión').toEqual([]);
  await uno.context().close();
});

/** Crea una persona de prueba con su perfil (directo en la base local) y guarda su sesión. Devuelve su id. */
async function personaConPerfil(persona: Persona, intereses: string[], metadatos: Record<string, string> = {}): Promise<string> {
  const base = baseLocal();
  const { data, error } = await base.auth.admin.createUser({ email: persona.correo, password: CONTRASENA, email_confirm: true, user_metadata: metadatos });
  expect(error).toBeNull();
  const perfil = { id: data.user!.id, nombre: persona.nombre, rol: 'Profesional', intereses, confirmo_mayoria_en: new Date().toISOString() };
  expect((await base.from('perfiles').insert(perfil)).error).toBeNull();
  await writeFile(sesionDe(persona), JSON.stringify(await iniciarSesion(persona)));
  return data.user!.id;
}

test('35 · Perfil en 1 minuto: logros reales, portada que se arma sola y "Perfil listo" una sola vez', async ({ browser }) => {
  const DIEZ: Persona = { numero: 10, nombre: 'Prueba Diez', correo: 'prueba10@dora.test' };
  const ONCE: Persona = { numero: 11, nombre: 'Prueba Once', correo: 'prueba11@dora.test' };
  await personaConPerfil(DIEZ, ['musica']);

  // Diez, recién llegada: los 4 pendientes y ningún número inventado.
  const diez = await abrirComo(browser, DIEZ);
  await diez.goto('/perfil');
  const tarjeta = diez.locator('[data-logros]');
  await expect(tarjeta).toHaveAttribute('data-logros', '0');
  await expect(tarjeta.getByText('0 de 4')).toBeVisible();
  await expect(tarjeta.locator('[data-hecho="false"]')).toHaveCount(4);
  await expect(diez.locator('[data-portada]')).toHaveAttribute('data-portada', 'a-medias');
  await capturar(diez, 'perfil-sin-logros');
  await sinDesborde(diez);

  // 2 intereses más + zona + guardar = 4 toques.
  await diez.getByRole('checkbox', { name: 'Lectura y escritura' }).check();
  await diez.getByRole('checkbox', { name: 'Deporte' }).check();
  await diez.getByLabel('Tu zona (opcional)').selectOption('Zona 10');
  await diez.getByRole('button', { name: 'Guardar cambios' }).click();
  await diez.waitForURL(/\/inicio/);
  await diez.goto('/perfil');
  await expect(diez.locator('[data-portada]')).toHaveAttribute('data-portada', 'armada');
  await expect(diez.locator('[data-logro="intereses"]')).toHaveAttribute('data-hecho', 'true');
  await expect(diez.getByText('1 de 4')).toBeVisible();
  await capturar(diez, 'perfil-portada-armada');
  await diez.context().close();

  // Once ya tiene todo: foto de su cuenta, 3 intereses, una comunidad y un "Yo también".
  const onceId = await personaConPerfil(ONCE, ['arte', 'baile', 'musica'], { avatar_url: '/marca/app/icono-192.png' });
  const base = baseLocal();
  const { data: comunidad } = await base.from('comunidades').select('id').limit(1).single();
  expect((await base.from('miembros').insert({ comunidad_id: comunidad!.id, perfil_id: onceId })).error).toBeNull();
  const { data: eventos } = await base.from('eventos').select('id').eq('cancelado', false).order('inicia_en', { ascending: false }).limit(10);
  let apuntada = false;
  for (const e of eventos ?? []) {
    if (!(await base.from('inscripciones').insert({ evento_id: e.id, perfil_id: onceId })).error) { apuntada = true; break; }
  }
  expect(apuntada, 'Once no se pudo apuntar a ninguna ganas de prueba').toBe(true);

  const once = await abrirComo(browser, ONCE);
  await once.goto('/perfil');
  const celebracion = once.getByRole('dialog', { name: 'Perfil listo' });
  await expect(celebracion).toBeVisible();
  await expect(once.locator('[data-logros]')).toHaveCount(0);
  await once.waitForTimeout(2200);
  await capturar(once, 'perfil-listo');
  await sinDesborde(once);
  await celebracion.getByRole('button', { name: 'Listo' }).click();
  await once.reload();
  await expect(once.getByRole('heading', { name: ONCE.nombre })).toBeVisible();
  await expect(celebracion).toHaveCount(0);
  await expect(once.locator('[data-logros]')).toHaveCount(0);
  await expect(once.locator('[data-portada] img')).toBeVisible();
  await once.context().close();
});

test('36 · Invitar a instalar: en iPhone 3 pasos y "Ahora no" la oculta; instalada no sale; en Android, "Instalar"', async ({ browser }) => {
  const DOCE: Persona = { numero: 12, nombre: 'Prueba Doce', correo: 'prueba12@dora.test' };
  const TRECE: Persona = { numero: 13, nombre: 'Prueba Trece', correo: 'prueba13@dora.test' };
  const doceId = await personaConPerfil(DOCE, ['musica']);
  await personaConPerfil(TRECE, ['arte']);
  const base = baseLocal();
  const { data: comunidad } = await base.from('comunidades').select('id').limit(1).single();
  expect((await base.from('miembros').insert({ comunidad_id: comunidad!.id, perfil_id: doceId })).error).toBeNull();
  const tarjetaEn = (pagina: Page) => pagina.getByRole('region', { name: 'Instalar DORA' });
  const semanaLista = async (pagina: Page) => {
    await pagina.goto('/semana');
    await expect(pagina.getByRole('heading', { name: 'Mi semana' })).toBeVisible();
    await pagina.waitForLoadState('networkidle');
  };

  // Trece todavía no hizo nada: no hay nada a qué volver, no se invita.
  const trece = await abrirComo(browser, TRECE);
  await semanaLista(trece);
  await expect(tarjetaEn(trece)).toHaveCount(0);
  await trece.context().close();

  // Doce, en Safari de iPhone: "Cómo" abre los 3 pasos; "Ahora no" la oculta y al recargar no vuelve.
  const iphone = await abrirComo(browser, DOCE);
  await semanaLista(iphone);
  const tarjeta = tarjetaEn(iphone);
  await expect(tarjeta).toHaveAttribute('data-instalar', 'pasos-iphone');
  await tarjeta.getByRole('button', { name: 'Cómo' }).click();
  await expect(tarjeta.getByRole('list', { name: 'Cómo instalar DORA en iPhone' }).getByRole('listitem')).toHaveCount(3);
  await capturar(iphone, 'instalar-iphone');
  await sinDesborde(iphone);
  await tarjeta.getByRole('button', { name: 'Ahora no' }).click();
  await expect(tarjeta).toHaveCount(0);
  await semanaLista(iphone);
  await expect(tarjetaEn(iphone)).toHaveCount(0);
  await iphone.context().close();

  // Doce abriendo DORA desde el ícono (pantalla completa): no se invita.
  const instalada = await browser.newContext({ storageState: sesionDe(DOCE) });
  await instalada.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }));
  const desdeIcono = await instalada.newPage();
  await semanaLista(desdeIcono);
  await expect(tarjetaEn(desdeIcono)).toHaveCount(0);
  await instalada.close();

  // Doce en Android: cuando Chrome ofrece instalar, sale "Instalar" y abre la ventana del sistema.
  const android = await (await browser.newContext({ ...devices['Pixel 5'], viewport: { width: 390, height: 844 }, storageState: sesionDe(DOCE) })).newPage();
  await semanaLista(android);
  await expect(tarjetaEn(android)).toHaveCount(0);
  await android.evaluate(() => {
    const oferta = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: async () => { (window as unknown as { pidioInstalar: boolean }).pidioInstalar = true; },
      userChoice: Promise.resolve({ outcome: 'accepted' }),
    });
    window.dispatchEvent(oferta);
  });
  await expect(tarjetaEn(android)).toHaveAttribute('data-instalar', 'boton');
  await capturar(android, 'instalar-android');
  await sinDesborde(android);
  await tarjetaEn(android).getByRole('button', { name: 'Instalar' }).click();
  expect(await android.evaluate(() => (window as unknown as { pidioInstalar?: boolean }).pidioInstalar)).toBe(true);
  await expect(tarjetaEn(android)).toHaveCount(0);
  await android.context().close();
});

test('37 · Ensayo de la beta: Catorce llega por el enlace de una comunidad y termina en casa, con todo lo de esta semana', async ({ browser }) => {
  const CATORCE: Persona = { numero: 14, nombre: 'Prueba Catorce', correo: 'prueba14@dora.test' };
  const [UNO_, DOS, TRES, CUATRO, CINCO] = PERSONAS;
  const TITULO = 'Ensayo de la beta de prueba';
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const horas = horasDesdeAhora();

  // Una comunidad abierta ya nacida (3), con unas ganas en persona entre desconocidos: se arma con 5 y Uno ya va.
  const { data: comunidad, error: errorComunidad } = await base.from('comunidades')
    .insert({ slug: 'ensayo-beta-de-prueba', nombre: 'Ensayo de prueba', tipo: 'abierta', creada_por: idDe(UNO_) }).select('id, slug').single();
  expect(errorComunidad).toBeNull();
  // Quien la crea ya queda adentro (lo hace la base): se suman Dos y Tres.
  for (const p of [UNO_, DOS, TRES]) {
    const fila = { comunidad_id: comunidad!.id, perfil_id: idDe(p) };
    expect((await base.from('miembros').upsert(fila, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: TITULO, modalidad: 'presencial', inicia_en: horas(30), cierra_en: horas(5), minimo: 5, duracion_min: 120,
    lugar_id: lugar!.id, organizador_id: idDe(UNO_), comunidad_id: comunidad!.id,
  }).select('id').single();
  expect(error).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  const apuntar = async (p: Persona) => expect((await base.from('inscripciones')
    .upsert({ evento_id: ganas!.id, perfil_id: idDe(p) }, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  await apuntar(UNO_);

  // Catorce no tiene cuenta: abre el enlace de la comunidad y ve su próxima quedada, sin lugar exacto ni hora.
  const contexto = await browser.newContext();
  await contexto.route('https://wa.me/**', (ruta) => ruta.fulfill({ body: 'WhatsApp de prueba' }));
  const catorce = await contexto.newPage();
  await catorce.goto(`/comunidades/${comunidad!.slug}`);
  const loQueViene = catorce.getByRole('region', { name: 'Lo que viene' });
  await expect(loQueViene.getByText(TITULO)).toBeVisible();
  await expect(loQueViene.getByText(/Faltan 4 personas/)).toBeVisible();
  await capturar(catorce, 'ensayo-comunidad-sin-cuenta');
  await sinDesborde(catorce);

  // Toca la quedada y "Yo también": entra con su correo y completa su perfil (18+); vuelve directo a las ganas.
  await loQueViene.getByRole('link', { name: new RegExp(TITULO) }).click();
  await expect(catorce.getByRole('heading', { name: TITULO })).toBeVisible();
  await catorce.getByRole('button', { name: 'Yo también' }).click();
  await expect(catorce).toHaveURL(/\/entrar\?para=ganas$/);
  await catorce.getByLabel('Tu correo').fill(CATORCE.correo);
  await catorce.getByRole('button', { name: /^Mandarme (un código|el enlace)$/ }).click();
  await expect(catorce.getByText('Revisá tu correo')).toBeVisible();
  const correo = await ultimoCorreoDe(CATORCE);
  if (CORREO_TRAE_CODIGO) {
    await catorce.getByLabel('Código').fill(correo.html.match(/>\s*(\d{6})\s*</)![1]);
    await catorce.getByRole('button', { name: 'Entrar', exact: true }).click();
  } else {
    const direcciones = [...correo.html.matchAll(/href="([^"]+)"/g)].map(([, url]) => url.replaceAll('&amp;', '&'));
    await catorce.goto(direcciones.find((url) => url.includes('/auth/confirmar?'))!);
  }
  await expect(catorce).toHaveURL(/\/bienvenida$/);
  await catorce.getByLabel('Tu nombre').fill(CATORCE.nombre);
  await catorce.getByLabel('Deporte').check();
  await catorce.getByLabel(/Tengo 18 años o más/).check();
  await catorce.getByRole('button', { name: 'Entrar a DORA' }).click();
  await expect(catorce).toHaveURL(new RegExp(`/eventos/${ganas!.id}`));

  // Perfil en 1 minuto (s16-1): de 0 de 4, con 2 intereses más la portada se arma.
  await catorce.goto('/perfil');
  await expect(catorce.locator('[data-logros]').getByText('0 de 4')).toBeVisible();
  await catorce.getByRole('checkbox', { name: 'Lectura y escritura' }).check();
  await catorce.getByRole('checkbox', { name: 'Música' }).check();
  await catorce.getByRole('button', { name: 'Guardar cambios' }).click();
  await catorce.waitForURL(/\/inicio/);
  await catorce.goto('/perfil');
  await expect(catorce.locator('[data-portada]')).toHaveAttribute('data-portada', 'armada');
  await capturar(catorce, 'ensayo-perfil');
  await sinDesborde(catorce);

  // "Yo también": es la segunda de 5.
  await catorce.goto(`/eventos/${ganas!.id}`);
  await catorce.getByRole('button', { name: 'Yo también' }).click();
  await expect(catorce.getByRole('button', { name: 'Ya no voy' })).toBeVisible();
  await catorce.goto('/perfil');
  await expect(catorce.locator('[data-logro="yo-tambien"]')).toHaveAttribute('data-hecho', 'true');

  // Ya hizo algo: Mi semana la invita a instalar DORA (s19-2; en iPhone, los 3 pasos).
  await catorce.goto('/semana');
  const instalar = catorce.getByRole('region', { name: 'Instalar DORA' });
  await expect(instalar).toHaveAttribute('data-instalar', 'pasos-iphone');
  await capturar(catorce, 'ensayo-instalar');
  await sinDesborde(catorce);

  // Dos, Tres y Cuatro se suman: son 5 y se arma.
  for (const p of [DOS, TRES, CUATRO]) await apuntar(p);
  await catorce.goto(`/eventos/${ganas!.id}`);
  await expect(catorce.getByText('Se armó')).toBeVisible();
  await capturar(catorce, 'ensayo-se-armo');
  await sinDesborde(catorce);

  // Ya armada (s20-1, s21-1): guarda en su calendario y ve cómo llegar al lugar del catálogo.
  await expect(catorce.getByRole('link', { name: 'Guardar en mi calendario' })).toBeVisible();
  const ics = await catorce.request.get(`/eventos/${ganas!.id}/calendario`);
  expect(ics.status()).toBe(200);
  expect((await ics.text()).replace(/\r\n /g, '')).toContain(`SUMMARY:${TITULO}`);
  const maps = catorce.getByRole('link', { name: 'Abrir en Maps' });
  await expect(maps).toBeVisible();
  // Waze solo sale si el lugar tiene coordenadas (lo revisa el recorrido 43); aquí basta Maps.
  await maps.scrollIntoViewIfNeeded();
  await capturar(catorce, 'ensayo-calendario-y-como-llegar');
  await sinDesborde(catorce);
  // Cinco no se apuntó: el calendario de estas ganas no existe para ella.
  const cinco = await abrirComo(browser, CINCO);
  expect((await cinco.request.get(`/eventos/${ganas!.id}/calendario`)).status()).toBe(404);
  await cinco.context().close();

  // Mi semana (s22-1): en "Se armó", con su botón de calendario.
  await catorce.goto('/semana');
  const seArmo = catorce.getByRole('region', { name: 'Se armó' });
  await expect(seArmo.getByRole('link', { name: new RegExp(TITULO) })).toBeVisible();
  await expect(seArmo.getByRole('link', { name: 'Guardar en mi calendario' })).toBeVisible();
  await capturar(catorce, 'ensayo-se-armo-en-mi-semana');
  await sinDesborde(catorce);

  // Llega el día: faltan 10 minutos, está en el lugar y toca "Ya llegué".
  const mover = async (inicia: Date) => {
    const cierra = new Date(inicia.getTime() - 24 * 3_600_000);
    expect((await base.from('eventos').update({ inicia_en: inicia.toISOString(), cierra_en: cierra.toISOString() }).eq('id', ganas!.id)).error).toBeNull();
  };
  await mover(new Date(Date.now() + 10 * 60_000));
  await contexto.grantPermissions(['geolocation']);
  await contexto.setGeolocation({ latitude: 14.6201, longitude: -90.5101 });
  await catorce.goto(`/eventos/${ganas!.id}`);
  // "Tu sello" (s28-1): antes de llegar, "Tus sellos" está vacío y lleva a Cerca; al tocar "Ya llegué", el n.º 1.
  await catorce.goto('/semana');
  const sinSellos = catorce.getByRole('region', { name: 'Tus sellos' });
  await expect(sinSellos.getByText('Tu primer sello te espera en tu primer encuentro.')).toBeVisible();
  await expect(sinSellos.getByRole('link', { name: 'Ver Cerca' })).toHaveAttribute('href', '/inicio');
  await catorce.goto(`/eventos/${ganas!.id}`);
  await catorce.getByRole('button', { name: 'Ya llegué' }).click();
  await expect(catorce.getByText('Llegaste. Sello n.º 1', { exact: true })).toBeVisible();
  await capturar(catorce, 'ensayo-sello');

  // Terminó hace 40 min: en Mi semana, "¿Ya estás en casa?" → "Sí, ya estoy" y sale WhatsApp.
  await mover(new Date(Date.now() - 160 * 60_000));
  await catorce.goto('/semana');
  const enCasa = catorce.getByRole('form', { name: '¿Ya estás en casa?' }).filter({ hasText: TITULO });
  await expect(enCasa).toBeVisible();
  await capturar(catorce, 'ensayo-ya-en-casa');
  await sinDesborde(catorce);
  const [whatsapp] = await Promise.all([contexto.waitForEvent('page'), enCasa.getByRole('button', { name: 'Sí, ya estoy' }).click()]);
  await whatsapp.waitForLoadState();
  expect(decodeURIComponent(whatsapp.url())).toContain(`Ya llegué a casa de «${TITULO}», todo bien.`);

  // Dos llegadas verificadas antes en esa comunidad (s22-2; la de hoy no cuenta: el lugar de prueba no tiene coordenadas):
  // "Para armar" la invita una sola vez, con el nombre de la comunidad.
  const { data: suPerfil } = await base.from('perfiles').select('id').eq('nombre', CATORCE.nombre).single();
  for (const haceHoras of [170, 340]) {
    const { data: anterior, error: errorAnterior } = await base.from('eventos').insert({
      titulo: 'Ensayo anterior de prueba', modalidad: 'presencial', inicia_en: horas(30), cierra_en: horas(5), minimo: 5, duracion_min: 120,
      lugar_id: lugar!.id, organizador_id: idDe(UNO_), comunidad_id: comunidad!.id,
    }).select('id').single();
    expect(errorAnterior).toBeNull();
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', anterior!.id).neq('revision', 'no_requiere')).error).toBeNull();
    for (const id of [idDe(UNO_), idDe(DOS), idDe(TRES), idDe(CUATRO), suPerfil!.id]) {
      const fila = { evento_id: anterior!.id, perfil_id: id };
      expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
    }
    expect((await base.from('eventos').update({ inicia_en: horas(-haceHoras), cierra_en: horas(-haceHoras - 25) }).eq('id', anterior!.id)).error).toBeNull();
    expect((await base.from('llegadas').insert({ evento_id: anterior!.id, perfil_id: suPerfil!.id, verificada: true })).error).toBeNull();
  }
  await catorce.goto('/semana');
  const paraArmar = catorce.getByRole('region', { name: 'Para armar' });
  const batuta = paraArmar.getByRole('form', { name: 'Armar el próximo en Ensayo de prueba' });
  await expect(batuta).toHaveCount(1);
  await expect(batuta.getByText('¿Armás el próximo?', { exact: true })).toBeVisible();
  await batuta.scrollIntoViewIfNeeded();
  await capturar(catorce, 'ensayo-para-armar');
  await sinDesborde(catorce);

  // "Tus sellos" al fondo: 3 sellos, el de hoy (n.º 3, sin verificar: el lugar de prueba no tiene coordenadas) primero.
  const sellos = catorce.getByRole('region', { name: 'Tus sellos' });
  await expect(sellos.getByRole('listitem')).toHaveCount(3);
  await expect(sellos.getByRole('listitem').first()).toContainText('Sello n.º 3');
  await expect(sellos.getByRole('listitem').first()).toContainText(TITULO);
  await expect(sellos.getByRole('listitem').first()).toContainText('sin verificar');
  await expect(sellos.getByRole('listitem').last()).toContainText('Sello n.º 1');
  await expect(sellos.getByRole('listitem').last()).not.toContainText('sin verificar');
  await sellos.scrollIntoViewIfNeeded();
  await capturar(catorce, 'ensayo-tus-sellos');
  await sinDesborde(catorce);
  await contexto.close();

  // Otra persona no ve los sellos de Catorce: Dos se apuntó a las anteriores, pero no llegó.
  const dos = await abrirComo(browser, DOS);
  await dos.goto('/semana');
  await expect(dos.getByRole('region', { name: 'Tus sellos' })).toBeVisible();
  await expect(dos.getByRole('region', { name: 'Tus sellos' }).getByText('Ensayo anterior de prueba')).toHaveCount(0);
  await dos.context().close();
});

test('38 · Pasar la batuta: quien ya llegó 2 veces arma el próximo; "Ahora no" la esconde; quien organiza no la ve', async ({ browser }) => {
  const [UNO_, DOS, TRES, CUATRO, CINCO] = PERSONAS;
  const TITULO = 'Batuta de prueba';
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const horas = horasDesdeAhora();

  // Una comunidad abierta de Uno con dos encuentros ya pasados (hace una semana y anoche).
  const { data: comunidad, error: errorComunidad } = await base.from('comunidades')
    .insert({ slug: 'batuta-de-prueba', nombre: 'Batuta de prueba', tipo: 'abierta', creada_por: idDe(UNO_) }).select('id, slug').single();
  expect(errorComunidad).toBeNull();
  for (const p of [UNO_, DOS, TRES, CUATRO, CINCO]) {
    const fila = { comunidad_id: comunidad!.id, perfil_id: idDe(p) };
    expect((await base.from('miembros').upsert(fila, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  const encuentroPasado = async (haceHoras: number) => {
    const { data: ganas, error } = await base.from('eventos').insert({
      titulo: TITULO, modalidad: 'presencial', inicia_en: horas(30), cierra_en: horas(5), minimo: 5, duracion_min: 120,
      lugar_id: lugar!.id, organizador_id: idDe(UNO_), comunidad_id: comunidad!.id,
    }).select('id').single();
    expect(error).toBeNull();
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
    for (const p of [UNO_, DOS, TRES, CUATRO, CINCO]) {
      const fila = { evento_id: ganas!.id, perfil_id: idDe(p) };
      expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
    }
    expect((await base.from('eventos').update({ inicia_en: horas(-haceHoras), cierra_en: horas(-haceHoras - 25) }).eq('id', ganas!.id)).error).toBeNull();
    return ganas!.id;
  };
  const primero = await encuentroPasado(170);
  const segundo = await encuentroPasado(16);
  // Dos y Cuatro llegaron a los dos (verificado por el teléfono); Tres, solo al segundo.
  const llegada = (evento: string, p: Persona) => base.from('llegadas').insert({ evento_id: evento, perfil_id: idDe(p), verificada: true });
  for (const p of [DOS, CUATRO]) expect((await llegada(primero, p)).error).toBeNull();
  for (const p of [DOS, TRES, CUATRO]) expect((await llegada(segundo, p)).error).toBeNull();

  // Dos ve la línea debajo de "¿Repetimos?" y toca "Armar el próximo": el formulario arranca lleno y no crea nada solo.
  const dos = await abrirComo(browser, DOS);
  await dos.goto(`/eventos/${segundo}`);
  const batuta = dos.getByRole('form', { name: 'Armar el próximo' });
  await expect(batuta.getByText('¿Armás el próximo?', { exact: true })).toBeVisible();
  await capturar(dos, 'batuta-invitacion');
  await sinDesborde(dos);
  await batuta.getByRole('link', { name: 'Armar el próximo' }).click();
  await expect(dos).toHaveURL(new RegExp(`/comunidades/${comunidad!.slug}/eventos/nuevo\\?armar=${segundo}$`));
  await expect(dos.getByLabel('Nombre', { exact: true })).toHaveValue(TITULO);
  await expect(dos.getByText(LUGAR_DE_PRUEBA).first()).toBeVisible();
  await expect(dos.getByLabel('Día', { exact: true })).not.toHaveValue('');
  await capturar(dos, 'batuta-formulario-lleno');
  await sinDesborde(dos);
  // Las ganas nuevas pasan por lo de siempre: si es su primer presencial, una persona de DORA las revisa.
  const proposito = dos.getByLabel('¿Por qué y para quién es?');
  const primerPresencial = await proposito.isVisible();
  if (primerPresencial) await proposito.fill('Seguir juntándonos, para quienes ya vienen.');
  await dos.getByLabel('Gratis').check();
  await dos.getByRole('button', { name: 'Publicar' }).click();
  await expect(dos).toHaveURL(/\/eventos\/[0-9a-f-]{36}$/);
  expect(dos.url()).not.toContain(segundo);
  if (primerPresencial) await expect(dos.getByText(/una persona de DORA lo está revisando/)).toBeVisible();
  await dos.context().close();

  // Cuatro dice "Ahora no" y al recargar ya no la ve.
  const cuatro = await abrirComo(browser, CUATRO);
  await cuatro.goto(`/eventos/${segundo}`);
  const deCuatro = cuatro.getByRole('form', { name: 'Armar el próximo' });
  // Primero esperar a que aparezca (llega por streaming): si no, el "oculto" se cumplía antes de tocar nada.
  await expect(deCuatro).toBeVisible();
  await deCuatro.getByRole('button', { name: 'Ahora no' }).click();
  await expect(deCuatro).toBeHidden();
  await cuatro.reload();
  await expect(cuatro.getByRole('form', { name: '¿Repetimos?' })).toBeVisible();
  await expect(cuatro.getByRole('form', { name: 'Armar el próximo' })).toHaveCount(0);
  await cuatro.context().close();

  // Tres llegó una sola vez y Uno es quien organiza: ninguno la ve.
  for (const p of [TRES, UNO_]) {
    const pagina = await abrirComo(browser, p);
    await pagina.goto(`/eventos/${segundo}`);
    await expect(pagina.getByRole('heading', { name: TITULO })).toBeVisible();
    await expect(pagina.getByRole('form', { name: 'Armar el próximo' })).toHaveCount(0);
    await pagina.context().close();
  }
});

test('39 · Redes de la comunidad: quien la creó pone su Instagram (un wa.me no va); una admin la marca "Creador" en /admin; su perfil la enlaza; un miembro la ve sin editar', async ({ browser }) => {
  const [UNO_, DOS] = PERSONAS;
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', [UNO_.nombre, DOS.nombre]);
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const { data: comunidad, error } = await base.from('comunidades')
    .insert({ slug: 'redes-de-prueba', nombre: 'Redes de prueba', tipo: 'abierta', area: 'deporte', creada_por: idDe(UNO_) }).select('id, slug').single();
  expect(error).toBeNull();
  const fila = { comunidad_id: comunidad!.id, perfil_id: idDe(DOS) };
  expect((await base.from('miembros').upsert(fila, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();

  // Uno pega un wa.me en Web: el aviso ofrece el camino y no se guarda nada.
  const uno = await abrirComo(browser, UNO_);
  await uno.goto(`/comunidades/${comunidad!.slug}/editar`);
  const redes = uno.getByRole('form', { name: 'Redes de la comunidad' });
  await redes.getByLabel('Instagram').fill('@redes.prueba');
  await redes.getByLabel('Web').fill('https://wa.me/50255555555');
  await redes.getByRole('button', { name: 'Guardar redes' }).click();
  await expect(redes.getByText('Ese enlace no va aquí: en DORA nadie ve tu número. El Instagram sí.')).toBeVisible();
  await expect(redes.getByLabel('Instagram')).toHaveValue('@redes.prueba');
  await capturar(uno, 'redes-aviso-whatsapp');
  await sinDesborde(uno);
  await redes.getByLabel('Web').fill('');
  await redes.getByRole('button', { name: 'Guardar redes' }).click();
  await expect(redes.getByText('Listo, ya se ven en la comunidad.')).toBeVisible();
  await uno.goto(`/comunidades/${comunidad!.slug}`);
  await expect(uno.getByRole('link', { name: '@redes.prueba' })).toHaveAttribute('href', 'https://www.instagram.com/redes.prueba');
  await uno.context().close();

  // Dos no es admin: /admin/creadores no le muestra ningún botón.
  const curioso = await abrirComo(browser, DOS);
  await curioso.goto('/admin/creadores');
  await expect(curioso.getByRole('button', { name: /Marcar Creador/ })).toHaveCount(0);
  await curioso.context().close();

  // Una admin la marca "Creador" desde /admin/creadores.
  const deshacerAdmin = await hacerAdmin(PERSONAS[4]);
  try {
    const admin = await abrirComo(browser, PERSONAS[4]);
    await admin.goto('/admin/creadores');
    const lista = admin.getByRole('list', { name: 'Comunidades abiertas' });
    await expect(async () => {
      await lista.getByRole('button', { name: 'Marcar Creador · Redes de prueba' }).click({ timeout: 1000 });
      await expect(lista.getByRole('button', { name: 'Quitar Creador · Redes de prueba' })).toBeVisible({ timeout: 2000 });
    }).toPass();
    await capturar(admin, 'admin-creadores');
    await sinDesborde(admin);
    await admin.context().close();
  } finally {
    await deshacerAdmin();
  }

  // El perfil de Uno enlaza su comunidad con la marca, sin contar seguidores.
  const perfilUno = await abrirComo(browser, UNO_);
  await perfilUno.goto('/perfil');
  const creadas = perfilUno.getByRole('region', { name: 'Comunidades que creaste' });
  await expect(creadas.getByRole('link', { name: /Redes de prueba/ })).toHaveAttribute('href', `/comunidades/${comunidad!.slug}`);
  await expect(creadas.getByText('Creador', { exact: true })).toBeVisible();
  await expect(perfilUno.getByText(/seguidores/i)).toHaveCount(0);
  await capturar(perfilUno, 'perfil-comunidad-creada');
  await sinDesborde(perfilUno);
  await perfilUno.context().close();

  // Dos, miembro común, ve la marca y el Instagram, pero no edita.
  const dos = await abrirComo(browser, DOS);
  await dos.goto(`/comunidades/${comunidad!.slug}`);
  await expect(dos.getByText('Creador', { exact: true })).toBeVisible();
  await expect(dos.getByRole('link', { name: '@redes.prueba' })).toBeVisible();
  await expect(dos.getByRole('link', { name: 'Editar comunidad' })).toHaveCount(0);
  // Desde el 5 dic la comunidad sí cuenta seguidores (como Instagram); las personas nunca.
  await expect(dos.getByRole('list', { name: 'Números de la comunidad' }).getByText('Seguidores', { exact: true })).toBeVisible();
  await capturar(dos, 'redes-comunidad-creador');
  await sinDesborde(dos);
  await dos.context().close();

  // La admin quita la marca y deja de verse en la comunidad.
  const deshacer = await hacerAdmin(PERSONAS[4]);
  try {
    const admin = await abrirComo(browser, PERSONAS[4]);
    await admin.goto('/admin/creadores');
    const lista = admin.getByRole('list', { name: 'Comunidades abiertas' });
    await expect(async () => {
      await lista.getByRole('button', { name: 'Quitar Creador · Redes de prueba' }).click({ timeout: 1000 });
      await expect(lista.getByRole('button', { name: 'Marcar Creador · Redes de prueba' })).toBeVisible({ timeout: 2000 });
    }).toPass();
    await admin.goto(`/comunidades/${comunidad!.slug}`);
    await expect(admin.getByText('Creador', { exact: true })).toHaveCount(0);
    await admin.context().close();
  } finally {
    await deshacer();
  }
});

test('40 · Panel de la comunidad: quien la creó ve se apuntaron, llegaron y volvieron ("pocas" con 1 o 2); un miembro no lo ve', async ({ browser }) => {
  const [UNO_, DOS, TRES, CUATRO, CINCO] = PERSONAS;
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const horas = horasDesdeAhora();
  // Las cuentas de menos de 7 días no cuentan: las de prueba pasan a tener un mes.
  const haceUnMes = new Date(Date.now() - 30 * 86_400_000).toISOString();
  expect((await base.from('perfiles').update({ creado: haceUnMes }).in('id', [DOS, TRES, CUATRO, CINCO].map(idDe))).error).toBeNull();

  const { data: comunidad, error } = await base.from('comunidades')
    .insert({ slug: 'panel-de-prueba', nombre: 'Panel de prueba', tipo: 'abierta', creada_por: idDe(UNO_) }).select('id, slug').single();
  expect(error).toBeNull();
  for (const p of [DOS, TRES, CUATRO, CINCO]) {
    const fila = { comunidad_id: comunidad!.id, perfil_id: idDe(p) };
    expect((await base.from('miembros').upsert(fila, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  /** Ganas de Uno ya pasadas, con quienes se apuntaron y quienes llegaron (verificado por el teléfono). */
  const encuentroPasado = async (haceHoras: number, apuntados: Persona[], llegaron: Persona[]) => {
    const { data: ganas, error: errorGanas } = await base.from('eventos').insert({
      titulo: 'Ganas del panel', modalidad: 'presencial', inicia_en: horas(30), cierra_en: horas(5), minimo: 5, duracion_min: 120,
      lugar_id: lugar!.id, organizador_id: idDe(UNO_), comunidad_id: comunidad!.id,
    }).select('id').single();
    expect(errorGanas).toBeNull();
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
    for (const p of [UNO_, ...apuntados]) expect((await base.from('inscripciones').insert({ evento_id: ganas!.id, perfil_id: idDe(p) })).error).toBeNull();
    expect((await base.from('eventos').update({ inicia_en: horas(-haceHoras), cierra_en: horas(-haceHoras - 25) }).eq('id', ganas!.id)).error).toBeNull();
    for (const p of [UNO_, ...llegaron]) expect((await base.from('llegadas').insert({ evento_id: ganas!.id, perfil_id: idDe(p), verificada: true })).error).toBeNull();
  };
  // Se apuntaron 4 (Uno organiza y no cuenta); llegaron 3; volvieron Dos y Tres: "pocas".
  await encuentroPasado(170, [DOS, TRES, CUATRO, CINCO], [DOS, TRES, CUATRO]);
  await encuentroPasado(16, [DOS, TRES], [DOS, TRES]);

  const uno = await abrirComo(browser, UNO_);
  await uno.goto(`/comunidades/${comunidad!.slug}`);
  // Primera visita después del nacimiento: primero la celebración.
  await uno.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click();
  await uno.getByRole('link', { name: 'Ver panel' }).click();
  await expect(uno).toHaveURL(new RegExp(`/comunidades/${comunidad!.slug}/panel$`));
  await expect(uno.getByRole('heading', { name: 'Panel de la comunidad' })).toBeVisible();
  const cifras = uno.getByRole('list', { name: 'Cifras de la comunidad' });
  const cifra = (nombre: string) => cifras.getByRole('listitem').filter({ hasText: nombre }).locator('b');
  await expect(cifra('Se apuntaron')).toHaveText('4');
  await expect(cifra('Llegaron')).toHaveText('3');
  await expect(cifra('Volvieron')).toHaveText('pocas');
  await expect(uno.getByText('De cada 100 que se apuntaron, llegaron 75.')).toBeVisible();
  // Solo lo visible: Next guarda escondida la página de la comunidad, que sí cuenta seguidores (5 dic).
  await expect(uno.getByText(/seguidores/i).filter({ visible: true })).toHaveCount(0);
  await capturar(uno, 'panel-de-comunidad');
  await sinDesborde(uno);
  await uno.context().close();

  // Dos, miembro común, no ve el enlace y si entra directo no ve cifras.
  const dos = await abrirComo(browser, DOS);
  await dos.goto(`/comunidades/${comunidad!.slug}`);
  await dos.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 5_000 }).catch(() => {});
  await expect(dos.getByRole('heading', { name: 'Panel de prueba' })).toBeVisible();
  await expect(dos.getByRole('link', { name: 'Ver panel' })).toHaveCount(0);
  await dos.goto(`/comunidades/${comunidad!.slug}/panel`);
  await expect(dos.getByText('Solo quien creó la comunidad ve su panel')).toBeVisible();
  await expect(dos.getByRole('list', { name: 'Cifras de la comunidad' })).toHaveCount(0);
  await dos.context().close();
});

test('41 · Enlace para la bio: quien la creó copia el enlace y baja el QR; sin cuenta el enlace muestra la comunidad y lo que viene; un miembro no lo ve', async ({ browser }) => {
  const [UNO_, DOS, TRES] = PERSONAS;
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', [UNO_.nombre, DOS.nombre, TRES.nombre]);
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const horas = horasDesdeAhora();
  const { data: comunidad, error } = await base.from('comunidades')
    .insert({ slug: 'bio-de-prueba', nombre: 'Bio de prueba', tipo: 'abierta', area: 'deporte', creada_por: idDe(UNO_) }).select('id, slug').single();
  expect(error).toBeNull();
  for (const p of [DOS, TRES]) {
    const fila = { comunidad_id: comunidad!.id, perfil_id: idDe(p) };
    expect((await base.from('miembros').upsert(fila, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  const { data: ganas, error: errorGanas } = await base.from('eventos').insert({
    titulo: 'Fútbol de la bio', modalidad: 'presencial', inicia_en: horas(30), cierra_en: horas(5), minimo: 5, duracion_min: 120,
    lugar_id: lugar!.id, organizador_id: idDe(UNO_), comunidad_id: comunidad!.id,
  }).select('id').single();
  expect(errorGanas).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();

  // Uno, quien la creó: ve el enlace, lo copia y baja el QR como imagen.
  const uno = await abrirComo(browser, UNO_);
  await uno.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await uno.goto(`/comunidades/${comunidad!.slug}`);
  await uno.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 5_000 }).catch(() => {});
  const bio = uno.getByRole('region', { name: 'Enlace para la bio' });
  await expect(bio.getByText(new RegExp(`/comunidades/${comunidad!.slug}$`))).toBeVisible();
  await bio.getByRole('button', { name: 'Copiar enlace' }).click();
  await expect(bio.getByRole('button', { name: 'Enlace copiado' })).toBeVisible();
  await expect(bio.getByRole('img', { name: 'QR de la comunidad' })).toBeVisible();
  const [descarga] = await Promise.all([uno.waitForEvent('download'), bio.getByRole('link', { name: 'Descargar QR' }).click()]);
  expect(descarga.suggestedFilename()).toBe(`dora-${comunidad!.slug}-qr.png`);
  await bio.scrollIntoViewIfNeeded();
  await capturar(uno, 'enlace-para-bio');
  await sinDesborde(uno);
  await uno.context().close();

  // Dos, miembro común, no lo ve.
  const dos = await abrirComo(browser, DOS);
  await dos.goto(`/comunidades/${comunidad!.slug}`);
  await dos.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 5_000 }).catch(() => {});
  await expect(dos.getByRole('heading', { name: 'Bio de prueba' })).toBeVisible();
  await expect(dos.getByRole('region', { name: 'Enlace para la bio' })).toHaveCount(0);
  await dos.context().close();

  // Alguien sin cuenta toca el enlace desde Instagram: ve la comunidad y su próxima quedada.
  const contexto = await browser.newContext();
  const nadie = await contexto.newPage();
  await nadie.goto(`/comunidades/${comunidad!.slug}`);
  await expect(nadie.getByRole('heading', { name: 'Bio de prueba' })).toBeVisible();
  await expect(nadie.getByText('Fútbol de la bio')).toBeVisible();
  await capturar(nadie, 'enlace-para-bio-sin-cuenta');
  await sinDesborde(nadie);
  await contexto.close();
});

test('42 · Guardar en mi calendario: Dos (apuntada, ya armadas) baja el .ics; Cinco con "Falta 1" no ve el botón; ganas ajenas dan 404', async ({ browser }) => {
  const [UNO_, DOS, TRES, CUATRO, CINCO] = PERSONAS;
  const base = baseLocal();
  const { data: lugar } = await base.from('lugares').select('id, nombre').eq('nombre', LUGAR_DE_PRUEBA).single();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const horas = horasDesdeAhora();
  const crearGanas = async (titulo: string) => {
    const { data, error } = await base.from('eventos').insert({
      titulo, modalidad: 'presencial', inicia_en: horas(72), cierra_en: horas(47), minimo: 5, lugar_id: lugar!.id, organizador_id: idDe(UNO_),
    }).select('id').single();
    expect(error).toBeNull();
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', data!.id).neq('revision', 'no_requiere')).error).toBeNull();
    return data!.id as string;
  };
  const apuntar = async (eventoId: string, p: Persona) => {
    const fila = { evento_id: eventoId, perfil_id: idDe(p) };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  };
  const armada = await crearGanas('Café para el calendario');
  for (const p of [UNO_, DOS, TRES, CUATRO, CINCO]) await apuntar(armada, p);
  const porArmarse = await crearGanas('Caminata que espera gente');
  for (const p of [UNO_, DOS, TRES, CINCO]) await apuntar(porArmarse, p);

  // Dos está apuntada y ya se armó: ve el botón y baja un .ics sin nombres ni seña.
  const dos = await abrirComo(browser, DOS);
  await dos.goto(`/eventos/${armada}`);
  const boton = dos.getByRole('link', { name: 'Guardar en mi calendario' });
  await expect(boton).toBeVisible();
  await boton.scrollIntoViewIfNeeded();
  await capturar(dos, 'guardar-en-calendario');
  await sinDesborde(dos);
  const [descarga] = await Promise.all([dos.waitForEvent('download'), boton.click()]);
  expect(descarga.suggestedFilename()).toMatch(/^dora-[0-9a-f]{8}\.ics$/);
  const respuesta = await dos.request.get(`/eventos/${armada}/calendario`);
  expect(respuesta.status()).toBe(200);
  expect(respuesta.headers()['content-type']).toContain('text/calendar');
  const ics = (await respuesta.text()).replace(/\r\n /g, '');
  expect(ics).toContain('SUMMARY:Café para el calendario');
  expect(ics).toContain('TRIGGER:-PT2H');
  expect(ics).toContain(lugar!.nombre);
  for (const p of PERSONAS) expect(ics).not.toContain(p.nombre);
  await dos.context().close();

  // Cinco está en unas ganas a las que les falta gente: sin botón y la ruta da 404.
  const cinco = await abrirComo(browser, CINCO);
  await cinco.goto(`/eventos/${porArmarse}`);
  await expect(cinco.getByRole('heading', { name: 'Caminata que espera gente' })).toBeVisible();
  await expect(cinco.getByRole('link', { name: 'Guardar en mi calendario' })).toHaveCount(0);
  expect((await cinco.request.get(`/eventos/${porArmarse}/calendario`)).status()).toBe(404);
  await cinco.context().close();

  // Cuatro no está apuntado a la caminata: pedir su calendario da 404.
  const cuatro = await abrirComo(browser, CUATRO);
  expect((await cuatro.request.get(`/eventos/${porArmarse}/calendario`)).status()).toBe(404);
  await cuatro.context().close();
});

test('43 · Cómo llegar: Dos (apuntada) abre el lugar en Maps o Waze; Cuatro, sin apuntarse, no ve los botones', async ({ browser }) => {
  const [UNO_, DOS, , CUATRO] = PERSONAS;
  const base = baseLocal();
  const { data: lugar, error: errorLugar } = await base.from('lugares').insert({
    nombre: 'Café para llegar de prueba', tipo: 'biblioteca', direccion: 'Avenida de prueba 7-89, Zona 4', zona: 'Zona 4',
    latitud: 14.6201, longitud: -90.5101,
  }).select('id').single();
  expect(errorLugar).toBeNull();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', [UNO_.nombre, DOS.nombre]);
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const horas = horasDesdeAhora();
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: 'Café para saber cómo llegar', modalidad: 'presencial', inicia_en: horas(72), cierra_en: horas(47), minimo: 5,
    lugar_id: lugar!.id, organizador_id: idDe(UNO_),
  }).select('id').single();
  expect(error).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  for (const p of [UNO_, DOS]) {
    const fila = { evento_id: ganas!.id, perfil_id: idDe(p) };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }

  // Dos va: ve los dos botones con las coordenadas del lugar y la nota de salir con tiempo.
  const dos = await abrirComo(browser, DOS);
  await dos.goto(`/eventos/${ganas!.id}`);
  const maps = dos.getByRole('link', { name: 'Abrir en Maps' });
  await expect(maps).toBeVisible();
  await expect(maps).toHaveAttribute('href', /query=14\.6201%2C-90\.5101/);
  await expect(maps).toHaveAttribute('target', '_blank');
  await expect(dos.getByRole('link', { name: 'Abrir en Waze' })).toHaveAttribute('href', /ll=14\.6201%2C-90\.5101&navigate=yes/);
  await expect(dos.getByText('Salí con tiempo: en Guatemala el tráfico cambia.')).toBeVisible();
  await maps.scrollIntoViewIfNeeded();
  await capturar(dos, 'como-llegar');
  await sinDesborde(dos);
  await dos.context().close();

  // Cuatro no está apuntado: ve las ganas, pero no los botones.
  const cuatro = await abrirComo(browser, CUATRO);
  await cuatro.goto(`/eventos/${ganas!.id}`);
  await expect(cuatro.getByRole('heading', { name: 'Café para saber cómo llegar' })).toBeVisible();
  await expect(cuatro.getByRole('link', { name: 'Abrir en Maps' })).toHaveCount(0);
  await expect(cuatro.getByRole('link', { name: 'Abrir en Waze' })).toHaveCount(0);
  await cuatro.context().close();
});

test('44 · Calendario en Mi semana: Dos guarda el café que se armó; lo que está por armarse no tiene botón', async ({ browser }) => {
  const DOS = PERSONAS[1];
  const dos = await abrirComo(browser, DOS);
  await dos.goto('/semana');

  // "Se armó": el café del paso 42 trae su botón, que baja el .ics de ese encuentro.
  const seArmo = dos.getByRole('region', { name: 'Se armó' });
  const cafe = seArmo.locator('div').filter({ has: dos.getByRole('link', { name: /Café para el calendario/ }) }).last();
  const boton = cafe.getByRole('link', { name: 'Guardar en mi calendario' });
  await expect(boton).toBeVisible();
  await boton.scrollIntoViewIfNeeded();
  await capturar(dos, 'calendario-en-mi-semana');
  await sinDesborde(dos);
  const href = await boton.getAttribute('href');
  expect(href).toMatch(/^\/eventos\/[0-9a-f-]{36}\/calendario$/);
  const ics = (await (await dos.request.get(href!)).text()).replace(/\r\n /g, '');
  expect(ics).toContain('SUMMARY:Café para el calendario');

  // "Por armarse": la caminata está, pero sin botón (todavía no se armó).
  const porArmarse = dos.getByRole('region', { name: 'Por armarse' });
  await expect(porArmarse.getByRole('link', { name: /Caminata que espera gente/ })).toBeVisible();
  await expect(porArmarse.getByRole('link', { name: 'Guardar en mi calendario' })).toHaveCount(0);
  await dos.context().close();
});

test('45 · Para armar en Mi semana: Dos (llegó 2 veces) arma el próximo desde ahí; "Ahora no" la esconde también en el encuentro; Uno no la ve', async ({ browser }) => {
  const [UNO_, DOS, TRES, CUATRO, CINCO] = PERSONAS;
  const TITULO = 'Ronda para armar';
  const NOMBRE = 'Armar desde mi semana';
  const FORMULARIO = `Armar el próximo en ${NOMBRE}`;
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const horas = horasDesdeAhora();

  // Una comunidad abierta de Uno con dos encuentros ya pasados; Dos llegó a los dos (verificado).
  const { data: comunidad, error: errorComunidad } = await base.from('comunidades')
    .insert({ slug: 'armar-desde-mi-semana', nombre: NOMBRE, tipo: 'abierta', creada_por: idDe(UNO_) }).select('id, slug').single();
  expect(errorComunidad).toBeNull();
  for (const p of [UNO_, DOS, TRES, CUATRO, CINCO]) {
    const fila = { comunidad_id: comunidad!.id, perfil_id: idDe(p) };
    expect((await base.from('miembros').upsert(fila, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  const encuentroPasado = async (haceHoras: number) => {
    const { data: ganas, error } = await base.from('eventos').insert({
      titulo: TITULO, modalidad: 'presencial', inicia_en: horas(30), cierra_en: horas(5), minimo: 5, duracion_min: 120,
      lugar_id: lugar!.id, organizador_id: idDe(UNO_), comunidad_id: comunidad!.id,
    }).select('id').single();
    expect(error).toBeNull();
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
    for (const p of [UNO_, DOS, TRES, CUATRO, CINCO]) {
      const fila = { evento_id: ganas!.id, perfil_id: idDe(p) };
      expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
    }
    expect((await base.from('eventos').update({ inicia_en: horas(-haceHoras), cierra_en: horas(-haceHoras - 25) }).eq('id', ganas!.id)).error).toBeNull();
    return ganas!.id;
  };
  const primero = await encuentroPasado(150);
  const segundo = await encuentroPasado(12);
  for (const evento of [primero, segundo]) {
    expect((await base.from('llegadas').insert({ evento_id: evento, perfil_id: idDe(DOS), verificada: true })).error).toBeNull();
  }

  // Dos la ve en "Para armar", con el nombre de la comunidad; "Armar el próximo" abre el formulario lleno desde el último encuentro.
  const dos = await abrirComo(browser, DOS);
  await dos.goto('/semana');
  const paraArmar = dos.getByRole('region', { name: 'Para armar' });
  const batuta = paraArmar.getByRole('form', { name: FORMULARIO });
  await expect(batuta.getByText('¿Armás el próximo?', { exact: true })).toBeVisible();
  await batuta.scrollIntoViewIfNeeded();
  await capturar(dos, 'para-armar-en-mi-semana');
  await sinDesborde(dos);
  expect(await paraArmar.getByRole('form').count()).toBeLessThanOrEqual(2);
  await batuta.getByRole('link', { name: 'Armar el próximo' }).click();
  await expect(dos).toHaveURL(new RegExp(`/comunidades/${comunidad!.slug}/eventos/nuevo\\?armar=${segundo}$`));
  await expect(dos.getByLabel('Nombre', { exact: true })).toHaveValue(TITULO);

  // "Ahora no" en Mi semana: al recargar ya no sale ni ahí ni en la página del encuentro.
  await dos.goto('/semana');
  const otraVez = dos.getByRole('form', { name: FORMULARIO });
  await expect(otraVez).toBeVisible();
  await otraVez.getByRole('button', { name: 'Ahora no' }).click();
  await expect(otraVez).toBeHidden();
  await dos.reload();
  await dos.waitForLoadState('networkidle');
  await expect(dos.getByRole('form', { name: FORMULARIO })).toHaveCount(0);
  await dos.goto(`/eventos/${segundo}`);
  await expect(dos.getByRole('form', { name: '¿Repetimos?' })).toBeVisible();
  await expect(dos.getByRole('form', { name: 'Armar el próximo' })).toHaveCount(0);
  await dos.context().close();

  // Uno organiza ahí: en su Mi semana no aparece esta comunidad.
  const uno = await abrirComo(browser, UNO_);
  await uno.goto('/semana');
  await uno.waitForLoadState('networkidle');
  await expect(uno.getByRole('form', { name: FORMULARIO })).toHaveCount(0);
  await uno.context().close();
});

test('46 · Ideas para esta semana: primero las del momento de Guatemala; Dos toca "Armarlas", elige comunidad y llega a "Tengo ganas de…" lleno; nada se crea hasta enviar', async ({ browser }) => {
  const DOS = PERSONAS[1];
  const { data: perfil } = await baseLocal().from('perfiles').select('intereses').eq('nombre', DOS.nombre).single();
  const esperadas = ideasParaPersona(perfil!.intereses ?? []);
  const idea = esperadas.find((i) => !i.momento)!;  // una de siempre: está en el carrusel con momento o sin él
  const IDEA = idea.titulo;
  const dos = await abrirComo(browser, DOS);
  await dos.goto('/inicio');
  const ideas = dos.getByRole('region', { name: 'Ideas para esta semana' });
  await expect(ideas.getByRole('listitem')).toHaveCount(5);
  await expect(ideas.getByText(/Faltan|Yo también/)).toHaveCount(0);
  // Momentos de Guatemala (s51-1): las ideas del momento que está pasando van primero, cada una con su nota;
  // sin momento, ninguna tarjeta trae nota de momento.
  const tarjetas = ideas.getByRole('listitem');
  for (const [i, esperada] of esperadas.entries()) {
    await expect(tarjetas.nth(i)).toContainText(`¿${esperada.titulo}?`);
    if (esperada.momento) await expect(tarjetas.nth(i).getByText(esperada.momento, { exact: true })).toBeVisible();
  }
  await expect(tarjetas.filter({ hasText: /^Idea/ })).toHaveCount(5);
  const armarlas = ideas.getByRole('link', { name: `Armarlas: ${IDEA}` });
  await armarlas.scrollIntoViewIfNeeded();
  await capturar(dos, 'ideas-para-esta-semana');
  await sinDesborde(dos);

  // "+" recuerda la idea y la pasa a la comunidad que elija.
  await armarlas.click();
  await expect(dos).toHaveURL(new RegExp(`/ganas/nueva\\?idea=${idea.id}$`));
  // Next deja Cerca escondida en la página, con la misma idea en "Me gustaría": se mira solo lo que se ve.
  await expect(dos.getByText(IDEA, { exact: true }).filter({ visible: true })).toBeVisible();
  const comunidades = dos.getByRole('list', { name: 'Tus comunidades' });
  const lista = comunidades.locator(`a[href*="/eventos/nuevo?idea=${idea.id}"]`).first();
  await expect(lista).toBeVisible();
  await sinDesborde(dos);
  await lista.click();

  // El formulario arranca lleno: título, presencial y el día y hora de la idea; el lugar lo elige Dos.
  await expect(dos).toHaveURL(new RegExp(`/eventos/nuevo\\?idea=${idea.id}$`));
  await expect(dos.getByLabel('Nombre')).toHaveValue(IDEA);
  const fecha = await dos.locator('#fecha').inputValue();
  expect(new Date(`${fecha}T12:00:00Z`).getUTCDay()).toBe(idea.dia === 'sabado' ? 6 : 0);
  await expect(dos.locator('#hora')).toHaveValue(idea.hora);
  await capturar(dos, 'ideas-formulario-lleno');
  await sinDesborde(dos);

  // Una idea de momento (propósito de año nuevo): su enlace siempre abre el formulario lleno, esté o no en temporada.
  const PROPOSITO = 'Correr 5 km los sábados';
  await dos.goto('/ganas/nueva?idea=proposito-correr');
  await expect(dos.getByText(PROPOSITO, { exact: true })).toBeVisible();
  await dos.getByRole('list', { name: 'Tus comunidades' }).locator('a[href*="/eventos/nuevo?idea=proposito-correr"]').first().click();
  await expect(dos.getByLabel('Nombre')).toHaveValue(PROPOSITO);
  await expect(dos.locator('#hora')).toHaveValue('07:00');
  await expect(dos.getByLabel('Un rato (1 h)')).toBeChecked();
  await capturar(dos, 'ideas-proposito-formulario');
  await sinDesborde(dos);

  // Sin enviar, no existe ninguna ganas con ninguno de los dos nombres.
  const { count } = await baseLocal().from('eventos').select('id', { count: 'exact', head: true }).in('titulo', [IDEA, PROPOSITO]);
  expect(count).toBe(0);
  await dos.context().close();
});

test('47 · Cómo cuida DORA: sin cuenta, /familias muestra las 5 frases y los 3 pasos, sin mandar a entrar', async ({ browser }) => {
  const pagina = await (await browser.newContext()).newPage();
  await pagina.goto('/familias');
  await expect(pagina).toHaveURL(/\/familias$/);
  await expect(pagina.getByRole('heading', { name: 'Cómo cuida DORA' })).toBeVisible();
  for (const f of FRASES_QUE_CUIDAN) await expect(pagina.getByText(f.titulo, { exact: true })).toBeVisible();
  for (const p of PASOS_DE_UN_ENCUENTRO) await expect(pagina.getByText(p.titulo, { exact: true })).toBeVisible();
  await expect(pagina.getByRole('link', { name: 'Escribinos' })).toHaveAttribute('href', /^mailto:/);
  await expect(pagina.getByText(/libera tu potencial/i)).toHaveCount(0);
  await capturar(pagina, 'familias');
  await sinDesborde(pagina);
  await pagina.context().close();
});

test('48 · Esqueletos de carga: mientras Mi semana, Cerca y Perfil cargan se ve la forma de lo que viene, nunca una tarjeta en blanco', async ({ browser }) => {
  const DOS = PERSONAS[1];
  const dos = await abrirComo(browser, DOS);
  for (const ruta of ['/semana', '/inicio', '/perfil']) {
    // El HTML que llega primero (antes de que carguen los datos) ya trae el esqueleto en vez del hueco.
    const html = await (await dos.request.get(ruta)).text();
    expect(html, ruta).toContain('data-esqueleto');
  }

  // Se congela Mi semana en ese primer instante (sin el JavaScript que pone el contenido) para verlo.
  const primerInstante = (await (await dos.request.get('/semana')).text()).replace(/<script[\s\S]*?<\/script>/g, '');
  await dos.route('**/semana', (ruta) => ruta.fulfill({ body: primerInstante, contentType: 'text/html' }));
  await dos.goto('/semana');
  const esqueleto = dos.getByRole('status', { name: 'Cargando' }).first();
  await expect(esqueleto).toBeVisible();
  expect((await esqueleto.boundingBox())!.height).toBeGreaterThanOrEqual(200);
  await capturar(dos, 'esqueleto-mi-semana');
  await sinDesborde(dos);
  await dos.context().close();
});

/** Deja pasar las respuestas del servidor a las acciones (POST) con 1.5 s de retraso, como una red lenta. */
async function conServidorLento(pagina: Page) {
  await pagina.route('**/eventos/**', async (ruta) => {
    if (ruta.request().method() === 'POST') await new Promise((listo) => setTimeout(listo, 1_500));
    await ruta.continue();
  });
}

test('49 · Toque inmediato: "Yo también" cambia antes de que responda el servidor; si no deja, vuelve y dice por qué', async ({ browser }) => {
  const TRES = PERSONAS[2];
  const base = baseLocal();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  const { data: uno } = await base.from('perfiles').select('id').eq('nombre', UNO.nombre).single();
  const horas = horasDesdeAhora();
  const crear = async (titulo: string) => {
    const { data: ganas, error } = await base.from('eventos').insert({
      titulo, modalidad: 'presencial', inicia_en: horas(90), cierra_en: horas(41), minimo: 5,
      duracion_min: 120, lugar_id: lugar!.id, organizador_id: uno!.id,
    }).select('id').single();
    expect(error).toBeNull();
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
    const fila = { evento_id: ganas!.id, perfil_id: uno!.id };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
    return ganas!.id as string;
  };

  const tres = await abrirComo(browser, TRES);
  await conServidorLento(tres);

  // Toca y en menos de 300 ms ya dice "Te sumaste" y el contador la cuenta, aunque el servidor tarde 1.5 s.
  await tres.goto(`/eventos/${await crear('Toque inmediato de prueba')}`);
  const sumarte = tres.locator('form', { has: tres.getByRole('button', { name: 'Yo también' }) });
  await expect(sumarte.getByText('Faltan 4 personas')).toBeVisible();
  await tres.getByRole('button', { name: 'Yo también' }).click();
  await expect(tres.getByRole('button', { name: 'Te sumaste' })).toBeVisible({ timeout: 300 });
  await expect(tres.getByText('Faltan 3 personas')).toBeVisible({ timeout: 300 });
  await capturar(tres, 'toque-inmediato');
  await sinDesborde(tres);
  // Cuando responde, queda sumada de verdad.
  await expect(tres.getByRole('button', { name: 'Ya no voy' })).toBeVisible();

  // Unas ganas cierran mientras Tres las mira: el botón cambia, el servidor no deja, vuelve y dice por qué.
  const cerradas = await crear('Cierran mientras miro de prueba');
  await tres.goto(`/eventos/${cerradas}`);
  await expect(tres.getByRole('button', { name: 'Yo también' })).toBeVisible();
  expect((await base.from('eventos').update({ cierra_en: horas(-1) }).eq('id', cerradas)).error).toBeNull();
  await tres.getByRole('button', { name: 'Yo también' }).click();
  await expect(tres.getByRole('button', { name: 'Te sumaste' })).toBeVisible({ timeout: 300 });
  await expect(tres.getByRole('alert')).toBeVisible();
  await expect(tres.getByRole('button', { name: 'Yo también' })).toBeVisible();
  expect((await base.from('inscripciones').select('perfil_id').eq('evento_id', cerradas)).data).toHaveLength(1);
  await tres.context().close();
});

test('50 · Estados vacíos: Quince, recién llegada y sin nada, ve en cada pantalla la monja blanca, una frase y un solo botón al paso siguiente', async ({ browser }) => {
  const QUINCE: Persona = { numero: 15, nombre: 'Prueba Quince', correo: 'prueba15@dora.test' };
  await personaConPerfil(QUINCE, ['musica']);
  const quince = await abrirComo(browser, QUINCE);
  const pantallas: [string, string, string][] = [
    ['/semana', 'Tu semana está libre', '/ganas/nueva'],
    ['/semana', 'Tus sellos', '/inicio'],
    ['/comunidades', 'Todavía no estás en ninguna', '/comunidades/nueva'],
    ['/avisos', 'Nada nuevo por ahora', '/inicio'],
  ];
  for (const [ruta, titulo, destino] of pantallas) {
    await quince.goto(ruta);
    const vacio = quince.getByRole('region', { name: titulo });
    await expect(vacio, ruta).toHaveAttribute('data-vacio', '');
    await expect(vacio.getByRole('heading', { name: titulo })).toBeVisible();
    await expect(vacio.locator('img')).toBeVisible();
    await expect(vacio.getByRole('link')).toHaveCount(1);
    await expect(vacio.getByRole('link')).toHaveAttribute('href', destino);
    await sinDesborde(quince);
  }
  // "+" no es un vacío si ya hay comunidades con entrada libre: se elige una ahí mismo.
  await quince.goto('/ganas/nueva');
  await expect(quince.getByRole('heading', { name: '¿Con qué comunidad la armás?' })).toBeVisible();
  await expect(quince.getByRole('button', { name: 'Unirme y armarla' }).first()).toBeVisible();
  await sinDesborde(quince);
  // Ningún título pelado: sin comunidades propias no sale "Tus comunidades" sin nada debajo.
  await quince.goto('/comunidades');
  await expect(quince.getByRole('heading', { name: 'Tus comunidades' })).toHaveCount(0);
  await quince.goto('/semana');
  await capturar(quince, 'estados-vacios-mi-semana');
  // El botón lleva al paso correcto.
  await quince.getByRole('region', { name: 'Tu semana está libre' }).getByRole('link').click();
  await quince.waitForURL(/\/ganas\/nueva/);
  await quince.context().close();
});

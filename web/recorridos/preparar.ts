/**
 * PREPARAR (antes de los recorridos): en la base LOCAL crea las 5 personas de prueba,
 * el perfil de Prueba Dos a Cinco (Prueba Uno lo llena en pantalla), un lugar público de prueba,
 * y guarda la sesión de cada una para el navegador.
 */
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { CARPETA_CAPTURAS } from './capturas';
import { baseLocal, CARPETA_SESIONES, CONTRASENA, iniciarSesion, PERSONAS, sesionDe } from './personas';

export const LUGAR_DE_PRUEBA = 'Biblioteca de prueba';

export default async function preparar() {
  const base = baseLocal();
  await rm(CARPETA_CAPTURAS, { recursive: true, force: true });
  await mkdir(CARPETA_CAPTURAS, { recursive: true });
  await mkdir(CARPETA_SESIONES, { recursive: true });

  for (const persona of PERSONAS) {
    const { data, error } = await base.auth.admin.createUser({ email: persona.correo, password: CONTRASENA, email_confirm: true });
    if (error) throw new Error(`No se pudo crear a ${persona.nombre}: ${error.message}`);
    if (persona.numero > 1) {
      const perfil = { id: data.user.id, nombre: persona.nombre, rol: 'Profesional', intereses: ['tecnologia', 'deporte'], confirmo_mayoria_en: new Date().toISOString() };
      const { error: errorPerfil } = await base.from('perfiles').insert(perfil);
      if (errorPerfil) throw new Error(`No se pudo crear el perfil de ${persona.nombre}: ${errorPerfil.message}`);
    }
    await writeFile(sesionDe(persona), JSON.stringify(await iniciarSesion(persona)));
  }

  const lugar = { nombre: LUGAR_DE_PRUEBA, tipo: 'biblioteca', direccion: 'Dirección de prueba, zona 1', zona: 'Zona 1' };
  const { error } = await base.from('lugares').insert(lugar);
  if (error) throw new Error(`No se pudo crear el lugar de prueba: ${error.message}`);
}

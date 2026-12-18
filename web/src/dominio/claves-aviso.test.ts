import { createHash, createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import webpush from 'web-push';
import { crearClavesDeAviso, esHuellaValida, esLaMismaClave, huellaDeEnvio, secretoDeEnvio } from './claves-aviso';

const bytes = (clave: string) => new Uint8Array(Buffer.from(clave, 'base64url')).buffer;

describe('Claves de aviso', () => {
  it('cada par es nuevo y sirve para firmar un aviso', async () => {
    const [una, otra] = await Promise.all([crearClavesDeAviso(), crearClavesDeAviso()]);
    expect(una.privada).not.toBe(otra.privada);
    expect(Buffer.from(una.publica, 'base64url')).toHaveLength(65);
    expect(Buffer.from(una.privada, 'base64url')).toHaveLength(32);
    expect(() => webpush.getVapidHeaders('https://fcm.googleapis.com', 'https://dora.test', una.publica, una.privada, 'aes128gcm')).not.toThrow();
  });

  it('el secreto es el HMAC de la clave privada y la huella, su sha256', async () => {
    const secreto = createHmac('sha256', 'privada-de-prueba').update('dora-te-avisamos').digest('hex');
    expect(await secretoDeEnvio('privada-de-prueba')).toBe(secreto);
    expect(await huellaDeEnvio('privada-de-prueba')).toBe(createHash('sha256').update(secreto).digest('hex'));
  });

  it('solo se guarda algo con forma de huella', async () => {
    expect(esHuellaValida(await huellaDeEnvio('privada-de-prueba'))).toBe(true);
    for (const rara of ['', 'ABC', 'g'.repeat(64), null, 5]) expect(esHuellaValida(rara)).toBe(false);
  });

  it('un teléfono suscrito con otra clave tiene que volver a aceptar', async () => {
    const [hoy, vieja] = await Promise.all([crearClavesDeAviso(), crearClavesDeAviso()]);
    expect(esLaMismaClave(bytes(hoy.publica), hoy.publica)).toBe(true);
    expect(esLaMismaClave(bytes(vieja.publica), hoy.publica)).toBe(false);
    expect(esLaMismaClave(null, hoy.publica)).toBe(true);
  });
});

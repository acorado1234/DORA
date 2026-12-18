/**
 * CLAVES DE AVISO (reglas, s24-4): el par VAPID con que DORA firma los avisos al teléfono.
 * El navegador del admin crea el par (la privada nunca viaja al servidor) y guarda en la base solo la huella
 * del secreto. El servidor saca el mismo secreto de la clave privada que Adrián puso en Vercel.
 * Corre igual en el navegador y en el servidor: los dos traen WebCrypto.
 */
export type ClavesDeAviso = { publica: string; privada: string };

const PARA_QUE_SIRVE = 'dora-te-avisamos';

const aHex = (bytes: ArrayBuffer) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Base64 como lo piden los avisos web: sin "+", "/" ni "=". */
function aBase64Url(bytes: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

/** Un par nuevo (P-256): la pública en 65 bytes y la privada en 32, las dos en base64url. */
export async function crearClavesDeAviso(): Promise<ClavesDeAviso> {
  const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const [publica, privada] = await Promise.all([
    crypto.subtle.exportKey('raw', par.publicKey), crypto.subtle.exportKey('jwk', par.privateKey),
  ]);
  return { publica: aBase64Url(publica), privada: privada.d! };
}

/** El secreto con que el servidor pide los avisos: HMAC-SHA256 de la clave privada, en hexadecimal. */
export async function secretoDeEnvio(privada: string): Promise<string> {
  const texto = new TextEncoder();
  const llave = await crypto.subtle.importKey('raw', texto.encode(privada), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return aHex(await crypto.subtle.sign('HMAC', llave, texto.encode(PARA_QUE_SIRVE)));
}

/** Lo único que guarda la base: con la huella no se puede volver al secreto ni a la clave. */
export async function huellaDeEnvio(privada: string): Promise<string> {
  return aHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(await secretoDeEnvio(privada))));
}

export function esHuellaValida(huella: unknown): huella is string {
  return typeof huella === 'string' && /^[0-9a-f]{64}$/.test(huella);
}

/** ¿El teléfono se suscribió con la clave pública de hoy? Si el navegador no lo dice, se cree que sí. */
export function esLaMismaClave(delTelefono: ArrayBuffer | null, publica: string): boolean {
  return delTelefono === null || aBase64Url(delTelefono) === publica;
}

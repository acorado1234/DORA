/**
 * QR: dibuja en el servidor el QR de un enlace de DORA, como imagen PNG lista para descargar.
 * Sin servicios externos (librería qrcode, versión fijada en package.json). Negro sobre blanco para que cualquier cámara lo lea.
 */
import 'server-only';
import QRCode from 'qrcode';

/** El QR de un enlace como data URL (image/png), con margen para que se lea impreso o en una historia. */
export async function qrDeEnlace(enlace: string): Promise<string> {
  return QRCode.toDataURL(enlace, { errorCorrectionLevel: 'M', margin: 2, width: 512 });
}

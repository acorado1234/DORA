'use server';
/**
 * EL LUGAR RESPONDE (acción, s25-2): el café o parque toca "Los esperamos" o "Hoy no podemos" en /lugar/CODIGO.
 * Sin cuenta. La base deja una sola respuesta, antes de que termine el encuentro, y nunca de quien organiza.
 */
import { responderAvisoLugar } from '@/datos/lugar-responde';
import { esRespuestaDelLugar, type RespuestaDelLugar } from '@/dominio/lugar-responde';

export type EstadoDelLugar = { respondio?: RespuestaDelLugar; error?: string };

export async function responderAlLugarAccion(_previo: EstadoDelLugar, formulario: FormData): Promise<EstadoDelLugar> {
  const respuesta = formulario.get('respuesta');
  if (!esRespuestaDelLugar(respuesta)) return { error: 'Elegí una de las dos respuestas.' };
  const error = await responderAvisoLugar(String(formulario.get('codigo') ?? ''), respuesta);
  return error ? { error } : { respondio: respuesta };
}

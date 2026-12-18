/**
 * TE AVISAMOS (s24-4): POST /avisos/enviar manda los avisos que falten. La llama el despertador.
 * Sin sesión y sin decir nada: responde 204 siempre, haya avisos o no. Llamarla de más no repite ninguno.
 */
import { mandarAvisosDespues } from '@/datos/mandar-avisos';

export function POST(): Response {
  mandarAvisosDespues();
  return new Response(null, { status: 204 });
}

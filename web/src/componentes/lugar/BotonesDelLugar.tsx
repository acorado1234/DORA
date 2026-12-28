'use client';
/**
 * BOTONES DEL LUGAR (s25-2): "Los esperamos" y "Hoy no podemos", un solo toque. Después solo queda el gracias.
 */
import { useActionState } from 'react';
import { responderAlLugarAccion, type EstadoDelLugar } from '@/app/lugar/acciones';
import { BOTON_DEL_LUGAR, RESPUESTAS_DEL_LUGAR, textoYaRespondio } from '@/dominio/lugar-responde';
import ui from '../ui/ui.module.css';
import estilos from './lugar.module.css';

export function BotonesDelLugar({ codigo }: { codigo: string }) {
  const [estado, accion, enviando] = useActionState<EstadoDelLugar, FormData>(responderAlLugarAccion, {});
  if (estado.respondio) return <p className={estilos.frase} role="status">{textoYaRespondio(estado.respondio)}</p>;
  return (
    <form action={accion} className={estilos.botones}>
      <input type="hidden" name="codigo" value={codigo} />
      {RESPUESTAS_DEL_LUGAR.map((r) => (
        <button key={r} type="submit" name="respuesta" value={r} disabled={enviando}
          className={`${ui.boton} ${r === 'los_esperamos' ? '' : ui.suave} ${ui.bloque}`}>
          {BOTON_DEL_LUGAR[r]}
        </button>
      ))}
      {estado.error && <p className={ui.error} role="alert">{estado.error}</p>}
    </form>
  );
}

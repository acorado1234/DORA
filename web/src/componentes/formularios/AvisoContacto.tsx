'use client';
/**
 * AVISO CONTACTO: el aviso suave que aparece mientras se escribe ("aquí nadie ve tu número").
 * Si hay un número, avisa que se va a ocultar; si hay un chat o un grupo, avisa que así no sale.
 * No se muestra si el campo ya tiene un error, para no decir dos cosas a la vez.
 */
import { avisoMientrasEscribe } from '@/dominio/contacto';
import ui from '@/componentes/ui/ui.module.css';

export function AvisoContacto({ texto, conError = false }: { texto: string; conError?: boolean }) {
  const aviso = conError ? null : avisoMientrasEscribe(texto);
  return <p className={ui.nota} role="status" hidden={!aviso}>{aviso}</p>;
}

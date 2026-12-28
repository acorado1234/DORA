'use client';
/**
 * BOTÓN ENVIAR: el botón de un formulario que se apaga mientras se manda (para no tocarlo dos veces).
 */
import type { ReactNode } from 'react';
import { useFormStatus } from 'react-dom';

export function BotonEnviar({ className, children }: { className: string; children: ReactNode }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className={className}>{children}</button>;
}

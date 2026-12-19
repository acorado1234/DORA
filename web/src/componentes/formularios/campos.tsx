'use client';
/**
 * CAMPOS: el id propio de cada campo (o grupo de opciones) y su mensaje de error, ligados para quien usa lector de pantalla.
 * Next deja escondida la pantalla anterior en la misma página: con ids fijos ("nombre", "descripcion"…) dos formularios
 * se repetirían. El `name` no cambia: es lo que leen las acciones.
 */
import { useId, type ReactNode } from 'react';
import ui from '@/componentes/ui/ui.module.css';

/** Recibe los errores por nombre de campo. `campo("nombre")` se reparte en el input e `idDe("nombre")` va en su etiqueta. */
export function useCampos<Nombre extends string>(errores: Partial<Record<Nombre, string>>) {
  const base = useId();
  const idDe = (nombre: Nombre) => `${base}-${nombre}`;
  const idDelFallo = (nombre: Nombre) => `${idDe(nombre)}-fallo`;
  const campo = (nombre: Nombre) => ({
    id: idDe(nombre),
    name: nombre,
    'aria-invalid': !!errores[nombre],
    'aria-describedby': errores[nombre] ? idDelFallo(nombre) : undefined,
  });
  return { idDe, idDelFallo, campo };
}

/** El mensaje de error de un campo; sin error no ocupa lugar. */
export function Fallo({ id, texto, alerta = false }: { id?: string; texto?: string; alerta?: boolean }) {
  return texto ? <p id={id} className={ui.error} role={alerta ? 'alert' : undefined}>{texto}</p> : null;
}

/** Varias opciones para elegir una ("¿Dónde?", "Color"): al entrar al grupo se oyen su título, el error si lo hay y la nota. */
export function GrupoDeOpciones({ titulo, nota, error, children }: { titulo: string; nota?: string; error?: string; children: ReactNode }) {
  const base = useId();
  const idNota = nota ? `${base}-nota` : undefined;
  const idFallo = error ? `${base}-fallo` : undefined;
  return (
    <fieldset className={`${ui.campo} ${ui.grupo}`} aria-describedby={[idFallo, idNota].filter(Boolean).join(' ') || undefined}>
      <legend className={ui.etiqueta}>{titulo}</legend>
      {children}
      {nota && <p id={idNota} className={ui.nota}>{nota}</p>}
      <Fallo id={idFallo} texto={error} />
    </fieldset>
  );
}

'use client';
/**
 * FORMULARIO PERFIL: nombre, quién sos y lo que te mueve (de 1 a 5).
 * Sirve para la bienvenida (pide la confirmación de 18+) y para editar el perfil
 * (llega precargado con `actual`, suma "Tu zona (opcional)" y la confirmación de 18+ ya no se muestra ni se cambia).
 */
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { editarPerfil } from '@/app/(con-sesion)/perfil/acciones';
import { guardarPerfil } from '@/app/bienvenida/acciones';
import { AREAS, ROLES } from '@/dominio/catalogos';
import { ZONAS } from '@/dominio/zonas';
import { INTERESES_MAX, NOMBRE_MAX, type CambiosPerfil, type EstadoFormularioPerfil } from '@/dominio/perfiles';
import estilos from './formularios.module.css';
import ui from '@/componentes/ui/ui.module.css';

/** Deja solo los intereses que siguen existiendo en el catálogo. */
function interesesVigentes(intereses: readonly string[] = []): string[] {
  return intereses.filter((id) => AREAS.some((a) => a.id === id));
}

export function FormularioPerfil({ actual }: { actual?: CambiosPerfil & { zona?: string | null } }) {
  const editando = actual !== undefined;
  const [{ errores, datos, general }, accion, guardando] = useActionState(
    editando ? editarPerfil : guardarPerfil,
    { errores: {}, datos: actual } satisfies EstadoFormularioPerfil,
  );
  const [elegidos, setElegidos] = useState<string[]>(() => interesesVigentes(datos?.intereses));
  const lleno = elegidos.length >= INTERESES_MAX;
  const alternar = (id: string) =>
    setElegidos((previos) => (previos.includes(id) ? previos.filter((x) => x !== id) : [...previos, id]));

  return (
    <form action={accion} className={ui.tarjeta} noValidate>
      <div>
        <p className={ui.eyebrow}>{editando ? 'Tu perfil' : 'Un paso más'}</p>
        <p className={ui.titulo} style={{ marginTop: 6 }}>{editando ? 'Editá cómo te ven' : 'Contanos quién sos'}</p>
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="nombre">Tu nombre</label>
        <input className={ui.entrada} id="nombre" name="nombre" autoComplete="name" maxLength={NOMBRE_MAX}
          placeholder="Ej. Ana López" defaultValue={datos?.nombre} aria-invalid={!!errores.nombre} />
        {errores.nombre && <p className={ui.error}>{errores.nombre}</p>}
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="rol">¿Quién sos?</label>
        <select className={ui.entrada} id="rol" name="rol" defaultValue={datos?.rol ?? ROLES[0]}>
          {ROLES.map((r) => <option key={r}>{r}</option>)}
        </select>
        {errores.rol && <p className={ui.error}>{errores.rol}</p>}
      </div>

      <fieldset id="intereses" className={estilos.grupo} aria-describedby="intereses-ayuda">
        <legend className={ui.etiqueta}>Lo que te mueve</legend>
        <p id="intereses-ayuda" className={ui.nota}>Elegí hasta {INTERESES_MAX}. Llevás {elegidos.length}.</p>
        <div className={estilos.chips}>
          {AREAS.map((a) => {
            const activo = elegidos.includes(a.id);
            return (
              <label key={a.id} className={estilos.chip} style={{ '--c': a.color } as React.CSSProperties}>
                <input type="checkbox" name="intereses" value={a.id} checked={activo}
                  disabled={!activo && lleno} onChange={() => alternar(a.id)} />
                <i aria-hidden="true" />
                {a.nombre}
              </label>
            );
          })}
        </div>
        {errores.intereses && <p className={ui.error}>{errores.intereses}</p>}
      </fieldset>

      {editando && (
        <div className={ui.campo}>
          <label className={ui.etiqueta} htmlFor="zona">Tu zona (opcional)</label>
          <select className={ui.entrada} id="zona" name="zona" defaultValue={datos?.zona ?? ''} aria-describedby="zona-ayuda">
            <option value="">Prefiero no decir</option>
            {ZONAS.map((z) => <option key={z}>{z}</option>)}
          </select>
          <p id="zona-ayuda" className={ui.nota}>Solo vos la ves. Sirve para que Cerca te muestre primero lo de tu zona.</p>
        </div>
      )}

      {!editando && (
        <label className={ui.casilla}>
          <input type="checkbox" name="mayorDeEdad" value="si" defaultChecked={datos?.mayorDeEdad} />
          <span>
            Tengo 18 años o más.{' '}
            <span className={ui.nota}>Los estudiantes de colegio participan a través de su institución.</span>
          </span>
        </label>
      )}
      {errores.mayorDeEdad && <p className={ui.error}>{errores.mayorDeEdad}</p>}
      {general && <p className={ui.error} role="alert">{general}</p>}

      <button className={`${ui.boton} ${ui.primario} ${ui.bloque}`} type="submit" disabled={guardando}>
        {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Entrar a DORA'}
      </button>
      {editando && <Link className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href="/inicio">Cancelar</Link>}
      <p className={ui.nota} style={{ textAlign: 'center' }}>Tu nombre se ve en lo que publicás.</p>
    </form>
  );
}

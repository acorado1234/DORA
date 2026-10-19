'use client';
/**
 * FORMULARIO PERFIL: nombre, quién sos, lo que te mueve (de 1 a 5) y la confirmación de 18+.
 */
import { useActionState, useState } from 'react';
import { guardarPerfil, type EstadoPerfil } from '@/app/bienvenida/acciones';
import { AREAS, ROLES } from '@/dominio/catalogos';
import { INTERESES_MAX, NOMBRE_MAX } from '@/dominio/perfiles';
import estilos from './formularios.module.css';
import ui from '@/componentes/ui/ui.module.css';

const INICIAL: EstadoPerfil = { errores: {} };

export function FormularioPerfil() {
  const [{ errores, datos, general }, accion, guardando] = useActionState(guardarPerfil, INICIAL);
  const [elegidos, setElegidos] = useState<string[]>(datos?.intereses ?? []);
  const lleno = elegidos.length >= INTERESES_MAX;
  const alternar = (id: string) =>
    setElegidos((actual) => (actual.includes(id) ? actual.filter((x) => x !== id) : [...actual, id]));

  return (
    <form action={accion} className={ui.tarjeta} noValidate>
      <div>
        <p className={ui.eyebrow}>Un paso más</p>
        <p className={ui.titulo} style={{ marginTop: 6 }}>Contanos quién sos</p>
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

      <fieldset className={estilos.grupo} aria-describedby="intereses-ayuda">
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

      <label className={ui.casilla}>
        <input type="checkbox" name="mayorDeEdad" value="si" defaultChecked={datos?.mayorDeEdad} />
        <span>
          Tengo 18 años o más.{' '}
          <span className={ui.nota}>Los estudiantes de colegio participan a través de su institución.</span>
        </span>
      </label>
      {errores.mayorDeEdad && <p className={ui.error}>{errores.mayorDeEdad}</p>}
      {general && <p className={ui.error} role="alert">{general}</p>}

      <button className={`${ui.boton} ${ui.primario} ${ui.bloque}`} type="submit" disabled={guardando}>
        {guardando ? 'Guardando…' : 'Entrar a DORA'}
      </button>
      <p className={ui.nota} style={{ textAlign: 'center' }}>Tu nombre se ve en lo que publicás.</p>
    </form>
  );
}

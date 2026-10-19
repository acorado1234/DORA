'use client';
/**
 * FORMULARIO PERFIL: nombre, quién sos, lo que más te mueve y la confirmación de 18+.
 */
import { useActionState } from 'react';
import { guardarPerfil, type EstadoPerfil } from '@/app/bienvenida/acciones';
import { AREAS, ROLES } from '@/dominio/catalogos';
import { NOMBRE_MAX } from '@/dominio/perfiles';
import ui from '@/componentes/ui/ui.module.css';

const INICIAL: EstadoPerfil = { errores: {} };

export function FormularioPerfil() {
  const [{ errores, datos, general }, accion, guardando] = useActionState(guardarPerfil, INICIAL);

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

      <div className={ui.dos}>
        <div className={ui.campo}>
          <label className={ui.etiqueta} htmlFor="rol">¿Quién sos?</label>
          <select className={ui.entrada} id="rol" name="rol" defaultValue={datos?.rol ?? ROLES[0]}>
            {ROLES.map((r) => <option key={r}>{r}</option>)}
          </select>
          {errores.rol && <p className={ui.error}>{errores.rol}</p>}
        </div>
        <div className={ui.campo}>
          <label className={ui.etiqueta} htmlFor="area">Lo que más te mueve</label>
          <select className={ui.entrada} id="area" name="area" defaultValue={datos?.area ?? ''}>
            <option value="" disabled>Elegí</option>
            {AREAS.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
          </select>
          {errores.area && <p className={ui.error}>{errores.area}</p>}
        </div>
      </div>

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

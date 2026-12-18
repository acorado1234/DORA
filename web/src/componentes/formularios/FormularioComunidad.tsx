'use client';
/**
 * FORMULARIO DE COMUNIDAD: nombre, de qué se trata, descripción y color, para crearla o
 * (quien la creó) editarla. Muestra en vivo cómo va a quedar la tarjeta, para que se sienta
 * propia, y avisa en vivo si hay un número (se va a ocultar). Cómo se entra se elige al crearla
 * y se cambia desde la página de la comunidad.
 */
import { useActionState, useState, type CSSProperties } from 'react';
import { crearComunidadAccion, editarComunidadAccion, type EstadoCrear } from '@/app/(con-sesion)/comunidades/acciones';
import { AREAS, COLORES_COMUNIDAD, NACE } from '@/dominio/catalogos';
import { DESCRIPCION_MAX, inicialesComunidad, NOMBRE_COMUNIDAD_MAX, FORMAS_DE_ENTRAR, type DatosComunidad } from '@/dominio/comunidades';
import { AvisoContacto } from './AvisoContacto';
import { Fallo, useCampos } from './campos';
import com from '@/componentes/comunidades/comunidades.module.css';
import ui from '@/componentes/ui/ui.module.css';

const INICIAL: EstadoCrear = { errores: {} };

/** Sin `editar`, crea una comunidad nueva; con `editar`, guarda los cambios de esa comunidad. */
export function FormularioComunidad({ editar }: { editar?: { id: string; inicial: DatosComunidad } }) {
  const [{ errores, datos: devueltos, general }, accion, guardando] = useActionState(editar ? editarComunidadAccion : crearComunidadAccion, INICIAL);
  const { idDe, idDelFallo, campo } = useCampos(errores);
  const datos = devueltos ?? editar?.inicial;
  const [nombre, setNombre] = useState(datos?.nombre ?? '');
  const [descripcion, setDescripcion] = useState(datos?.descripcion ?? '');
  const [color, setColor] = useState<string>(datos?.color ?? COLORES_COMUNIDAD[0]);

  return (
    <form action={accion} className={ui.tarjeta} noValidate>
      {editar ? (
        <div>
          <input type="hidden" name="comunidadId" value={editar.id} />
          <input type="hidden" name="formaDeEntrar" value={editar.inicial.formaDeEntrar} />
          <p className={ui.eyebrow}>Editar comunidad</p>
          <p className={ui.titulo} style={{ marginTop: 6 }}>{editar.inicial.nombre}</p>
        </div>
      ) : (
        <div>
          <p className={ui.eyebrow}>Nueva comunidad</p>
          <p className={ui.titulo} style={{ marginTop: 6 }}>¿Qué querés juntar?</p>
          <p className={ui.nota} style={{ marginTop: 4 }}>Nace cuando llegan a {NACE} personas. Vos sos la primera.</p>
        </div>
      )}

      <div className={com.fila} style={{ justifyContent: 'flex-start' }} aria-hidden="true">
        <span className={com.avatar} style={{ '--c': color } as CSSProperties}>{inicialesComunidad(nombre || 'Mi comunidad')}</span>
        <span className={com.nombre}>{nombre.trim() || 'Así se va a ver'}</span>
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor={idDe('nombre')}>Nombre</label>
        <input className={ui.entrada} {...campo('nombre')} maxLength={NOMBRE_COMUNIDAD_MAX} placeholder="Ej. Matemáticos de Xela"
          value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <Fallo id={idDelFallo('nombre')} texto={errores.nombre} />
        <AvisoContacto texto={nombre} conError={!!errores.nombre} />
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor={idDe('area')}>¿De qué se trata?</label>
        <select className={ui.entrada} {...campo('area')} defaultValue={datos?.area ?? ''}>
          <option value="" disabled>Elegí</option>
          {AREAS.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
        </select>
        <Fallo id={idDelFallo('area')} texto={errores.area} />
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor={idDe('descripcion')}>Contá en una frase qué van a hacer (opcional)</label>
        <textarea className={ui.entrada} {...campo('descripcion')} maxLength={DESCRIPCION_MAX} rows={3}
          placeholder="Ej. Retos y olimpiadas cada sábado." value={descripcion} onChange={(e) => setDescripcion(e.target.value)} style={{ resize: 'vertical' }} />
        <Fallo id={idDelFallo('descripcion')} texto={errores.descripcion} />
        <AvisoContacto texto={descripcion} conError={!!errores.descripcion} />
      </div>

      <fieldset className={ui.campo} style={{ border: 'none', margin: 0, padding: 0 }}>
        <legend className={ui.etiqueta} style={{ marginBottom: 6 }}>Color</legend>
        <div className={com.colores}>
          {COLORES_COMUNIDAD.map((c) => (
            <label key={c} className={com.color} style={{ '--c': c } as CSSProperties}>
              <input type="radio" name="color" value={c} checked={color === c} onChange={() => setColor(c)} aria-label={`Color ${c}`} />
            </label>
          ))}
        </div>
        {errores.color && <p className={ui.error}>{errores.color}</p>}
      </fieldset>

      {!editar && <fieldset className={ui.campo} style={{ border: 'none', margin: 0, padding: 0 }}>
        <legend className={ui.etiqueta} style={{ marginBottom: 6 }}>¿Cómo se entra?</legend>
        <div className={com.formas}>
          {FORMAS_DE_ENTRAR.map((f) => (
            <label key={f.id} className={com.forma}>
              <input type="radio" name="formaDeEntrar" value={f.id} defaultChecked={(datos?.formaDeEntrar ?? 'abierta') === f.id} />
              <b>{f.nombre}</b><span>{f.detalle}</span>
            </label>
          ))}
        </div>
        <p className={ui.nota}>Hasta que nazca con {NACE}, cualquiera puede sumarse. Se puede cambiar después.</p>
        {errores.formaDeEntrar && <p className={ui.error}>{errores.formaDeEntrar}</p>}
      </fieldset>}

      {general && <p className={ui.error} role="alert">{general}</p>}
      <button className={`${ui.boton} ${ui.primario} ${ui.bloque}`} type="submit" disabled={guardando}>
        {editar ? (guardando ? 'Guardando…' : 'Guardar cambios') : (guardando ? 'Creando…' : 'Crear comunidad')}
      </button>
    </form>
  );
}

'use client';
/**
 * FORMULARIO NUEVA COMUNIDAD: nombre, de qué se trata, descripción y color.
 * Muestra en vivo cómo va a quedar la tarjeta, para que se sienta propia antes de crearla,
 * y avisa en vivo si hay un número (se va a ocultar).
 */
import { useActionState, useState, type CSSProperties } from 'react';
import { crearComunidadAccion, type EstadoCrear } from '@/app/(con-sesion)/comunidades/acciones';
import { AREAS, COLORES_COMUNIDAD, NACE } from '@/dominio/catalogos';
import { DESCRIPCION_MAX, inicialesComunidad, NOMBRE_COMUNIDAD_MAX, FORMAS_DE_ENTRAR } from '@/dominio/comunidades';
import { AvisoContacto } from './AvisoContacto';
import com from '@/componentes/comunidades/comunidades.module.css';
import ui from '@/componentes/ui/ui.module.css';

const INICIAL: EstadoCrear = { errores: {} };

export function FormularioComunidad() {
  const [{ errores, datos, general }, accion, creando] = useActionState(crearComunidadAccion, INICIAL);
  const [nombre, setNombre] = useState(datos?.nombre ?? '');
  const [descripcion, setDescripcion] = useState(datos?.descripcion ?? '');
  const [color, setColor] = useState<string>(datos?.color ?? COLORES_COMUNIDAD[0]);

  return (
    <form action={accion} className={ui.tarjeta} noValidate>
      <div>
        <p className={ui.eyebrow}>Nueva comunidad</p>
        <p className={ui.titulo} style={{ marginTop: 6 }}>¿Qué querés juntar?</p>
        <p className={ui.nota} style={{ marginTop: 4 }}>Nace cuando llegan a {NACE} personas. Vos sos la primera.</p>
      </div>

      <div className={com.fila} style={{ justifyContent: 'flex-start' }} aria-hidden="true">
        <span className={com.avatar} style={{ '--c': color } as CSSProperties}>{inicialesComunidad(nombre || 'Mi comunidad')}</span>
        <span className={com.nombre}>{nombre.trim() || 'Así se va a ver'}</span>
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="nombre">Nombre</label>
        <input className={ui.entrada} id="nombre" name="nombre" maxLength={NOMBRE_COMUNIDAD_MAX} placeholder="Ej. Matemáticos de Xela"
          value={nombre} onChange={(e) => setNombre(e.target.value)} aria-invalid={!!errores.nombre} />
        {errores.nombre && <p className={ui.error}>{errores.nombre}</p>}
        <AvisoContacto texto={nombre} conError={!!errores.nombre} />
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="area">¿De qué se trata?</label>
        <select className={ui.entrada} id="area" name="area" defaultValue={datos?.area ?? ''}>
          <option value="" disabled>Elegí</option>
          {AREAS.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
        </select>
        {errores.area && <p className={ui.error}>{errores.area}</p>}
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="descripcion">Contá en una frase qué van a hacer (opcional)</label>
        <textarea className={ui.entrada} id="descripcion" name="descripcion" maxLength={DESCRIPCION_MAX} rows={3}
          placeholder="Ej. Retos y olimpiadas cada sábado." value={descripcion} onChange={(e) => setDescripcion(e.target.value)} style={{ resize: 'vertical' }} />
        {errores.descripcion && <p className={ui.error}>{errores.descripcion}</p>}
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

      <fieldset className={ui.campo} style={{ border: 'none', margin: 0, padding: 0 }}>
        <legend className={ui.etiqueta} style={{ marginBottom: 6 }}>¿Cómo se entra?</legend>
        <div className={com.formas}>
          {FORMAS_DE_ENTRAR.map((f) => (
            <label key={f.id} className={com.forma}>
              <input type="radio" name="formaDeEntrar" value={f.id} defaultChecked={(datos?.formaDeEntrar ?? 'abierta') === f.id} />
              <b>{f.nombre}</b><span>{f.detalle}</span>
            </label>
          ))}
        </div>
        <p className={ui.nota}>Hasta que nazca con 5, cualquiera puede sumarse. Se puede cambiar después.</p>
        {errores.formaDeEntrar && <p className={ui.error}>{errores.formaDeEntrar}</p>}
      </fieldset>

      {general && <p className={ui.error} role="alert">{general}</p>}
      <button className={`${ui.boton} ${ui.primario} ${ui.bloque}`} type="submit" disabled={creando}>
        {creando ? 'Creando…' : 'Crear comunidad'}
      </button>
    </form>
  );
}

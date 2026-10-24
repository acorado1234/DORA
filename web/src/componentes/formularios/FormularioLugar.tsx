'use client';
/**
 * FORMULARIO NUEVO LUGAR (admin): nombre, tipo, dirección, zona y si ahí se consume.
 * Solo lugares públicos, con gente y encargado: es donde se harán los presenciales.
 */
import { useActionState } from 'react';
import { agregarLugarAccion, type EstadoAgregarLugar } from '@/app/(con-sesion)/admin/lugares/acciones';
import { DIRECCION_LUGAR_MAX, NOMBRE_LUGAR_MAX, TIPOS_LUGAR, ZONA_LUGAR_MAX } from '@/dominio/lugares';
import ui from '@/componentes/ui/ui.module.css';

const INICIAL: EstadoAgregarLugar = { errores: {} };

function Fallo({ texto }: { texto?: string }) {
  return texto ? <p className={ui.error}>{texto}</p> : null;
}

export function FormularioLugar() {
  const [{ errores, datos, general, agregado }, accion, guardando] = useActionState(agregarLugarAccion, INICIAL);
  // Al agregar, el formulario vuelve a empezar vacío (la key cambia).
  return (
    <form key={agregado ?? 'nuevo'} action={accion} className={ui.tarjeta} noValidate>
      <div>
        <p className={ui.titulo}>Agregar un lugar</p>
        <p className={ui.nota} style={{ marginTop: 4 }}>Públicos, con gente y con encargado: bibliotecas, cafés, coworkings, espacios municipales.</p>
      </div>
      {agregado && <p className={ui.exito} role="status">Listo: {agregado} ya está en el catálogo.</p>}

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="nombre">Nombre del lugar</label>
        <input className={ui.entrada} id="nombre" name="nombre" maxLength={NOMBRE_LUGAR_MAX} defaultValue={datos?.nombre}
          aria-invalid={!!errores.nombre} />
        <Fallo texto={errores.nombre} />
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="tipo">Tipo</label>
        <select className={ui.entrada} id="tipo" name="tipo" defaultValue={datos?.tipo ?? ''} aria-invalid={!!errores.tipo}>
          <option value="" disabled>Elegí</option>
          {TIPOS_LUGAR.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
        </select>
        <Fallo texto={errores.tipo} />
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="direccion">Dirección</label>
        <input className={ui.entrada} id="direccion" name="direccion" maxLength={DIRECCION_LUGAR_MAX} defaultValue={datos?.direccion}
          aria-invalid={!!errores.direccion} />
        <Fallo texto={errores.direccion} />
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="zona">Zona o municipio</label>
        <input className={ui.entrada} id="zona" name="zona" maxLength={ZONA_LUGAR_MAX} placeholder="Ej. Zona 10" defaultValue={datos?.zona}
          aria-invalid={!!errores.zona} />
        <Fallo texto={errores.zona} />
      </div>

      <label className={ui.casilla}>
        <input type="checkbox" name="seConsume" value="si" defaultChecked={datos?.seConsume} />
        <span>Ahí se espera que cada quien compre algo (un café, una comida)</span>
      </label>

      {general && <p className={ui.error} role="alert">{general}</p>}
      <button type="submit" className={`${ui.boton} ${ui.primario} ${ui.bloque}`} disabled={guardando}>
        {guardando ? 'Agregando…' : 'Agregar al catálogo'}
      </button>
    </form>
  );
}

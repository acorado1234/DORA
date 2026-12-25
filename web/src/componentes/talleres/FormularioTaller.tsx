'use client';
/**
 * FORMULARIO DE TALLER (admin): el enlace /taller/CODIGO para un taller con colegios.
 * Nombre corto, código (viene sugerido, se puede cambiar) y las ganas a las que lleva (solo aprobadas, de adultos, por venir).
 */
import { useActionState } from 'react';
import { crearTallerAccion, type EstadoCrearTaller } from '@/app/(con-sesion)/admin/talleres/acciones';
import type { GanasParaTaller } from '@/datos/talleres';
import { fechaCorta } from '@/dominio/eventos';
import { NOMBRE_DE_TALLER_MAX } from '@/dominio/talleres';
import ui from '@/componentes/ui/ui.module.css';

const INICIAL: EstadoCrearTaller = { errores: {} };

export function FormularioTaller({ ganas, codigoSugerido }: { ganas: GanasParaTaller[]; codigoSugerido: string }) {
  const [{ errores, datos, general, creado }, accion, guardando] = useActionState(crearTallerAccion, INICIAL);
  if (ganas.length === 0) {
    return (
      <div className={ui.tarjeta}>
        <p className={ui.titulo}>Nuevo taller</p>
        <p className={ui.nota}>Para crear un taller, primero tienen que existir unas ganas aprobadas, de adultos y por venir.</p>
      </div>
    );
  }
  return (
    <form key={creado ?? `nuevo-${datos?.eventoId ?? ''}`} action={accion} className={ui.tarjeta} aria-label="Crear un taller" noValidate>
      <div>
        <p className={ui.titulo}>Nuevo taller</p>
        <p className={ui.nota} style={{ marginTop: 4 }}>Un enlace para compartir en el taller. Lleva a unas ganas y cuenta cuántas llegaron, nunca quién.</p>
      </div>
      {creado && <p className={ui.exito} role="status">Listo: el taller {creado} ya tiene su enlace.</p>}

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="taller-nombre">Nombre</label>
        <input className={ui.entrada} id="taller-nombre" name="nombre" maxLength={NOMBRE_DE_TALLER_MAX}
          placeholder="IA · Colegio X" defaultValue={datos?.nombre} aria-invalid={Boolean(errores.nombre)} />
        {errores.nombre && <p className={ui.error}>{errores.nombre}</p>}
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="taller-codigo">Código del enlace</label>
        <input className={ui.entrada} id="taller-codigo" name="codigo" maxLength={8} autoCapitalize="characters"
          defaultValue={datos?.codigo ?? codigoSugerido} aria-invalid={Boolean(errores.codigo)} />
        {errores.codigo ? <p className={ui.error}>{errores.codigo}</p> : <p className={ui.nota}>De 6 a 8 letras o números. Ya viene uno sugerido.</p>}
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="taller-ganas">Ganas a las que lleva</label>
        <select className={ui.entrada} id="taller-ganas" name="eventoId" defaultValue={datos?.eventoId ?? ''} aria-invalid={Boolean(errores.eventoId)}>
          <option value="" disabled>Elegí</option>
          {ganas.map((g) => <option key={g.id} value={g.id}>{g.titulo} · {fechaCorta(new Date(g.iniciaEn))}</option>)}
        </select>
        {errores.eventoId && <p className={ui.error}>{errores.eventoId}</p>}
      </div>

      {general && <p className={ui.error} role="alert">{general}</p>}
      <button type="submit" className={`${ui.boton} ${ui.primario} ${ui.bloque}`} disabled={guardando}>
        {guardando ? 'Creando…' : 'Crear el taller'}
      </button>
    </form>
  );
}

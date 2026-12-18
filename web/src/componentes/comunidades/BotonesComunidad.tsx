'use client';
/**
 * BOTONES DE COMUNIDAD: unirme / salir (con estado "cargando"), unirme con el enlace de un miembro,
 * invitar (hoja del teléfono o WhatsApp) y, para quien la creó, cambiar cómo se entra.
 */
import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { cambiarFormaAccion, salirAccion, unirmeAccion, unirmeConInvitacionAccion, type EstadoForma } from '@/app/(con-sesion)/comunidades/acciones';
import { FORMAS_DE_ENTRAR } from '@/dominio/comunidades';
import { NACE } from '@/dominio/catalogos';
import { BotonCompartir } from '@/componentes/compartir/BotonCompartir';
import { Fallo, useCampos } from '@/componentes/formularios/campos';
import ui from '@/componentes/ui/ui.module.css';

export function BotonEnvio({ texto, cargando, suave }: { texto: string; cargando: string; suave?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`${ui.boton} ${suave ? ui.suave : ui.primario} ${ui.bloque}`} disabled={pending}>
      {pending ? cargando : texto}
    </button>
  );
}

export function BotonMembresia({ comunidadId, soyMiembro }: { comunidadId: string; soyMiembro: boolean }) {
  return (
    <form action={soyMiembro ? salirAccion : unirmeAccion}>
      <input type="hidden" name="comunidadId" value={comunidadId} />
      {soyMiembro ? <BotonEnvio texto="Salir" cargando="Saliendo…" suave /> : <BotonEnvio texto="Unirme" cargando="Uniéndote…" />}
    </form>
  );
}

/** En una comunidad "Con invitación": quien trae el enlace de un miembro entra con él. */
export function BotonUnirmeConInvitacion({ comunidadId, codigo }: { comunidadId: string; codigo: string }) {
  return (
    <form action={unirmeConInvitacionAccion.bind(null, comunidadId, codigo)}>
      <BotonEnvio texto="Unirme" cargando="Uniéndote…" />
    </form>
  );
}

export function BotonInvitar({ nombre, url, faltan }: { nombre: string; url: string; faltan: number }) {
  const texto = faltan > 0
    ? `Estoy armando "${nombre}" en DORA y nace cuando llegamos a ${NACE}. Faltan ${faltan}, ¿te sumás? ${url}`
    : `Sumate a "${nombre}" en DORA: ${url}`;
  return (
    <BotonCompartir className={`${ui.boton} ${ui.suave} ${ui.bloque}`} texto={texto}>Invitar</BotonCompartir>
  );
}

const SIN_CAMBIO: EstadoForma = {};

/** Quien creó la comunidad cambia cómo se entra (Abierta · Al primer encuentro · Con invitación). */
export function CambiarFormaDeEntrar({ comunidadId, actual }: { comunidadId: string; actual: string }) {
  const [{ error, guardado }, accion, guardando] = useActionState(cambiarFormaAccion, SIN_CAMBIO);
  const { idDe, idDelFallo, campo } = useCampos({ formaDeEntrar: error });
  return (
    <form action={accion} className={ui.campo}>
      <input type="hidden" name="comunidadId" value={comunidadId} />
      <label className={ui.etiqueta} htmlFor={idDe('formaDeEntrar')}>Cómo se entra</label>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: 8 }}>
        <select className={ui.entrada} {...campo('formaDeEntrar')} defaultValue={actual}>
          {FORMAS_DE_ENTRAR.map((f) => <option key={f.id} value={f.id}>{f.nombre}</option>)}
        </select>
        <button type="submit" className={`${ui.boton} ${ui.suave}`} disabled={guardando} style={{ padding: '0 16px' }}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
      {guardado && !error && <p className={ui.nota} role="status">Listo.</p>}
      <Fallo id={idDelFallo('formaDeEntrar')} texto={error} alerta />
    </form>
  );
}

/**
 * ELEGIR Y UNIRME: para quien quiere armar unas ganas y todavía no tiene comunidad (página "+").
 * Cada comunidad trae "Unirme y armarla": un toque la une y abre el formulario con lo que traía
 * (idea, mesa o ganas de otro lugar). Cuáles salen lo decide comunidadesParaArmar (dominio/).
 */
import { unirmeYArmarAccion } from '@/app/(con-sesion)/comunidades/acciones';
import { luzDeInteres } from '@/componentes/ui/luz';
import ui from '@/componentes/ui/ui.module.css';
import type { Comunidad } from '@/datos/comunidades';
import { colorDeComunidad } from '@/dominio/catalogos';
import type { LoQueViaja } from '@/dominio/desde-donde-armo';
import { BotonEnvio } from './BotonesComunidad';
import estilos from './comunidades.module.css';

export function ElegirYUnirme({ comunidades, viaja }: { comunidades: Comunidad[]; viaja: LoQueViaja }) {
  return (
    <ul className={estilos.elecciones} aria-label="Comunidades para empezar">
      {comunidades.map((c) => (
        <li key={c.id} className={`${estilos.eleccion} ${estilos.eleccionConBoton} ${ui.encendida}`} style={luzDeInteres(c.area)}>
          <i aria-hidden="true" style={{ background: colorDeComunidad(c) }} />
          <span><b>{c.nombre}</b><span>{c.miembros} miembros</span></span>
          <form action={unirmeYArmarAccion}>
            <input type="hidden" name="comunidadId" value={c.id} />
            {Object.entries(viaja).map(([nombre, id]) => id && <input key={nombre} type="hidden" name={nombre} value={id} />)}
            <BotonEnvio texto="Unirme y armarla" cargando="Uniéndote…" suave />
          </form>
        </li>
      ))}
    </ul>
  );
}

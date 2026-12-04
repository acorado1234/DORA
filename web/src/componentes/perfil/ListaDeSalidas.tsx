/**
 * LISTA DE SALIDAS: las salidas de una persona con su portada, "✓ Verificada" si salen de un encuentro de DORA
 * con llegada verificada (las demás, nada; nunca "falsa") y "Ver más" por la dirección (?salidas=24), sin JavaScript.
 * La usan "Mis salidas" (perfil propio) y el perfil de otra persona 18+. Filas táctiles de 44 px o más.
 */
import Link from 'next/link';
import type { MiSalida } from '@/datos/mis-salidas';
import { siguienteTandaDeSalidas, textoDelDia } from '@/dominio/salidas';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './perfil.module.css';

type Props = { salidas: MiSalida[]; hayMas: boolean; rutaBase: string; anclaId: string };

export function ListaDeSalidas({ salidas, hayMas, rutaBase, anclaId }: Props) {
  const siguiente = siguienteTandaDeSalidas(salidas.length, hayMas);
  return (
    <>
      <ul className={estilos.salidas}>
        {salidas.map((s) => (
          <li key={s.id} className={estilos.salida}>
            {s.portada ? (
              // eslint-disable-next-line @next/next/no-img-element -- enlace firmado de 10 min del bucket privado, ya achicada en el teléfono
              <img src={s.portada} alt={`Foto de ${s.titulo}`} loading="lazy" className={estilos.salidaPortada} />
            ) : <span className={estilos.salidaPortada} aria-hidden />}
            <span className={estilos.salidaTexto}>
              <span className={estilos.salidaTitulo}>{s.titulo}</span>
              {s.verificada && <span className={estilos.salidaVerificada}>✓ Verificada</span>}
              <span className={ui.nota}>{textoDelDia(s.fecha)} · {s.fotos} {s.fotos === 1 ? 'foto' : 'fotos'}</span>
            </span>
          </li>
        ))}
      </ul>
      {siguiente && (
        <Link href={`${rutaBase}?salidas=${siguiente}#${anclaId}`} scroll={false} className={estilos.salidasVerMas}>Ver más</Link>
      )}
    </>
  );
}

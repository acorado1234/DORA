/**
 * MIS SALIDAS (perfil propio): lo que ya hiciste, con DORA o sin DORA, también de antes. Arriba el botón
 * para subir varias fotos de una vez; abajo las salidas con su portada. Sin tope y sin contadores.
 * La ✓ "Verificada", "Ver más" y verlas en el perfil de otra persona llegan con s26-2b.
 */
import type { MiSalida } from '@/datos/mis-salidas';
import { textoDelDia } from '@/dominio/salidas';
import ui from '@/componentes/ui/ui.module.css';
import { SubirSalidas } from './SubirSalidas';
import estilos from './perfil.module.css';

export function MisSalidas({ salidas }: { salidas: MiSalida[] }) {
  return (
    <section className={ui.tarjeta} aria-labelledby="salidas-titulo">
      <p className={ui.eyebrow} id="salidas-titulo">Mis salidas</p>
      <SubirSalidas />
      {salidas.length === 0 ? (
        <p className={ui.nota}>Todavía no hay nada aquí. Lo que hiciste, con DORA o sin DORA, también cuenta.</p>
      ) : (
        <ul className={estilos.salidas}>
          {salidas.map((s) => (
            <li key={s.id} className={estilos.salida}>
              {s.portada ? (
                // eslint-disable-next-line @next/next/no-img-element -- enlace firmado de 10 min del bucket privado, ya achicada en el teléfono
                <img src={s.portada} alt={`Foto de ${s.titulo}`} loading="lazy" className={estilos.salidaPortada} />
              ) : <span className={estilos.salidaPortada} aria-hidden />}
              <span className={estilos.salidaTexto}>
                <span className={estilos.salidaTitulo}>{s.titulo}</span>
                <span className={ui.nota}>{textoDelDia(s.fecha)} · {s.fotos} {s.fotos === 1 ? 'foto' : 'fotos'}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

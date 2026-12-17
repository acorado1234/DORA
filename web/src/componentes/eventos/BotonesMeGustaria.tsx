'use client';
/**
 * BOTONES DE "ME GUSTARÍA": un toque marca al instante y otro quita; si la base no deja, vuelve y dice por qué.
 * Sin zona, el primer toque la pide en el lugar de las opciones, para que se vea sin deslizar. Con 3 personas o más dice cuántas y ofrece "Armarlas", que abre
 * "Tengo ganas de…" ya lleno; nada se crea hasta que la persona envía.
 */
import Link from 'next/link';
import { startTransition, useOptimistic, useState } from 'react';
import { meGustariaAccion, type ToqueMeGustaria } from '@/app/(con-sesion)/inicio/acciones';
import { SelectorZona } from '@/componentes/formularios/SelectorZona';
import { alTocar, lasQueSePuedenArmar, textoDeCuantos, textoDePocos, type Opcion } from '@/dominio/me-gustaria';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './me-gustaria.module.css';

function PedirZona({ idea, alElegir, alCerrar }: { idea: Opcion; alElegir: (zona: string) => void; alCerrar: () => void }) {
  return (
    <form className={estilos.pedirZona} onSubmit={(e) => {
      e.preventDefault();
      alElegir(String(new FormData(e.currentTarget).get('zona')));
    }}>
      <p className={estilos.juntos}>{idea.titulo}</p>
      <SelectorZona etiqueta="¿En qué zona te queda bien?" vacio="Elegí una zona" obligatorio
        ayuda="Solo la zona, nunca tu dirección. Queda en tu perfil, solo vos la ves y ahí la podés cambiar." />
      <div className={estilos.acciones}>
        <button type="submit" className={`${ui.boton} ${ui.primario}`}>Guardar</button>
        <button type="button" className={`${ui.boton} ${ui.suave}`} onClick={alCerrar}>Ahora no</button>
      </div>
    </form>
  );
}

export function BotonesMeGustaria({ zona, opciones }: { zona: string | null; opciones: Opcion[] }) {
  const [error, setError] = useState<string>();
  const [sinZona, setSinZona] = useState<Opcion | null>(null);
  const [aLaVista, tocarYa] = useOptimistic(opciones, alTocar);
  const juntas = lasQueSePuedenArmar(aLaVista);

  const enviar = (opcion: Opcion, toque: ToqueMeGustaria) => startTransition(async () => {
    tocarYa(opcion);
    setError(undefined);
    const respuesta = await meGustariaAccion(toque);
    if (respuesta.error) setError(respuesta.error);
  });
  const tocar = (opcion: Opcion) => {
    if (!opcion.zona) return setSinZona(opcion);
    enviar(opcion, { idea: opcion.idea, zona: opcion.zona, marcar: !opcion.marcada });
  };
  const elegirZona = (opcion: Opcion, elegida: string) => {
    setSinZona(null);
    enviar(opcion, { idea: opcion.idea, zona: elegida, marcar: true, guardarZona: true });
  };

  return (
    <section className={estilos.meGustaria} aria-label="Me gustaría">
      <div>
        <h2 className={estilos.titulo}>Me gustaría…</h2>
        <p className={ui.nota}>Tocá lo que harías{zona ? ` en ${zona}` : ''}. Nadie ve que fuiste vos.</p>
      </div>
      {sinZona ? (
        <PedirZona idea={sinZona} alElegir={(elegida) => elegirZona(sinZona, elegida)} alCerrar={() => setSinZona(null)} />
      ) : (
        <ul className={estilos.opciones}>
          {aLaVista.map((o) => (
            <li key={`${o.idea}-${o.zona}`}>
              <button type="button" className={estilos.opcion} aria-pressed={o.marcada} onClick={() => tocar(o)}>
                {o.titulo}{o.zona !== zona && ` · ${o.zona}`}
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className={ui.error} role="alert">{error}</p>}
      <div className={estilos.juntas} aria-live="polite">
        {juntas.map((o) => (
          <div key={o.idea} className={estilos.junta}>
            <p className={estilos.juntos}>{textoDeCuantos(o, o.zona!, o.cuantos, o.marcada)}</p>
            <Link className={`${ui.boton} ${ui.primario}`} href={`/ganas/nueva?idea=${o.idea}`} aria-label={`Armarlas: ${o.titulo}`}>Armarlas</Link>
          </div>
        ))}
        {juntas.length === 0 && <p className={ui.nota}>{textoDePocos(aLaVista.some((o) => o.marcada))}</p>}
      </div>
    </section>
  );
}

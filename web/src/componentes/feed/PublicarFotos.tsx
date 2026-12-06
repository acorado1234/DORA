'use client';
/**
 * PUBLICAR EN EL PERFIL DE LA COMUNIDAD: se eligen hasta 10 fotos, cada una se vuelve a dibujar en el teléfono
 * (sin EXIF ni GPS: componentes/ui/prepararFoto.ts), se ve cómo quedan, se escribe algo si se quiere
 * y suben de a una con barra de avance. Si ninguna sube, la publicación no queda vacía.
 */
import { useState, type ChangeEvent } from 'react';
import { empezarPublicacionAccion, subirFotoDePublicacionAccion, terminarPublicacionAccion } from '@/app/feed/acciones';
import { prepararFotoParaSubir } from '@/componentes/ui/prepararFoto';
import { errorAlPublicarFotos, FOTOS_POR_PUBLICACION, TEXTO_DE_FOTO_MAX } from '@/dominio/feed';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './feed.module.css';

type Fase = 'elegir' | 'preparando' | 'revisar' | 'subiendo';
type FotoLista = { foto: Blob; vista: string };

/** Suelta las vistas previas de la memoria del teléfono. */
function soltar(fotos: FotoLista[]) {
  for (const f of fotos) URL.revokeObjectURL(f.vista);
}

export function PublicarFotos({ comunidadId }: { comunidadId: string }) {
  const [fase, setFase] = useState<Fase>('elegir');
  const [fotos, setFotos] = useState<FotoLista[]>([]);
  const [texto, setTexto] = useState('');
  const [avance, setAvance] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function alElegir(e: ChangeEvent<HTMLInputElement>) {
    const archivos = [...(e.target.files ?? [])].slice(0, FOTOS_POR_PUBLICACION);
    e.target.value = '';
    if (archivos.length === 0) return;
    setError(null);
    setFase('preparando');
    const listas: FotoLista[] = [];
    for (const archivo of archivos) {
      const foto = await prepararFotoParaSubir(archivo).catch(() => null);
      if (foto) listas.push({ foto, vista: URL.createObjectURL(foto) });
    }
    soltar(fotos);
    setFotos(listas);
    setError(listas.length < archivos.length ? 'Alguna foto no se pudo abrir; van las demás.' : null);
    setFase(listas.length > 0 ? 'revisar' : 'elegir');
  }

  function cancelar() {
    soltar(fotos);
    setFotos([]);
    setTexto('');
    setError(null);
    setFase('elegir');
  }

  async function publicar() {
    const problema = errorAlPublicarFotos(fotos.length, texto);
    if (problema) return setError(problema);
    setError(null);
    setFase('subiendo');
    setAvance(0);
    const { publicacionId, error: alEmpezar } = await empezarPublicacionAccion(comunidadId, texto, fotos.length);
    if (!publicacionId) {
      setError(alEmpezar ?? 'No pudimos publicar.');
      return setFase('revisar');
    }
    let subidas = 0;
    for (const [orden, { foto }] of fotos.entries()) {
      const datos = new FormData();
      datos.set('comunidadId', comunidadId);
      datos.set('publicacionId', publicacionId);
      datos.set('orden', String(orden));
      datos.set('foto', foto, 'foto.jpg');
      if (!(await subirFotoDePublicacionAccion(datos)).error) subidas++;
      setAvance(orden + 1);
    }
    await terminarPublicacionAccion(publicacionId, subidas);
    if (subidas < fotos.length) setError(subidas === 0 ? 'No se pudo subir ninguna foto. Probá otra vez.' : 'Algunas fotos no subieron; las demás ya están.');
    soltar(fotos);
    setFotos([]);
    setTexto('');
    setFase('elegir');
  }

  if (fase === 'revisar' || fase === 'subiendo') {
    const subiendo = fase === 'subiendo';
    return (
      <div className={ui.tarjeta}>
        <p className={ui.titulo}>Nueva publicación</p>
        <div className={estilos.miniaturas}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {fotos.map((f, i) => <img key={f.vista} src={f.vista} alt={`Foto ${i + 1} de ${fotos.length}`} />)}
        </div>
        <label className={ui.campo}>
          <span className={ui.etiqueta}>Texto (opcional)</span>
          <textarea className={ui.entrada} rows={3} maxLength={TEXTO_DE_FOTO_MAX} value={texto} disabled={subiendo}
            onChange={(e) => setTexto(e.target.value)} placeholder="Cómo estuvo, quiénes llegaron, cuándo es la próxima…" />
        </label>
        {error && <p className={ui.error} role="alert">{error}</p>}
        {subiendo
          ? (
            <div role="status">
              <p className={ui.nota}>Subiendo {Math.min(avance + 1, fotos.length)} de {fotos.length}…</p>
              <progress className={estilos.barraDeAvance} value={avance} max={fotos.length} />
            </div>
          )
          : (
            <>
              <button type="button" className={`${ui.boton} ${ui.primario} ${ui.bloque}`} onClick={publicar}>Publicar</button>
              <button type="button" className={`${ui.boton} ${ui.suave} ${ui.bloque}`} onClick={cancelar}>Cancelar</button>
            </>
          )}
      </div>
    );
  }

  return (
    <div>
      <label className={`${ui.boton} ${ui.suave} ${ui.bloque} ${ui.botonArchivo}`} aria-disabled={fase === 'preparando'}>
        {fase === 'preparando' ? 'Preparando fotos…' : 'Publicar fotos'}
        <input type="file" accept="image/*" multiple className={ui.archivoOculto} onChange={alElegir} disabled={fase === 'preparando'} />
      </label>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </div>
  );
}

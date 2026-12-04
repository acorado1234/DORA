'use client';
/**
 * SUBIR LO QUE YA HICISTE (Mis salidas, s26-2): se eligen varias fotos de la galería; en el teléfono se
 * lee solo la fecha y cada foto se vuelve a dibujar (sin EXIF ni GPS: componentes/ui/prepararFoto.ts).
 * DORA las agrupa por día ("Encontramos 3 salidas"), la persona confirma o cambia el título, y suben
 * de a una con barra de avance. Si se cierra a medias, lo subido queda.
 */
import { useState, type ChangeEvent } from 'react';
import { crearSalidaAccion, subirFotoDeSalidaAccion, terminarSubidaDeSalidasAccion } from '@/app/(con-sesion)/perfil/acciones';
import { prepararFotoParaSubir } from '@/componentes/ui/prepararFoto';
import {
  AVISO_ANTES_DE_SUBIR_SALIDAS, FOTOS_POR_TANDA, LARGO_MAXIMO_TITULO_SALIDA, agruparFotosEnSalidas, leerFechaDeFoto,
  textoDeAvance, textoDelDia, textoSalidasEncontradas, tituloSugerido,
} from '@/dominio/salidas';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './perfil.module.css';

type FotoLista = { foto: Blob; fecha: Date | null };
type Propuesta = { dia: string | null; titulo: string; fotos: FotoLista[] };
type Fase = 'elegir' | 'preparando' | 'confirmar' | 'subiendo' | 'listo';

/** Lee la fecha de la foto original y la prepara para subir. null si no se pudo achicar. */
async function prepararUna(archivo: File): Promise<FotoLista | null> {
  const fecha = leerFechaDeFoto(new Uint8Array(await archivo.arrayBuffer()));
  const foto = await prepararFotoParaSubir(archivo);
  return foto ? { foto, fecha } : null;
}

export function SubirSalidas() {
  const [fase, setFase] = useState<Fase>('elegir');
  const [propuestas, setPropuestas] = useState<Propuesta[]>([]);
  const [avance, setAvance] = useState({ subidas: 0, total: 0 });
  const [aviso, setAviso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function alElegir(e: ChangeEvent<HTMLInputElement>) {
    const archivos = [...(e.target.files ?? [])].slice(0, FOTOS_POR_TANDA);
    const sobran = (e.target.files?.length ?? 0) - archivos.length;
    e.target.value = '';
    if (archivos.length === 0) return;
    setError(null);
    setFase('preparando');
    const listas: FotoLista[] = [];
    for (const archivo of archivos) {
      const lista = await prepararUna(archivo).catch(() => null);
      if (lista) listas.push(lista);
    }
    const omitidas = archivos.length - listas.length;
    setAviso([
      sobran > 0 ? `Van las primeras ${FOTOS_POR_TANDA}; las demás, en otra tanda.` : '',
      omitidas > 0 ? `${omitidas === 1 ? 'Una foto no se pudo abrir' : `${omitidas} fotos no se pudieron abrir`}.` : '',
    ].filter(Boolean).join(' ') || null);
    setPropuestas(agruparFotosEnSalidas(listas).map((s) => ({ dia: s.dia, titulo: tituloSugerido(s.dia), fotos: s.fotos })));
    setFase(listas.length > 0 ? 'confirmar' : 'elegir');
  }

  function cambiarTitulo(indice: number, titulo: string) {
    setPropuestas((antes) => antes.map((p, i) => (i === indice ? { ...p, titulo } : p)));
  }

  async function subirTodo() {
    const total = propuestas.reduce((suma, p) => suma + p.fotos.length, 0);
    let subidas = 0;
    let fallidas = 0;
    setError(null);
    setAvance({ subidas, total });
    setFase('subiendo');
    for (const propuesta of propuestas) {
      const { salidaId, error: errorSalida } = await crearSalidaAccion(propuesta.titulo, propuesta.dia);
      if (!salidaId) {
        setError(errorSalida ?? 'No pudimos guardar la salida.');
        setFase('confirmar');
        return;
      }
      for (const [orden, { foto }] of propuesta.fotos.entries()) {
        const datos = new FormData();
        datos.set('salidaId', salidaId);
        datos.set('orden', String(orden));
        datos.set('foto', foto, 'foto.jpg');
        if ((await subirFotoDeSalidaAccion(datos)).error) fallidas++;
        setAvance({ subidas: ++subidas, total });
      }
    }
    await terminarSubidaDeSalidasAccion();
    if (fallidas > 0) setError(`${fallidas === 1 ? 'Una foto no se pudo subir' : `${fallidas} fotos no se pudieron subir`}. Las demás ya están.`);
    setPropuestas([]);
    setFase('listo');
  }

  if (fase === 'confirmar') {
    return (
      <div>
        <p className={ui.titulo}>{textoSalidasEncontradas(propuestas.length)}</p>
        <div className={estilos.propuestas}>
          {propuestas.map((p, i) => (
            <label key={p.dia ?? 'sin-fecha'} className={ui.campo}>
              <span className={ui.etiqueta}>{textoDelDia(p.dia)} · {p.fotos.length} {p.fotos.length === 1 ? 'foto' : 'fotos'}</span>
              <input className={ui.entrada} value={p.titulo} maxLength={LARGO_MAXIMO_TITULO_SALIDA} onChange={(e) => cambiarTitulo(i, e.target.value)} />
            </label>
          ))}
        </div>
        {aviso && <p className={ui.nota}>{aviso}</p>}
        {error && <p className={ui.error} role="alert">{error}</p>}
        <button type="button" className={`${ui.boton} ${ui.primario} ${ui.bloque}`} onClick={subirTodo}>
          {propuestas.length === 1 ? 'Subir la salida' : `Subir las ${propuestas.length} salidas`}
        </button>
        <button type="button" className={`${ui.boton} ${ui.suave} ${ui.bloque}`} onClick={() => setFase('elegir')}>Cancelar</button>
      </div>
    );
  }

  if (fase === 'subiendo') {
    return (
      <div role="status">
        <p className={ui.nota}>{textoDeAvance(avance.subidas, avance.total)}</p>
        <progress className={estilos.barraDeAvance} value={avance.subidas} max={avance.total} />
      </div>
    );
  }

  const ocupado = fase === 'preparando';
  return (
    <div>
      <label className={`${ui.boton} ${ui.primario} ${ui.bloque} ${ui.botonArchivo}`} aria-disabled={ocupado}>
        {ocupado ? 'Preparando las fotos…' : 'Subí lo que ya hiciste'}
        <input type="file" accept="image/*" multiple className={ui.archivoOculto} onChange={alElegir} disabled={ocupado} />
      </label>
      <p className={ui.nota} role="status">{fase === 'listo' ? textoDeAvance(1, 1) : AVISO_ANTES_DE_SUBIR_SALIDAS}</p>
      {aviso && fase === 'elegir' && <p className={ui.nota}>{aviso}</p>}
      {error && <p className={ui.error} role="alert">{error}</p>}
    </div>
  );
}

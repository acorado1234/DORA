'use client';
/**
 * BUSCADOR DE LUGAR: quien arma unas ganas en persona busca el lugar por su nombre.
 * Primero salen los lugares que ya están en DORA y después los del mapa (OpenStreetMap).
 * Un lugar del mapa entra a DORA en revisión junto con las ganas. Nadie escribe direcciones.
 * Manda al formulario `lugarId` (si ya está en DORA) o `lugarDelMapa` (si es nuevo).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { buscarLugaresAccion } from '@/app/(con-sesion)/eventos/acciones';
import type { Lugar } from '@/datos/lugares';
import { BUSQUEDA_MIN, nombreDeTipo, nombreDeTipoOsm, normalizarBusqueda, type LugarDelMapa } from '@/dominio/lugares';
import estilos from './buscador.module.css';

type Elegido = { tipo: 'dora'; lugar: Lugar } | { tipo: 'mapa'; lugar: LugarDelMapa };
type Fila = { clave: string; nombre: string; detalle: string; nuevo: boolean; elegir: () => void };

const ESPERA_AL_ESCRIBIR_MS = 400;
const MAXIMO_DE_DORA = 5;

function tipoDe(l: Lugar): string {
  return l.tipoOsm ? nombreDeTipoOsm(l.tipoOsm) : nombreDeTipo(l.tipo);
}

function conZona(tipo: string, zona: string | null): string {
  return zona ? `${tipo} · ${zona}` : tipo;
}

function Lupa() {
  return (
    <svg className={estilos.lupa} viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function Pin() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M12 21s-6.5-5.8-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.2-6.5 11-6.5 11Z" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="10" r="2.3" fill="currentColor" />
    </svg>
  );
}

function Resultados({ titulo, filas }: { titulo: string; filas: Fila[] }) {
  if (filas.length === 0) return null;
  return (
    <div className={estilos.grupo}>
      <p className={estilos.grupoTitulo}>{titulo}</p>
      <ul className={estilos.lista} aria-label={titulo}>
        {filas.map((f) => (
          <li key={f.clave}>
            <button type="button" className={estilos.fila} onClick={f.elegir}>
              <span className={estilos.icono}><Pin /></span>
              <span className={estilos.textos}>
                <b>{f.nombre}</b>
                <span>{f.detalle}</span>
              </span>
              {f.nuevo && <span className={estilos.chip}>Nuevo</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Esperando() {
  return (
    <div className={estilos.grupo} aria-busy="true" aria-label="Buscando en el mapa">
      {[0, 1, 2].map((i) => <div key={i} className={estilos.esqueleto} />)}
    </div>
  );
}

function TarjetaElegido({ elegido, cambiar }: { elegido: Elegido; cambiar: () => void }) {
  const { lugar } = elegido;
  const tipo = elegido.tipo === 'dora' ? tipoDe(elegido.lugar) : nombreDeTipoOsm(elegido.lugar.tipoOsm);
  return (
    <div className={estilos.elegido}>
      <span className={estilos.icono}><Pin /></span>
      <div className={estilos.textos}>
        <b>{lugar.nombre}</b>
        <span>{conZona(tipo, lugar.zona || null)}</span>
        <span>{lugar.direccion}</span>
        {elegido.tipo === 'mapa' && (
          <span className={estilos.nuevoAviso}>Lugar nuevo en DORA: una persona lo revisa junto con tus ganas antes de publicarlas.</span>
        )}
      </div>
      <button type="button" className={estilos.cambiar} onClick={cambiar}>Cambiar</button>
    </div>
  );
}

export function BuscadorLugar({ id, catalogo, inicialId, inicialDelMapa, idDelFallo }: {
  /** El id que usa su etiqueta. */
  id: string;
  catalogo: Lugar[]; inicialId?: string; inicialDelMapa?: LugarDelMapa;
  /** El mensaje de error que le toca; si no viene, no hay error. */
  idDelFallo?: string;
}) {
  const conError = !!idDelFallo;
  const idDeLaAyuda = `${id}-ayuda`;
  const [elegido, setElegido] = useState<Elegido | null>(() => {
    const deDora = catalogo.find((l) => l.id === inicialId);
    if (deDora) return { tipo: 'dora', lugar: deDora };
    return inicialDelMapa ? { tipo: 'mapa', lugar: inicialDelMapa } : null;
  });
  const [texto, setTexto] = useState('');
  const [delMapa, setDelMapa] = useState<LugarDelMapa[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [sinConexion, setSinConexion] = useState(false);
  const ultimaBusqueda = useRef(0);
  const buscado = normalizarBusqueda(texto);
  const alcanza = buscado.length >= BUSQUEDA_MIN;

  useEffect(() => {
    if (!alcanza) return;
    const numero = ++ultimaBusqueda.current;
    const espera = setTimeout(async () => {
      setBuscando(true);
      const r = await buscarLugaresAccion(buscado).catch(() => ({ lugares: [], sinConexion: true }));
      if (numero !== ultimaBusqueda.current) return;
      setDelMapa(r.lugares);
      setSinConexion(r.sinConexion);
      setBuscando(false);
    }, ESPERA_AL_ESCRIBIR_MS);
    return () => clearTimeout(espera);
  }, [buscado, alcanza]);

  const deDora = useMemo(() => {
    const coinciden = buscado
      ? catalogo.filter((l) => normalizarBusqueda(`${l.nombre} ${l.zona ?? ''} ${tipoDe(l)}`).includes(buscado))
      : catalogo;
    return coinciden.slice(0, MAXIMO_DE_DORA);
  }, [catalogo, buscado]);

  const elegir = (e: Elegido) => { setElegido(e); setTexto(''); setDelMapa([]); };

  if (elegido) {
    return (
      <>
        {elegido.tipo === 'dora'
          ? <input type="hidden" name="lugarId" value={elegido.lugar.id} />
          : <input type="hidden" name="lugarDelMapa" value={JSON.stringify(elegido.lugar)} />}
        <TarjetaElegido elegido={elegido} cambiar={() => setElegido(null)} />
      </>
    );
  }

  const enDora = new Set(catalogo.map((l) => l.osmId).filter(Boolean));
  const filasDora: Fila[] = deDora.map((l) => ({
    clave: l.id, nombre: l.nombre, detalle: conZona(tipoDe(l), l.zona), nuevo: false, elegir: () => elegir({ tipo: 'dora', lugar: l }),
  }));
  const filasMapa: Fila[] = alcanza ? delMapa.filter((l) => !enDora.has(l.osmId)).map((l) => ({
    clave: l.osmId, nombre: l.nombre, detalle: conZona(nombreDeTipoOsm(l.tipoOsm), l.zona || null), nuevo: true,
    elegir: () => elegir({ tipo: 'mapa', lugar: l }),
  })) : [];
  const nadaPorAqui = alcanza && !buscando && filasDora.length === 0 && filasMapa.length === 0;

  return (
    <div className={estilos.buscador}>
      <div className={estilos.caja} data-error={conError}>
        <Lupa />
        <input id={id} className={estilos.entrada} type="search" autoComplete="off" enterKeyHint="search"
          placeholder="Ej. Café Barista Cayalá" value={texto} onChange={(e) => setTexto(e.target.value)}
          aria-invalid={conError} aria-describedby={idDelFallo ? `${idDelFallo} ${idDeLaAyuda}` : idDeLaAyuda} />
      </div>
      <p id={idDeLaAyuda} className={estilos.ayuda}>Cafés, restaurantes, centros comerciales, bibliotecas, universidades o coworkings.</p>

      <Resultados titulo={buscado ? 'En DORA' : 'Lugares en DORA'} filas={filasDora} />
      {alcanza && buscando && <Esperando />}
      {!buscando && <Resultados titulo="En el mapa" filas={filasMapa} />}
      {alcanza && !buscando && sinConexion && (
        <p className={estilos.vacio}>El mapa no responde ahora. Elegí un lugar de DORA o probá en un rato.</p>
      )}
      {nadaPorAqui && !sinConexion && (
        <p className={estilos.vacio}>No encontramos «{texto.trim()}». Probá con otro nombre o con la zona.</p>
      )}

      {alcanza && (
        <p className={estilos.pie}>
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
          <span aria-hidden="true">·</span>
          <a href="https://www.openstreetmap.org" target="_blank" rel="noreferrer">¿No aparece? Agregalo en OpenStreetMap</a>
        </p>
      )}
    </div>
  );
}

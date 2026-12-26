'use client';
/**
 * PANTALLA EN VIVO (taller): lo que se proyecta en /taller/CODIGO/pantalla. QR para entrar, cuántos entraron
 * y las ganas con "Faltan N" o "Se armó", en letra grande. Cada 10 s lee /taller/CODIGO/pantalla/datos;
 * si la lectura falla, deja lo último y dice "Esperando…" discreto, nunca un error pelado.
 * Solo números y el título de las ganas: nunca nombres ni fotos de personas.
 */
import { useEffect, useState } from 'react';
import { cuandoEs } from '@/dominio/eventos';
import {
  CADA_CUANTO_SE_REFRESCA_MS, leerPantallaDelTaller, textoDeLoQueFalta, textoDelContador, type PantallaDelTaller,
} from '@/dominio/pantalla-taller';
import estilos from './pantalla.module.css';

type Props = { inicial: PantallaDelTaller; datos: string; qr: string; enlace: string };

/** Código que no existe, taller apagado o base sin responder: un mensaje grande, nunca la pantalla vacía. */
export function TallerNoActivo({ error = false }: { error?: boolean }) {
  return (
    <div className={estilos.centro}>
      <h1 className={estilos.grande}>{error ? 'No pudimos abrir el taller' : 'Este taller ya no está activo'}</h1>
      {error && <p className={estilos.chico}>Probá de nuevo en un momento.</p>}
    </div>
  );
}

/** Lee la pantalla cada 10 s mientras está abierta: la última buena y si la última lectura falló. */
function usePantallaEnVivo(inicial: PantallaDelTaller, datos: string) {
  const [pantalla, setPantalla] = useState<PantallaDelTaller | 'apagado'>(inicial);
  const [esperando, setEsperando] = useState(false);
  useEffect(() => {
    let abierta = true;
    async function leer() {
      try {
        const respuesta = await fetch(datos, { cache: 'no-store' });
        const leida = respuesta.ok ? leerPantallaDelTaller(await respuesta.json()) : null;
        if (!abierta) return;
        if (leida !== null) setPantalla(leida);
        setEsperando(leida === null);
      } catch {
        if (abierta) setEsperando(true);
      }
    }
    const reloj = setInterval(leer, CADA_CUANTO_SE_REFRESCA_MS);
    return () => {
      abierta = false;
      clearInterval(reloj);
    };
  }, [datos]);
  return { pantalla, esperando };
}

export function PantallaEnVivo({ inicial, datos, qr, enlace }: Props) {
  const { pantalla, esperando } = usePantallaEnVivo(inicial, datos);
  if (pantalla === 'apagado') return <TallerNoActivo />;
  return (
    <div className={estilos.contenido}>
      <section className={estilos.entrar} aria-label="Cómo entrar">
        {/* eslint-disable-next-line @next/next/no-img-element -- el QR es un data URL hecho en el servidor */}
        <img className={estilos.qr} src={qr} alt={`QR para entrar a ${enlace}`} width={320} height={320} />
        <p className={estilos.enlace}>{enlace}</p>
      </section>
      <section className={estilos.vivo} aria-live="polite" aria-label="En vivo">
        <h1 className={estilos.taller}>{pantalla.nombre}</h1>
        <p className={estilos.contador}>{textoDelContador(pantalla.entrados)}</p>
        <div className={estilos.ganas}>
          <p className={estilos.titulo}>{pantalla.titulo}</p>
          <p className={estilos.chico}>{cuandoEs(new Date(pantalla.iniciaEn))}</p>
          <p className={estilos.falta} data-armada={pantalla.seArmo}>{textoDeLoQueFalta(pantalla)}</p>
        </div>
      </section>
      {esperando && <p className={estilos.esperando} role="status">Esperando…</p>}
    </div>
  );
}

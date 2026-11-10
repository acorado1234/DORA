'use client';
/**
 * ALGO FALLÓ: si una página se cae (la base no responde, se cortó el internet), en vez de la
 * pantalla en inglés de Next se ve esto: qué pasó en simple y "Probar otra vez" (retry vuelve a pedir la página).
 */
import Link from 'next/link';
import { PantallaDeAviso } from '@/componentes/ui/PantallaDeAviso';
import ui from '@/componentes/ui/ui.module.css';

export default function AlgoFallo({ retry }: { error: unknown; retry: () => void }) {
  return (
    <PantallaDeAviso
      titulo="Esto no cargó"
      texto="Puede ser tu internet o que DORA tardó en responder. Probá otra vez en un momento; lo que ya guardaste sigue ahí."
    >
      <div className={ui.dos}>
        <button className={`${ui.boton} ${ui.primario}`} type="button" onClick={() => retry()}>Probar otra vez</button>
        <Link className={`${ui.boton} ${ui.suave}`} href="/inicio">Ir a Inicio</Link>
      </div>
    </PantallaDeAviso>
  );
}

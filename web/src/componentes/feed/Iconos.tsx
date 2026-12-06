/**
 * ICONOS DEL FEED: corazón (me gusta), compartir y "varias fotos", dibujados con línea como el resto de DORA.
 * Toman el color del texto (currentColor); el corazón lleno lo pinta el estilo cuando está marcado.
 */
type Props = { tamano?: number };

function Trazo({ tamano = 24, children }: Props & { children: React.ReactNode }) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export function Corazon({ tamano }: Props) {
  return <Trazo tamano={tamano}><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z" /></Trazo>;
}

export function Compartir({ tamano }: Props) {
  return <Trazo tamano={tamano}><path d="M12 15V3.5M7.5 8 12 3.5 16.5 8" /><path d="M6 11.5H5a1.5 1.5 0 0 0-1.5 1.5v6A1.5 1.5 0 0 0 5 20.5h14a1.5 1.5 0 0 0 1.5-1.5v-6a1.5 1.5 0 0 0-1.5-1.5h-1" /></Trazo>;
}

export function VariasFotos({ tamano = 16 }: Props) {
  return <Trazo tamano={tamano}><rect x="7" y="7" width="12.5" height="12.5" rx="2.5" /><path d="M4.5 16V6.5a2 2 0 0 1 2-2H16" /></Trazo>;
}

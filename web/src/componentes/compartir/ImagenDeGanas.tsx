/**
 * IMAGEN DE UNAS GANAS: el dibujo que sale al pegar el enlace en WhatsApp, TikTok o Instagram.
 * Solo lo de la vista pública: "Faltan 4", qué, día y zona, y la palabra DORA. Nunca nombres, hora ni lugar exacto.
 * Sin vista (canceladas, pasadas, de estudiantes o que no existen) sale una imagen general que no dice nada del encuentro.
 * La dibuja next/og: solo entiende flexbox y estilos en línea, por eso no usa los .module.css.
 */
import type { VistaPublica } from '@/datos/publico';
import { colorDeInteres } from '@/dominio/catalogos';
import { contadorGrande, diaCorto, dondeEnVistaPublica } from '@/dominio/eventos';
import { COLOR_FONDO, COLORES_IMAGEN } from '@/estilos/tema';

export const MEDIDAS_IMAGEN = { width: 1200, height: 630 };

const TITULO_LARGO = 40;

type Contenido = { luz: string; grande: string; chico: string; titulo: string; pie: string };

function contenidoDe(vista: VistaPublica | null): Contenido {
  if (!vista) return { luz: colorDeInteres(null), grande: '¿Se arma o no?', chico: '', titulo: 'Mirá lo que se está armando', pie: '' };
  return {
    luz: colorDeInteres(vista.area), ...contadorGrande(vista.minimo, vista.van),
    titulo: vista.titulo, pie: `${diaCorto(vista.dia)} · ${dondeEnVistaPublica(vista)}`,
  };
}

export function ImagenDeGanas({ vista, palabra }: { vista: VistaPublica | null; palabra: string }) {
  const { luz, grande, chico, titulo, pie } = contenidoDe(vista);
  return (
    <div style={{
      width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '56px 72px',
      backgroundColor: COLOR_FONDO, backgroundImage: `radial-gradient(circle at 100% 0%, ${luz}66, ${COLOR_FONDO}00 65%)`, color: COLORES_IMAGEN.tinta,
    }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 28 }}>
        <div style={{ fontSize: 132, lineHeight: 1, letterSpacing: '-0.04em', color: COLORES_IMAGEN.acento }}>{grande}</div>
        {chico && <div style={{ fontSize: 36, color: COLORES_IMAGEN.tenue }}>{chico}</div>}
      </div>
      <div style={{
        display: 'block', lineClamp: 3, wordBreak: 'break-word', fontSize: titulo.length > TITULO_LARGO ? 54 : 76, lineHeight: 1.15, letterSpacing: '-0.02em',
      }}>{titulo}</div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: `2px solid ${COLORES_IMAGEN.linea}`, paddingTop: 32 }}>
        <div style={{ fontSize: 38, color: COLORES_IMAGEN.tenue }}>{pie}</div>
        {/* eslint-disable-next-line @next/next/no-img-element -- next/og no dibuja <Image> */}
        <img src={palabra} alt="DORA" width={212} height={53} />
      </div>
    </div>
  );
}

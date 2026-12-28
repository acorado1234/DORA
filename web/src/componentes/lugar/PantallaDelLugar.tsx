/**
 * PANTALLA DEL LUGAR (s25-2): lo que ve, sin cuenta, el café o parque que recibió "Avisale al lugar".
 * Solo el lugar, el día, la hora y cuántas personas van: nunca nombres, fotos ni teléfonos (la base ni los da).
 * Quien organiza, si abre su propio enlace, no ve los botones: no se confirma a sí mismo.
 */
import Link from 'next/link';
import type { AvisoDelLugar } from '@/datos/lugar-responde';
import { fechaCorta, horaCorta } from '@/dominio/eventos';
import { RUTA_FAMILIAS } from '@/dominio/familias';
import {
  TEXTO_ENLACE_DEL_LUGAR_VENCIDO, TEXTO_ENLACE_DEL_LUGAR_VENCIDO_DETALLE, TEXTO_ESTE_ENLACE_ES_PARA_EL_LUGAR, textoYaRespondio,
} from '@/dominio/lugar-responde';
import ui from '@/componentes/ui/ui.module.css';
import { BotonesDelLugar } from './BotonesDelLugar';
import estilos from './lugar.module.css';

export function PantallaDelLugar({ codigo, aviso, organizo }: { codigo: string; aviso: AvisoDelLugar | null; organizo: boolean }) {
  if (!aviso) {
    return (
      <header className={estilos.encabezado}>
        <h1 className={ui.titulo}>{TEXTO_ENLACE_DEL_LUGAR_VENCIDO}</h1>
        <p className={ui.nota}>{TEXTO_ENLACE_DEL_LUGAR_VENCIDO_DETALLE}</p>
      </header>
    );
  }
  const personas = aviso.apuntados === 1 ? '1 persona' : `${aviso.apuntados} personas`;
  return (
    <>
      <header className={estilos.encabezado}>
        <p className={ui.eyebrow}>Un grupo de DORA va para allá</p>
        <h1 className={ui.titulo}>{aviso.lugar}</h1>
        <p className={estilos.dato}>{fechaCorta(aviso.iniciaEn)} a las {horaCorta(aviso.iniciaEn)}</p>
        <p className={estilos.dato}>{personas}</p>
      </header>
      {aviso.respuesta
        ? <p className={estilos.frase} role="status">{textoYaRespondio(aviso.respuesta)}</p>
        : organizo
          ? <p className={estilos.frase} role="status">{TEXTO_ESTE_ENLACE_ES_PARA_EL_LUGAR}</p>
          : <BotonesDelLugar codigo={codigo} />}
      <p className={ui.nota}>DORA junta grupos pequeños en lugares públicos. <Link href={RUTA_FAMILIAS}>Cómo cuida DORA</Link></p>
    </>
  );
}

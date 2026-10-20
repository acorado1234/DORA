/**
 * PÁGINA NUEVA COMUNIDAD: el formulario para crear una comunidad abierta.
 */
import type { Metadata } from 'next';
import { FormularioComunidad } from '@/componentes/formularios/FormularioComunidad';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { leerConfigSupabase } from '@/datos/supabase/config';

export const metadata: Metadata = { title: 'Nueva comunidad' };

export default function PaginaNuevaComunidad() {
  return leerConfigSupabase() ? <FormularioComunidad /> : <AvisoSinConfig />;
}

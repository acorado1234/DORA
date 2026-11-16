/**
 * SIN INTERNET: lo que muestra DORA instalada cuando se abre una página sin red
 * (la entrega public/sw.js, que la guarda al instalarse). No lee la sesión: es igual para todos.
 */
import type { Metadata } from 'next';
import { PantallaDeAviso } from '@/componentes/ui/PantallaDeAviso';
import { BotonReintentar } from '@/componentes/instalable/BotonReintentar';

export const metadata: Metadata = { title: 'Sin internet' };

export default function SinInternet() {
  return (
    <PantallaDeAviso titulo="Sin internet" texto="Sin internet por ahora. Cuando vuelva, seguís donde estabas.">
      <BotonReintentar />
    </PantallaDeAviso>
  );
}

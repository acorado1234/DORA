/**
 * PÁGINA PERFIL DE OTRA PERSONA (/personas/[id]): su primer nombre (nunca el completo), sus números (solo cifras de 3 o más; de quien no confirmó 18+, ninguna) y sus salidas,
 * con "✓ Verificada" y "Ver más". Sin sesión manda a /entrar; tu propio id lleva a /perfil.
 * Las salidas solo llegan si las dos personas son 18+ (lo decide la base: puede_ver_salidas).
 */
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { Suspense } from 'react';
import { NumerosDelPerfil } from '@/componentes/perfil/NumerosDelPerfil';
import { SalidasDeOtraPersona } from '@/componentes/perfil/SalidasDeOtraPersona';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { salidasDe } from '@/datos/mis-salidas';
import { leerNumerosDePerfil, leerPerfilDeOtraPersona } from '@/datos/perfiles';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { cifrasParaMostrar } from '@/dominio/numeros-perfil';
import { cuantasSalidasMostrar, vistaDePersona } from '@/dominio/salidas';
import ui from '@/componentes/ui/ui.module.css';
import estilos from '@/componentes/perfil/perfil.module.css';

export const metadata: Metadata = { title: 'Perfil' };

type Parametros = Promise<{ id: string }>;
type Busqueda = Promise<{ salidas?: string | string[] }>;

async function Contenido({ parametros, busqueda }: { parametros: Parametros; busqueda: Busqueda }) {
  const [{ perfil }, { id }, pedido] = await Promise.all([exigirPerfil(), parametros, busqueda]);
  const vista = vistaDePersona(id, perfil.id);
  if (vista === 'mi-perfil') redirect('/perfil');
  if (vista === 'no-existe') notFound();
  const [persona, numeros, salidas] = await Promise.all([
    leerPerfilDeOtraPersona(id), leerNumerosDePerfil(id), salidasDe(id, cuantasSalidasMostrar(pedido.salidas)),
  ]);
  if (!persona) notFound();
  const { nombre, esAdulto } = persona;
  return (
    <div className={estilos.pila}>
      <h1 className={ui.titulo}>{nombre}</h1>
      <NumerosDelPerfil cifras={cifrasParaMostrar(numeros, { esLaMismaPersona: false, perfilEsEstudiante: !esAdulto })} />
      <SalidasDeOtraPersona nombre={nombre} salidas={salidas.salidas} hayMas={salidas.hayMas} rutaBase={`/personas/${id}`} />
    </div>
  );
}

export default function PaginaPersona({ params, searchParams }: { params: Parametros; searchParams: Busqueda }) {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={360} />}>
      <Contenido parametros={params} busqueda={searchParams} />
    </Suspense>
  );
}

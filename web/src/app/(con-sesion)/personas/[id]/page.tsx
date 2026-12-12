/**
 * PÁGINA PERFIL DE OTRA PERSONA (/personas/[id]): su tarjeta, como Tinder (5 dic): fotos, primer nombre
 * (nunca el completo), salidas verificadas, frase e intereses, sin seguidores. Debajo, sus números (solo cifras de 3 o más; de quien no confirmó 18+, ninguna) y sus salidas,
 * con "✓ Verificada" y "Ver más". Sin sesión manda a /entrar; tu propio id lleva a /perfil.
 * Las salidas solo llegan si las dos personas son 18+ (lo decide la base: puede_ver_salidas).
 * LO QUE QUIERE HACER (s26-4): sus ganas abiertas con "Yo también"; las de una institución solo si sos miembro y las abiertas solo entre 18+.
 * BLOQUEAR (s46-2): al final, "Bloquear a <nombre>". Si la bloqueaste, solo su nombre y "Desbloquear";
 * si te bloqueó, la página de "no encontrado" (nunca se dice quién bloqueó a quién).
 */
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { Suspense } from 'react';
import { Bloquear } from '@/componentes/perfil/Bloquear';
import { LoQueQuieroHacer } from '@/componentes/perfil/LoQueQuieroHacer';
import { NumerosDelPerfil } from '@/componentes/perfil/NumerosDelPerfil';
import { PersonasQueBloqueaste } from '@/componentes/perfil/PersonasQueBloqueaste';
import { SalidasDeOtraPersona } from '@/componentes/perfil/SalidasDeOtraPersona';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { TarjetaPersona } from '@/componentes/feed/TarjetaPersona';
import { hayBloqueoCon, laBloqueeYo } from '@/datos/bloqueos';
import { comunidadesPorIds, idsDeMisComunidades } from '@/datos/comunidades';
import { ganasQueTiro, misGanas } from '@/datos/eventos';
import { lugaresDeEventos } from '@/datos/lugares';
import { fotosDePerfil } from '@/datos/feed';
import { salidasDe } from '@/datos/mis-salidas';
import { leerNumerosDePerfil, leerPerfilDeOtraPersona } from '@/datos/perfiles';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { cuantasGanasMostrar, ganasDelPerfil, tandaDeGanas } from '@/dominio/lo-que-quiero-hacer';
import { cifrasParaMostrar } from '@/dominio/numeros-perfil';
import { puedeTenerFoto } from '@/dominio/perfiles';
import { cuantasSalidasMostrar, vistaDePersona } from '@/dominio/salidas';
import estilos from '@/componentes/perfil/perfil.module.css';

export const metadata: Metadata = { title: 'Perfil' };

type Parametros = Promise<{ id: string }>;
type Busqueda = Promise<{ salidas?: string | string[]; ganas?: string | string[] }>;

async function Contenido({ parametros, busqueda }: { parametros: Parametros; busqueda: Busqueda }) {
  const [{ perfil }, { id }, pedido] = await Promise.all([exigirPerfil(), parametros, busqueda]);
  const vista = vistaDePersona(id, perfil.id);
  if (vista === 'mi-perfil') redirect('/perfil');
  if (vista === 'no-existe') notFound();
  const [laBloquee, hayBloqueo] = await Promise.all([laBloqueeYo(id), hayBloqueoCon(perfil.id, id)]);
  if (laBloquee) return <BloqueadaPorVos id={id} />;
  if (hayBloqueo) notFound();
  const [persona, yo, numeros, salidas, fotos, tiradas, misComunidades, mias] = await Promise.all([
    leerPerfilDeOtraPersona(id), leerPerfilDeOtraPersona(perfil.id), leerNumerosDePerfil(id),
    salidasDe(id, cuantasSalidasMostrar(pedido.salidas)), fotosDePerfil(id), ganasQueTiro(id), idsDeMisComunidades(perfil.id), misGanas(perfil.id),
  ]);
  if (!persona) notFound();
  const { nombre, esAdulto } = persona;
  const comunidades = await comunidadesPorIds([...new Set(tiradas.map((g) => g.comunidadId).filter((c): c is string => !!c))]);
  const quiero = tandaDeGanas(ganasDelPerfil(tiradas, {
    esLaMismaPersona: false, duenaEsAdulta: esAdulto, miraAdulta: yo?.esAdulto ?? false, misComunidades,
    tipoDe: new Map(comunidades.map((c) => [c.id, c.tipo])),
  }), cuantasGanasMostrar(pedido.ganas));
  const lugares = await lugaresDeEventos(quiero.ganas);
  return (
    <div className={estilos.pila}>
      <TarjetaPersona nombre={nombre} fotos={puedeTenerFoto(persona) ? fotos.map((f) => f.url) : []} frase={persona.frase} intereses={persona.intereses}
        salidasVerificadas={esAdulto ? numeros.encuentros : 0} esMia={false} />
      <NumerosDelPerfil cifras={cifrasParaMostrar(numeros, { esLaMismaPersona: false, perfilEsEstudiante: !esAdulto })} />
      <SalidasDeOtraPersona nombre={nombre} salidas={salidas.salidas} hayMas={salidas.hayMas} rutaBase={`/personas/${id}`} />
      <LoQueQuieroHacer esLaMismaPersona={false} ganas={quiero.ganas} lugares={lugares} hayMas={quiero.hayMas} rutaBase={`/personas/${id}`}
        yaVoy={new Set(mias.map((g) => g.id))} />
      <Bloquear personaId={id} nombre={nombre} />
    </div>
  );
}

/** Alguien que bloqueaste: solo su primer nombre y "Desbloquear". */
async function BloqueadaPorVos({ id }: { id: string }) {
  const persona = await leerPerfilDeOtraPersona(id);
  if (!persona) notFound();
  return <PersonasQueBloqueaste personas={[{ id, nombre: persona.nombre }]} titulo="Bloqueaste a esta persona" />;
}

export default function PaginaPersona({ params, searchParams }: { params: Parametros; searchParams: Busqueda }) {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={360} />}>
      <Contenido parametros={params} busqueda={searchParams} />
    </Suspense>
  );
}

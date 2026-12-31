/**
 * PÁGINA PERFIL: tu tarjeta, como Tinder (5 dic): tus fotos (o la de tu cuenta), nombre, salidas verificadas, frase
 * e intereses, sin seguidores; se arma sola con 3 intereses. Debajo, editar tus fotos y tu frase, la tarjeta "Tu perfil" con los 4 logros de arranque
 * (desaparece al completarlos, con una celebración una sola vez), los números de lo que ha vivido
 * (solo cifras de 3 o más) con su hito celebrado encima ("Ya llegaste a 5 encuentros", s72-1, y "Compartir", s72-2), "Tu cielo" (tus comunidades como estrellas que brillan con las llegadas de la semana, s18-1), con 0 salidas la tarjeta suave "Subí lo que ya hiciste" (s26-3), "Mis salidas" (subir lo que ya hiciste, ✓ Verificada y "Ver más" con ?salidas=), "Lo que quiero hacer" (tus ganas abiertas, 5 y "Ver más" con ?ganas=todas, y "Agregar"; s26-4), las comunidades abiertas que creó (con su marca "Creador"), el formulario precargado y, al final, "Borrar mi cuenta" (s45-2).
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { FormularioPerfil } from '@/componentes/formularios/FormularioPerfil';
import { ComunidadesQueCreaste } from '@/componentes/perfil/ComunidadesQueCreaste';
import { InvitarASubirSalidas } from '@/componentes/perfil/InvitarASubirSalidas';
import { PersonasQueBloqueaste } from '@/componentes/perfil/PersonasQueBloqueaste';
import { LoQueQuieroHacer } from '@/componentes/perfil/LoQueQuieroHacer';
import { MisSalidas } from '@/componentes/perfil/MisSalidas';
import { HitoCelebrado } from '@/componentes/hitos/HitoCelebrado';
import { NumerosDelPerfil } from '@/componentes/perfil/NumerosDelPerfil';
import { TuCielo } from '@/componentes/cielo/TuCielo';
import { CelebracionPerfil } from '@/componentes/perfil/CelebracionPerfil';
import { TarjetaTuPerfil } from '@/componentes/perfil/TarjetaTuPerfil';
import { EditarTarjeta } from '@/componentes/feed/EditarTarjeta';
import { TarjetaPersona } from '@/componentes/feed/TarjetaPersona';
import { misBloqueadas } from '@/datos/bloqueos';
import { miCielo } from '@/datos/cielo';
import { fotosDePerfil, leerFrase } from '@/datos/feed';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { comunidadesCreadasPor, idsDeMisComunidades } from '@/datos/comunidades';
import { contarMisYoTambien, ganasQueTiro } from '@/datos/eventos';
import { lugaresDeEventos } from '@/datos/lugares';
import { salidasDe } from '@/datos/mis-salidas';
import { leerMiZona, leerNumerosDePerfil } from '@/datos/perfiles';
import { direccionPublica } from '@/datos/direccion';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { abiertasQueCreo } from '@/dominio/comunidades';
import { cuantasGanasMostrar, ganasDelPerfil, tandaDeGanas } from '@/dominio/lo-que-quiero-hacer';
import { hitoTuyo, textoParaCompartirHitoTuyo } from '@/dominio/hitos';
import { cifrasParaMostrar } from '@/dominio/numeros-perfil';
import { cuantasSalidasMostrar } from '@/dominio/salidas';
import { logrosDeArranque, perfilCompleto } from '@/dominio/perfiles';
import estilos from '@/componentes/perfil/perfil.module.css';

export const metadata: Metadata = { title: 'Tu perfil' };

type Busqueda = Promise<{ salidas?: string | string[]; ganas?: string | string[] }>;

async function Contenido({ busqueda }: { busqueda: Busqueda }) {
  const { usuario, perfil } = await exigirPerfil();
  const pedido = await busqueda;
  const [zona, comunidades, yoTambien, creadas, numeros, salidas, fotos, frase, bloqueadas, tiradas, miDireccion, cielo] = await Promise.all([
    leerMiZona(perfil.id), idsDeMisComunidades(perfil.id), contarMisYoTambien(perfil.id), comunidadesCreadasPor(perfil.id),
    leerNumerosDePerfil(perfil.id), salidasDe(perfil.id, cuantasSalidasMostrar(pedido.salidas)), fotosDePerfil(perfil.id), leerFrase(perfil.id), misBloqueadas(),
    ganasQueTiro(perfil.id), direccionPublica(`/personas/${perfil.id}`), miCielo(perfil.id),
  ]);
  const quiero = tandaDeGanas(ganasDelPerfil(tiradas, { esLaMismaPersona: true }), cuantasGanasMostrar(pedido.ganas));
  const lugares = await lugaresDeEventos(quiero.ganas);
  const fotosDeTarjeta = fotos.length > 0 ? fotos.map((f) => f.url) : usuario.foto ? [usuario.foto] : [];
  const logros = logrosDeArranque({ tieneFoto: fotosDeTarjeta.length > 0, intereses: perfil.intereses, comunidades: comunidades.size, yoTambien });
  const completo = perfilCompleto(logros);
  return (
    <div className={estilos.pila}>
      <TarjetaPersona nombre={perfil.nombre} fotos={fotosDeTarjeta} frase={frase} intereses={perfil.intereses}
        salidasVerificadas={numeros.encuentros} esMia />
      {completo ? <CelebracionPerfil perfilId={perfil.id} /> : <TarjetaTuPerfil logros={logros} />}
      <HitoCelebrado texto={hitoTuyo(numeros.encuentros)} detalle="Contando solo los que marcaste con «Ya llegué»."
        compartir={textoParaCompartirHitoTuyo(numeros.encuentros, miDireccion)} />
      <NumerosDelPerfil cifras={cifrasParaMostrar(numeros, { esLaMismaPersona: true, perfilEsEstudiante: false })} />
      <TuCielo cielo={cielo} />
      <InvitarASubirSalidas perfilId={perfil.id} salidas={salidas.salidas.length} />
      <MisSalidas salidas={salidas.salidas} hayMas={salidas.hayMas} />
      <LoQueQuieroHacer esLaMismaPersona ganas={quiero.ganas} lugares={lugares} hayMas={quiero.hayMas} rutaBase="/perfil" />
      <EditarTarjeta fotos={fotos} frase={frase} />
      <ComunidadesQueCreaste comunidades={abiertasQueCreo(creadas, perfil.id)} />
      <FormularioPerfil actual={{ nombre: perfil.nombre, rol: perfil.rol, intereses: perfil.intereses, zona }} />
      <PersonasQueBloqueaste personas={bloqueadas} />
      <Link className={estilos.borrarCuenta} href="/perfil/borrar">Borrar mi cuenta</Link>
    </div>
  );
}

export default function PaginaPerfil({ searchParams }: { searchParams: Busqueda }) {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={360} />}>
      <Contenido busqueda={searchParams} />
    </Suspense>
  );
}

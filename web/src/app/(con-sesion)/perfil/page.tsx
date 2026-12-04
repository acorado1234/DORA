/**
 * PÁGINA PERFIL: la portada que se arma sola, la tarjeta "Tu perfil" con los 4 logros de arranque
 * (desaparece al completarlos, con una celebración una sola vez), los números de lo que ha vivido
 * (solo cifras de 3 o más), "Mis salidas" (subir lo que ya hiciste), las comunidades abiertas que creó (con su marca "Creador") y el formulario precargado.
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { FormularioPerfil } from '@/componentes/formularios/FormularioPerfil';
import { ComunidadesQueCreaste } from '@/componentes/perfil/ComunidadesQueCreaste';
import { MisSalidas } from '@/componentes/perfil/MisSalidas';
import { NumerosDelPerfil } from '@/componentes/perfil/NumerosDelPerfil';
import { CelebracionPerfil } from '@/componentes/perfil/CelebracionPerfil';
import { PortadaPerfil } from '@/componentes/perfil/PortadaPerfil';
import { TarjetaTuPerfil } from '@/componentes/perfil/TarjetaTuPerfil';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { comunidadesCreadasPor, idsDeMisComunidades } from '@/datos/comunidades';
import { contarMisYoTambien } from '@/datos/eventos';
import { salidasDe } from '@/datos/mis-salidas';
import { leerMiZona, leerNumerosDePerfil } from '@/datos/perfiles';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { abiertasQueCreo } from '@/dominio/comunidades';
import { cifrasParaMostrar } from '@/dominio/numeros-perfil';
import { logrosDeArranque, perfilCompleto } from '@/dominio/perfiles';
import estilos from '@/componentes/perfil/perfil.module.css';

export const metadata: Metadata = { title: 'Tu perfil' };

async function Contenido() {
  const { usuario, perfil } = await exigirPerfil();
  const [zona, comunidades, yoTambien, creadas, numeros, salidas] = await Promise.all([
    leerMiZona(perfil.id), idsDeMisComunidades(perfil.id), contarMisYoTambien(perfil.id), comunidadesCreadasPor(perfil.id),
    leerNumerosDePerfil(perfil.id), salidasDe(perfil.id),
  ]);
  const logros = logrosDeArranque({ tieneFoto: Boolean(usuario.foto), intereses: perfil.intereses, comunidades: comunidades.size, yoTambien });
  const completo = perfilCompleto(logros);
  return (
    <div className={estilos.pila}>
      <PortadaPerfil nombre={perfil.nombre} foto={usuario.foto} intereses={perfil.intereses} />
      {completo ? <CelebracionPerfil perfilId={perfil.id} /> : <TarjetaTuPerfil logros={logros} />}
      <NumerosDelPerfil cifras={cifrasParaMostrar(numeros, { esLaMismaPersona: true, perfilEsEstudiante: false })} />
      <MisSalidas salidas={salidas} />
      <ComunidadesQueCreaste comunidades={abiertasQueCreo(creadas, perfil.id)} />
      <FormularioPerfil actual={{ nombre: perfil.nombre, rol: perfil.rol, intereses: perfil.intereses, zona }} />
    </div>
  );
}

export default function PaginaPerfil() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={360} />}>
      <Contenido />
    </Suspense>
  );
}

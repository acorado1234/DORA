'use client';
/**
 * EDITAR TU TARJETA: tus fotos (hasta 6; la primera es la que se ve primero) y tu frase.
 * Cada foto se vuelve a dibujar en el teléfono antes de subir (sin EXIF ni GPS) y sube de a una.
 * Las ve gente 18+ con sesión; nunca alguien sin cuenta.
 */
import { useActionState, useState, type ChangeEvent } from 'react';
import { guardarFraseAccion, quitarFotoDePerfilAccion, subirFotoDePerfilAccion, type EstadoFrase } from '@/app/feed/acciones';
import { prepararFotoParaSubir } from '@/componentes/ui/prepararFoto';
import type { FotoDePerfil } from '@/datos/feed';
import { FOTOS_DE_PERFIL, FRASE_MAX } from '@/dominio/feed';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './feed.module.css';

const SIN_CAMBIO: EstadoFrase = {};

export function EditarTarjeta({ fotos, frase }: { fotos: FotoDePerfil[]; frase: string | null }) {
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [estadoFrase, guardar, guardando] = useActionState(guardarFraseAccion, SIN_CAMBIO);
  const quedan = FOTOS_DE_PERFIL - fotos.length;

  async function alElegir(e: ChangeEvent<HTMLInputElement>) {
    const archivos = [...(e.target.files ?? [])].slice(0, quedan);
    e.target.value = '';
    if (archivos.length === 0) return;
    setError(null);
    setSubiendo(true);
    let fallidas = 0;
    for (const [i, archivo] of archivos.entries()) {
      const foto = await prepararFotoParaSubir(archivo).catch(() => null);
      if (!foto) { fallidas++; continue; }
      const datos = new FormData();
      datos.set('orden', String(fotos.length + i));
      datos.set('foto', foto, 'foto.jpg');
      if ((await subirFotoDePerfilAccion(datos)).error) fallidas++;
    }
    setSubiendo(false);
    if (fallidas > 0) setError(fallidas === 1 ? 'Una foto no se pudo subir.' : `${fallidas} fotos no se pudieron subir.`);
  }

  return (
    <section className={ui.tarjeta} aria-labelledby="titulo-tarjeta">
      <h2 className={ui.titulo} id="titulo-tarjeta">Tus fotos y tu frase</h2>
      <p className={ui.nota}>Lo primero que ve la gente de DORA. Hasta {FOTOS_DE_PERFIL} fotos; la primera va adelante.</p>
      {fotos.length > 0 && (
        <ul className={estilos.fotosPropias} aria-label="Tus fotos">
          {fotos.map((f, i) => (
            <li key={f.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.url} alt={`Tu foto ${i + 1}`} />
              <form action={quitarFotoDePerfilAccion}>
                <input type="hidden" name="fotoId" value={f.id} />
                <button type="submit" className={estilos.quitar} aria-label={`Quitar tu foto ${i + 1}`}>×</button>
              </form>
            </li>
          ))}
        </ul>
      )}
      {quedan > 0 && (
        <label className={`${ui.boton} ${ui.suave} ${ui.bloque} ${ui.botonArchivo}`} aria-disabled={subiendo}>
          {subiendo ? 'Subiendo…' : fotos.length === 0 ? 'Agregar fotos' : 'Agregar otra foto'}
          <input type="file" accept="image/*" multiple className={ui.archivoOculto} onChange={alElegir} disabled={subiendo} />
        </label>
      )}
      {error && <p className={ui.error} role="alert">{error}</p>}
      <form action={guardar} className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="frase">Tu frase (opcional)</label>
        <input id="frase" name="frase" className={ui.entrada} maxLength={FRASE_MAX} defaultValue={frase ?? ''}
          placeholder="Me late armar planes nuevos. Ajedrez los domingos." />
        <button type="submit" className={`${ui.boton} ${ui.suave} ${ui.bloque}`} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar frase'}</button>
        {estadoFrase.guardada && <p className={ui.exito} role="status">Listo, tu frase ya se ve.</p>}
        {estadoFrase.error && <p className={ui.error} role="alert">{estadoFrase.error}</p>}
      </form>
    </section>
  );
}

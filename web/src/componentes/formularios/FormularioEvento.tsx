'use client';
/**
 * FORMULARIO NUEVO ENCUENTRO: qué, cuándo, dónde y desde cuántos se hace.
 * Las reglas de fuego se explican en el momento, no como prohibiciones:
 * el mínimo arranca en MINIMO_EVENTO (la base lo baja según riesgo), el presencial va en un lugar público (se busca en el mapa) y el primero se revisa.
 * Para repetir unas ganas, arranca lleno con `inicial`. Desde "Hay mesa", `hueco` viaja escondido y al publicar la mesa queda tomada.
 * Desde "¿Qué día les queda?" → "Armarlas", `votacion` viaja escondida y al publicar las ganas quedan atadas a ella.
 * Sin día fijo, "¿No sabés el día? Preguntá" lleva a proponer 2 o 3 horarios (¿Qué día les queda?).
 * Con `horasDora` (las de tu zona), el día y la hora se eligen con un toque; "Otra hora" abre el selector de siempre.
 * En persona, la duración se elige con 3 chips y nace en "Un rato (1 h)": con desconocidos se empieza corto.
 * Con `plantillaDePromo` (solo 18+ en una comunidad abierta), "¿Reencuentro de promo?" arma el nombre y deja "En persona".
 */
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { AvisoContacto } from './AvisoContacto';
import { Fallo, GrupoDeOpciones, useCampos } from './campos';
import { PlantillaDePromo } from './PlantillaDePromo';
import { BuscadorLugar } from '@/componentes/lugares/BuscadorLugar';
import { crearEventoAccion, sumarmeAParecidaAccion, type EstadoCrearEvento } from '@/app/(con-sesion)/eventos/acciones';
import type { Lugar } from '@/datos/lugares';
import { DURACIONES_DE_RATO, duracionPorDefecto, nombreDeChip } from '@/dominio/duracion';
import { opcionesDeCosto, PREGUNTA_COSTO } from '@/dominio/costo';
import { HACE_FALTA_MAX } from '@/dominio/hace-falta';
import { NOTA_HORAS_DORA, OTRA_HORA, type BotonDeHoraDora } from '@/dominio/horas-dora';
import {
  DESCRIPCION_EVENTO_MAX, DURACIONES, faltanEnNumero, PUNTO_ENCUENTRO_MAX, type DatosEvento, HORAS_DECISION_PRESENCIAL, HORAS_DECISION_VIRTUAL, MINIMO_EVENTO, PROPOSITO_MAX, TITULO_EVENTO_MAX,
} from '@/dominio/eventos';
import ui from '@/componentes/ui/ui.module.css';
import estilos from '@/componentes/eventos/eventos.module.css';

const INICIAL: EstadoCrearEvento = { errores: {} };

export function FormularioEvento({ slug, comunidad, lugares, pideProposito, inicial, vieneDe, hueco, votacion, preguntarDia, plantillaDePromo, horasDora = [] }: {
  slug: string; comunidad: string; lugares: Lugar[]; pideProposito: boolean;
  /** Para repetir unas ganas: el formulario arranca lleno (editable). */
  inicial?: Partial<DatosEvento>;
  /** Las ganas de las que vienen estas: a quienes dijeron "Yo también" les llega "Otra vez". */
  vieneDe?: string;
  /** La mesa de "Hay mesa" que estas ganas toman al publicarse. */
  hueco?: string;
  votacion?: string;
  /** "¿No sabés el día? Preguntá": lleva a proponer 2 o 3 horarios (solo comunidades abiertas y 18+). */
  preguntarDia?: boolean;
  /** "¿Reencuentro de promo?": solo si puedeUsarPlantillaDePromo (18+ y comunidad abierta). */
  plantillaDePromo?: boolean;
  /** Las horas de DORA de tu zona, con su próxima fecha: botones grandes en el paso de fecha. */
  horasDora?: BotonDeHoraDora[];
}) {
  const [{ errores, datos: enviados, lugarDelMapa, general, parecidas }, accion, creando] = useActionState(crearEventoAccion, INICIAL);
  const { idDe, idDelFallo, campo } = useCampos(errores);
  const falloDelDia = errores.fecha ? idDelFallo('fecha') : undefined;
  const falloDeCuantos = errores.minimo || errores.maximo ? idDelFallo('minimo') : undefined;
  const datos = enviados ?? inicial;
  const [titulo, setTitulo] = useState(datos?.titulo ?? '');
  const [descripcion, setDescripcion] = useState(datos?.descripcion ?? '');
  const [modalidad, setModalidad] = useState(datos?.modalidad || 'presencial');
  const presencial = modalidad === 'presencial';
  const [duracion, setDuracion] = useState(datos?.duracionMin ?? String(duracionPorDefecto(presencial ? 'presencial' : 'virtual', true)));
  const [duracionElegida, setDuracionElegida] = useState(!!datos?.duracionMin);
  const [fecha, setFecha] = useState(datos?.fecha ?? '');
  const [hora, setHora] = useState(datos?.hora ?? '');
  const [otraHora, setOtraHora] = useState(horasDora.length === 0 || !!datos?.fecha);
  const elegida = horasDora.find((h) => h.fecha === fecha && h.hora === hora);

  function elegirHoraDora(h: BotonDeHoraDora) {
    setFecha(h.fecha);
    setHora(h.hora);
  }

  /** Mientras nadie elija cuánto dura, la duración sigue a la modalidad (en persona, 1 h; virtual, 2 h). */
  function cambiarModalidad(nueva: 'presencial' | 'virtual') {
    setModalidad(nueva);
    if (!duracionElegida) setDuracion(String(duracionPorDefecto(nueva, true)));
  }
  /** El reencuentro de promo es en persona: el título armado entra y la modalidad pasa a presencial. */
  function usarTituloDePromo(armado: string) {
    setTitulo(armado);
    cambiarModalidad('presencial');
  }
  function elegirDuracion(minutos: string) {
    setDuracion(minutos);
    setDuracionElegida(true);
  }

  return (
    <form action={accion} className={ui.tarjeta} noValidate>
      <input type="hidden" name="slug" value={slug} />
      {vieneDe && <input type="hidden" name="vieneDe" value={vieneDe} />}
      {hueco && <input type="hidden" name="hueco" value={hueco} />}
      {votacion && <input type="hidden" name="votacion" value={votacion} />}
      <div>
        <p className={ui.eyebrow}>Tengo ganas de… · {comunidad}</p>
        <h1 className={ui.tituloGrande} style={{ marginTop: 6 }}>¿Qué te gustaría hacer?</h1>
        <p className={ui.nota} style={{ marginTop: 4 }}>Se arma si llegan a su mínimo. Si no, se apaga sola y nadie queda colgado.</p>
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor={idDe('titulo')}>Nombre</label>
        <input className={ui.entrada} {...campo('titulo')} maxLength={TITULO_EVENTO_MAX} placeholder="Ej. Práctica de guitarra"
          value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        <Fallo id={idDelFallo('titulo')} texto={errores.titulo} />
      </div>
      {plantillaDePromo && <PlantillaDePromo alUsar={usarTituloDePromo} />}

      <GrupoDeOpciones titulo="¿Dónde?" error={errores.modalidad}>
        <div className={estilos.opciones}>
          <label className={estilos.opcion}>
            <input type="radio" name="modalidad" value="presencial" checked={presencial} onChange={() => cambiarModalidad('presencial')} />
            <b>En persona</b><span>En un lugar público</span>
          </label>
          <label className={estilos.opcion}>
            <input type="radio" name="modalidad" value="virtual" checked={!presencial} onChange={() => cambiarModalidad('virtual')} />
            <b>Virtual</b><span>Con un enlace</span>
          </label>
        </div>
      </GrupoDeOpciones>

      {presencial ? (
        <>
          <div className={ui.campo}>
            <label className={ui.etiqueta} htmlFor={idDe('lugarId')}>Lugar</label>
            <BuscadorLugar id={idDe('lugarId')} catalogo={lugares} inicialId={datos?.lugarId} inicialDelMapa={lugarDelMapa}
              idDelFallo={errores.lugarId && idDelFallo('lugarId')} />
            <Fallo id={idDelFallo('lugarId')} texto={errores.lugarId} />
          </div>
          <div className={ui.campo}>
            <label className={ui.etiqueta} htmlFor={idDe('puntoEncuentro')}>Punto de encuentro (opcional)</label>
            <input className={ui.entrada} {...campo('puntoEncuentro')} maxLength={PUNTO_ENCUENTRO_MAX}
              placeholder="Ej. En la entrada, mesa con el tablero amarillo" defaultValue={datos?.puntoEncuentro} />
            <p className={ui.nota}>Solo lo ven quienes se suman.</p>
            <Fallo id={idDelFallo('puntoEncuentro')} texto={errores.puntoEncuentro} />
          </div>
          {pideProposito && (
            <div className={ui.campo}>
              <label className={ui.etiqueta} htmlFor={idDe('proposito')}>¿Por qué y para quién es?</label>
              <textarea className={ui.entrada} {...campo('proposito')} rows={2} maxLength={PROPOSITO_MAX}
                placeholder="Ej. Practicar en grupo, para quienes están empezando." defaultValue={datos?.proposito} />
              <p className={ui.nota}>Es tu primer encuentro en persona: una persona de DORA lo revisa antes de publicarlo. Así cuidamos a todos.</p>
              <Fallo id={idDelFallo('proposito')} texto={errores.proposito} />
            </div>
          )}
        </>
      ) : (
        <div className={ui.campo}>
          <label className={ui.etiqueta} htmlFor={idDe('enlace')}>Enlace de la reunión (opcional)</label>
          <input className={ui.entrada} {...campo('enlace')} inputMode="url" placeholder="meet.google.com/…" defaultValue={datos?.enlace} />
          <p className={ui.nota}>Solo lo ven quienes dicen «Yo también», cuando se arma.</p>
          <Fallo id={idDelFallo('enlace')} texto={errores.enlace} />
        </div>
      )}

      {horasDora.length > 0 && (
        <GrupoDeOpciones titulo="¿Cuándo?" nota={NOTA_HORAS_DORA}>
          <div className={estilos.horasDora}>
            {horasDora.map((h) => (
              <button key={`${h.fecha} ${h.hora}`} type="button" className={estilos.horaDora} aria-pressed={elegida === h} onClick={() => elegirHoraDora(h)}>
                {h.texto}
              </button>
            ))}
            {!otraHora && (
              <button type="button" className={estilos.horaDora} onClick={() => setOtraHora(true)}>{OTRA_HORA}</button>
            )}
          </div>
        </GrupoDeOpciones>
      )}
      <div hidden={!otraHora && !errores.fecha}>
      <div className={ui.dos}>
        <div className={ui.campo}>
          <label className={ui.etiqueta} htmlFor="fecha">Día</label>
          <input className={ui.entrada} id="fecha" name="fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)}
            aria-invalid={!!errores.fecha} aria-describedby={falloDelDia} />
        </div>
        <div className={ui.campo}>
          <label className={ui.etiqueta} htmlFor="hora">Hora</label>
          <input className={ui.entrada} id="hora" name="hora" type="time" value={hora} onChange={(e) => setHora(e.target.value)} aria-describedby={falloDelDia} />
        </div>
      </div>
      </div>
      <Fallo id={falloDelDia} texto={errores.fecha} />
      <p className={ui.nota}>
        {presencial
          ? `${HORAS_DECISION_PRESENCIAL} h antes se decide: si llegaron al mínimo, se arma, y se pueden sumar más hasta 1 h antes.`
          : `${HORAS_DECISION_VIRTUAL} h antes se decide si se arma.`}
      </p>
      {preguntarDia && <Link className={estilos.preguntarDia} href={`/comunidades/${slug}/que-dia`}>¿No sabés el día? Preguntá</Link>}

      {presencial ? (
        <GrupoDeOpciones titulo="¿Cuánto rato?" nota="Con gente nueva, empezar corto ayuda. Si gusta, se quedan más." error={errores.duracionMin}>
          <div className={estilos.opcionesRato}>
            {DURACIONES_DE_RATO.map((d) => (
              <label key={d.clave} className={estilos.opcion}>
                <input type="radio" name="duracionMin" value={d.minutos} checked={duracion === String(d.minutos)}
                  onChange={() => elegirDuracion(String(d.minutos))} aria-label={d.nombre} />
                <b>{nombreDeChip(d.nombre)}</b>
              </label>
            ))}
          </div>
        </GrupoDeOpciones>
      ) : (
        <div className={ui.campo}>
          <label className={ui.etiqueta} htmlFor={idDe('duracionMin')}>Dura</label>
          <select className={ui.entrada} {...campo('duracionMin')} value={duracion} onChange={(e) => elegirDuracion(e.target.value)}>
            {DURACIONES.map((d) => <option key={d.minutos} value={d.minutos}>{d.nombre}</option>)}
          </select>
          <Fallo id={idDelFallo('duracionMin')} texto={errores.duracionMin} />
        </div>
      )}

      {/* Sin estado: al volver de la acción, React reinicia el formulario a los valores de arranque; la key los vuelve a montar con lo enviado. */}
      <GrupoDeOpciones key={datos?.costo || 'sin-costo'} titulo={PREGUNTA_COSTO} nota="DORA no cobra nada: es para que quien se sume sepa qué esperar." error={errores.costo}>
        <div className={estilos.opcionesRato}>
          {opcionesDeCosto().map((c) => (
            <label key={c.valor} className={estilos.opcion}>
              <input type="radio" name="costo" value={c.valor} defaultChecked={datos?.costo === c.valor} aria-label={c.texto} />
              <b>{c.texto}</b>
            </label>
          ))}
        </div>
      </GrupoDeOpciones>

      <div className={ui.dos}>
        <div className={ui.campo}>
          <label className={ui.etiqueta} htmlFor={idDe('minimo')}>Se arma con</label>
          <input className={ui.entrada} {...campo('minimo')} aria-describedby={falloDeCuantos} type="number" inputMode="numeric" min={MINIMO_EVENTO}
            defaultValue={datos?.minimo ?? String(MINIMO_EVENTO)} />
        </div>
        <div className={ui.campo}>
          <label className={ui.etiqueta} htmlFor={idDe('maximo')}>Cupo (opcional)</label>
          <input className={ui.entrada} {...campo('maximo')} aria-describedby={falloDeCuantos} type="number" inputMode="numeric" min={MINIMO_EVENTO}
            placeholder="Sin límite" defaultValue={datos?.maximo} />
        </div>
      </div>
      <Fallo id={falloDeCuantos} texto={errores.minimo ?? errores.maximo} />

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor={idDe('descripcion')}>Contá qué van a hacer (opcional)</label>
        <textarea className={ui.entrada} {...campo('descripcion')} rows={3} maxLength={DESCRIPCION_EVENTO_MAX}
          placeholder="Qué llevar, a quién le sirve, cómo va a ser." value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)} style={{ resize: 'vertical' }} />
        <AvisoContacto texto={descripcion} conError={!!errores.descripcion} />
        <Fallo id={idDelFallo('descripcion')} texto={errores.descripcion} />
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor={idDe('haceFalta')}>¿Hace falta algo? (opcional)</label>
        <input className={ui.entrada} {...campo('haceFalta')} maxLength={HACE_FALTA_MAX}
          placeholder="Ej. balón" defaultValue={datos?.haceFalta} />
        <p className={ui.nota}>Alguien que va puede decir “Yo lo llevo”. Ir no cuesta nada: nadie tiene que llevar algo.</p>
        <Fallo id={idDelFallo('haceFalta')} texto={errores.haceFalta} />
      </div>

      {general && <p className={ui.error} role="alert">{general}</p>}
      {parecidas && parecidas.length > 0 ? (
        <section className={estilos.parecidas} aria-label="Ya hay unas ganas así">
          <p className={ui.titulo}>Ya hay unas ganas así</p>
          {parecidas.map((p) => (
            <div key={p.id} className={estilos.parecida}>
              <p><b>{p.titulo}</b></p>
              <p className={ui.nota}>{p.cuando} · {p.donde}. {faltanEnNumero(p.faltan)}. ¿Te sumás?</p>
              <div className={ui.dos}>
                <button type="submit" formAction={sumarmeAParecidaAccion.bind(null, p.id)} className={`${ui.boton} ${ui.primario}`}
                  aria-label={`Sumarme a ${p.titulo}`}>Sumarme</button>
                <button type="submit" name="armarIgual" value="si" className={`${ui.boton} ${ui.suave}`} disabled={creando}>Armar las mías</button>
              </div>
            </div>
          ))}
        </section>
      ) : (
        <button className={`${ui.boton} ${ui.primario} ${ui.bloque} ${estilos.publicar}`} type="submit" disabled={creando}>
          {creando ? 'Publicando…' : 'Publicar'}
        </button>
      )}
      <Link className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={`/comunidades/${slug}`}>Volver</Link>
    </form>
  );
}

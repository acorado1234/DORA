/**
 * TU CIELO (reglas, s18-1) y CIELO DE GUATEMALA (s18-2a): tus comunidades como estrellas, y el país por departamento. El brillo sale de cuántas personas
 * llegaron (con «Ya llegué» verificado) esta semana; las líneas unen comunidades con 2 o más
 * personas en común. Solo conteos: nunca quiénes, nunca rankings entre personas.
 * Función pura: no sabe de pantallas ni de base de datos.
 */

/** Desde cuántas personas en común se dibuja una línea entre dos comunidades. */
export const EN_COMUN_MIN_PARA_LINEA = 2;
/** Desde cuántas llegadas en la semana una estrella brilla entera. */
export const LLEGADAS_PARA_BRILLO_ENTERO = 5;

export type Brillo = 'tenue' | 'media' | 'viva';

export type ComunidadDelCielo = { id: string; nombre: string; llegaronEstaSemana: number };
export type LazoDelCielo = { a: string; b: string; enComun: number };

export type Estrella = { id: string; nombre: string; brillo: Brillo; x: number; y: number };
export type Linea = { desde: string; hasta: string };
export type Cielo = { titulo: string; estrellas: Estrella[]; lineas: Linea[]; pocas: boolean };

/** 0 llegadas = tenue; de 1 a 4 = media; 5 o más = viva. */
export function brilloDe(llegaron: number): Brillo {
  if (llegaron <= 0) return 'tenue';
  return llegaron >= LLEGADAS_PARA_BRILLO_ENTERO ? 'viva' : 'media';
}

/** Con 0 o 1 comunidad el cielo apenas empieza: "Tus primeras estrellas". */
export function tituloDelCielo(cuantas: number): string {
  return cuantas <= 1 ? 'Tus primeras estrellas' : 'Tu cielo';
}

/** Dónde va cada estrella (0 a 100), en una espiral suave que no depende del azar: el mismo cielo cada vez. */
export function posicionDeEstrella(indice: number, total: number): { x: number; y: number } {
  if (total <= 1) return { x: 50, y: 50 };
  const angulo = indice * 2.39996; // ángulo de oro: reparte sin amontonar
  const radio = 14 + 30 * Math.sqrt((indice + 0.5) / total);
  const redondear = (n: number) => Math.round(n * 10) / 10;
  return { x: redondear(50 + radio * Math.cos(angulo)), y: redondear(50 + radio * Math.sin(angulo)) };
}

function porNombre(x: ComunidadDelCielo, y: ComunidadDelCielo): number {
  return x.nombre.localeCompare(y.nombre, 'es') || x.id.localeCompare(y.id);
}

/** Solo las líneas entre estrellas de este cielo, con el mínimo en común, una vez por par. */
function lineasDelCielo(lazos: LazoDelCielo[], ids: Set<string>): Linea[] {
  const vistas = new Set<string>();
  const lineas: Linea[] = [];
  for (const lazo of lazos) {
    const [desde, hasta] = [lazo.a, lazo.b].sort();
    const clave = `${desde}|${hasta}`;
    if (desde === hasta || lazo.enComun < EN_COMUN_MIN_PARA_LINEA || !ids.has(desde) || !ids.has(hasta) || vistas.has(clave)) continue;
    vistas.add(clave);
    lineas.push({ desde, hasta });
  }
  return lineas;
}

/** Arma tu cielo: estrellas ordenadas por nombre (no por brillo: no es un ranking) y sus líneas. */
export function armarCielo(comunidades: ComunidadDelCielo[], lazos: LazoDelCielo[]): Cielo {
  const ordenadas = [...comunidades].sort(porNombre);
  const estrellas = ordenadas.map((c, i) => ({
    id: c.id, nombre: c.nombre, brillo: brilloDe(c.llegaronEstaSemana), ...posicionDeEstrella(i, ordenadas.length),
  }));
  return {
    titulo: tituloDelCielo(estrellas.length),
    estrellas,
    lineas: lineasDelCielo(lazos, new Set(estrellas.map((e) => e.id))),
    pocas: estrellas.length <= 1,
  };
}

/** Lo que dice cada estrella junto a su nombre: sin cifras, para no comparar comunidades. */
export function textoDelBrillo(brillo: Brillo): string {
  if (brillo === 'viva') return 'brilla esta semana';
  return brillo === 'media' ? 'se movió esta semana' : 'tranquila esta semana';
}

/** La nota bajo el cielo: con pocas estrellas invita a sumar otra; con más, explica qué es la luz. */
export function notaDelCielo(pocas: boolean): string {
  return pocas
    ? 'Cada comunidad a la que te unís es una estrella nueva.'
    : 'Brillan con cada encuentro de la semana. Las líneas unen comunidades con gente en común.';
}

/** Un departamento en el cielo de Guatemala: solo cantidades de la semana (la base ya esconde los de menos de 5). */
export type DepartamentoDelCielo = { departamento: string; comunidades: number; personas: number };

/** La frase de arriba del cielo de Guatemala. Con null (menos de 5 en todo el país), nunca un 0: "las primeras estrellas". */
export function textoDelCieloDeGuatemala(total: number | null): string {
  if (total === null || total < 5) return 'Las primeras estrellas de Guatemala';
  return `Esta semana se movieron ${total.toLocaleString('es-GT')} personas en Guatemala`;
}

/** Departamentos por nombre, no por cifra: el cielo no es un ranking. No cambia la lista que recibe. */
export function ordenarDepartamentos(departamentos: DepartamentoDelCielo[]): DepartamentoDelCielo[] {
  return [...departamentos].sort((x, y) => x.departamento.localeCompare(y.departamento, 'es'));
}

/** Una estrella del cielo de Guatemala: un departamento, su cifra ya dicha en palabras y su lugar en el cielo. */
export type EstrellaDeDepartamento = DepartamentoDelCielo & { texto: string; x: number; y: number };

/** "1 persona" o "N personas", con separador de miles de Guatemala. */
export function textoDePersonas(personas: number): string {
  return personas === 1 ? '1 persona' : `${personas.toLocaleString('es-GT')} personas`;
}

/** Arma las estrellas del cielo de Guatemala: por nombre (no por cifra) y con la misma espiral fija que Tu cielo. */
export function estrellasDeGuatemala(departamentos: DepartamentoDelCielo[]): EstrellaDeDepartamento[] {
  const ordenados = ordenarDepartamentos(departamentos);
  return ordenados.map((d, i) => ({ ...d, texto: textoDePersonas(d.personas), ...posicionDeEstrella(i, ordenados.length) }));
}

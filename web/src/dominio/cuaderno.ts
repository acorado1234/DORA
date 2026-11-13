/**
 * CUADERNO DE LA BETA: el camino de una persona nueva en 7 pasos, con cuántas llegaron a cada uno
 * y qué parte del paso anterior siguió. Solo cantidades de todo DORA, nunca de alguien. Para que
 * nadie se pueda reconocer, de 1 a 2 se dice "pocas" y ese paso no lleva porcentaje.
 */

export type ConteosCuaderno = {
  conCuenta: number; conPerfil: number; enGanas: number; enGanasArmadas: number;
  llegaron: number; contestaron: number; volvieron: number;
};

export type PasoCuaderno = {
  nombre: string;
  cifra: string;
  /** Qué parte del paso anterior llegó a este (0 a 100), o null si no se puede decir. */
  porcentaje: number | null;
  /** El paso donde más gente se queda. */
  masBajo: boolean;
};

/** Debajo de esta cantidad (y arriba de 0) no se dice el número exacto. */
export const MINIMO_PARA_CONTAR = 3;

const PASOS: { clave: keyof ConteosCuaderno; nombre: string }[] = [
  { clave: 'conCuenta', nombre: 'Crearon su cuenta' },
  { clave: 'conPerfil', nombre: 'Terminaron su perfil' },
  { clave: 'enGanas', nombre: 'Se sumaron a unas ganas o tiraron las suyas' },
  { clave: 'enGanasArmadas', nombre: 'Estuvieron en unas ganas que se armaron' },
  { clave: 'llegaron', nombre: 'Marcaron «Ya llegué»' },
  { clave: 'contestaron', nombre: 'Contestaron «¿Todo bien?»' },
  { clave: 'volvieron', nombre: 'Fueron a 2 encuentros o más' },
];

const sonPocas = (n: number) => n > 0 && n < MINIMO_PARA_CONTAR;

/** La cifra que se muestra: el número, o "pocas" si es 1 o 2. */
export function cifraDelCuaderno(n: number): string {
  return sonPocas(n) ? 'pocas' : String(n);
}

function porcentajeSobre(anterior: number | undefined, actual: number): number | null {
  if (anterior === undefined || anterior === 0) return null;
  if (sonPocas(anterior) || sonPocas(actual)) return null;
  return Math.round((actual / anterior) * 100);
}

/** Los 7 pasos con su cifra, su porcentaje sobre el anterior y el más bajo marcado. */
export function pasosDelCuaderno(conteos: ConteosCuaderno): PasoCuaderno[] {
  const pasos = PASOS.map(({ clave, nombre }, i) => ({
    nombre,
    cifra: cifraDelCuaderno(conteos[clave]),
    porcentaje: porcentajeSobre(i === 0 ? undefined : conteos[PASOS[i - 1].clave], conteos[clave]),
    masBajo: false,
  }));
  const conPorcentaje = pasos.filter((p) => p.porcentaje !== null);
  if (conPorcentaje.length === 0) return pasos;
  const minimo = Math.min(...conPorcentaje.map((p) => p.porcentaje!));
  const masBajo = conPorcentaje.find((p) => p.porcentaje === minimo)!;
  masBajo.masBajo = true;
  return pasos;
}

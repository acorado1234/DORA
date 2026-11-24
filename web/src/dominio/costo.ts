/**
 * ¿CUÁNTO GASTO? (reglas): quien arma unas ganas dice cuánto se gasta más o menos, y se ve antes del "Yo también".
 * DORA no cobra ni procesa pagos: solo informa. Tres opciones fijas; ninguna se asume (hay que elegir).
 * Las ganas viejas no tienen costo (null) y simplemente no muestran la línea.
 * Nunca se usa la palabra "seña" cerca del costo: la seña es la señal para reconocerse, no dinero.
 */

export const COSTOS = ['gratis', 'poco', 'medio'] as const;
export type Costo = (typeof COSTOS)[number];

export const PREGUNTA_COSTO = 'Cuánto gastás aprox.';
export const FALTA_COSTO = 'Elegí cuánto se gasta más o menos.';

const TEXTOS_COSTO: Record<Costo, string> = {
  gratis: 'Gratis',
  poco: 'Poco · hasta Q50',
  medio: 'Medio · Q50 a Q150',
};

/** true solo si el valor es una de las 3 opciones. */
export function esCostoValido(valor: unknown): valor is Costo {
  return typeof valor === 'string' && (COSTOS as readonly string[]).includes(valor);
}

/** La línea chica para la tarjeta y el detalle. null si no hay costo (ganas viejas) o el valor no es válido. */
export function textoDelCosto(costo: string | null | undefined): string | null {
  return esCostoValido(costo) ? TEXTOS_COSTO[costo] : null;
}

/** Los 3 chips al armar unas ganas, en orden, ninguno elegido de entrada. */
export function opcionesDeCosto(): { valor: Costo; texto: string }[] {
  return COSTOS.map((valor) => ({ valor, texto: TEXTOS_COSTO[valor] }));
}

/** Lo que dice el formulario si falta elegir (o llegó algo raro). null si está bien. */
export function errorDelCosto(valor: unknown): string | null {
  return esCostoValido(valor) ? null : FALTA_COSTO;
}

/** La frase para la descripción de "Guardar en mi calendario". null si no hay costo. */
export function costoParaCalendario(costo: string | null | undefined): string | null {
  const texto = textoDelCosto(costo);
  return texto ? `${PREGUNTA_COSTO}: ${texto}` : null;
}

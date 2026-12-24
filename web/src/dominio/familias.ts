/**
 * CÓMO CUIDA DORA (/familias): lo que leen una mamá, un papá o el contacto de confianza
 * que recibió "Avisar a alguien de confianza". Solo frases de reglas que ya están hechas
 * (docs/SEGURIDAD.md, sección Estado); cada una dice de qué regla sale.
 * Si una regla cambia, se cambia aquí y en SEGURIDAD.md en el mismo PR.
 */
import { MINIMO_DESCONOCIDOS } from './minimos';
import { LINEA_PARA_FAMILIAS } from './revision-por-reporte';

export const RUTA_FAMILIAS = '/familias';

export type FraseQueCuida = { titulo: string; detalle: string; regla: string };

export const FRASES_QUE_CUIDAN: readonly FraseQueCuida[] = [
  {
    titulo: 'Siempre en lugares públicos',
    detalle: 'Un encuentro en persona solo se hace en un lugar del catálogo de DORA: público, con gente y con encargado.',
    regla: 'Catálogo de lugares: un presencial exige un lugar activo',
  },
  {
    titulo: `Con desconocidos, nunca menos de ${MINIMO_DESCONOCIDOS}`,
    detalle: `Nadie se queda a solas: si en persona no llegan a ${MINIMO_DESCONOCIDOS}, el encuentro no se hace.`,
    regla: 'Mínimos según el riesgo (dominio/minimos.ts y la base)',
  },
  {
    titulo: 'Nadie ve tu número',
    detalle: 'No hay mensajes privados. Los teléfonos quedan ocultos y no se pasan enlaces a chats ni grupos.',
    regla: 'Sin mensajes privados · Aquí nadie ve tu número',
  },
  {
    titulo: 'Una persona revisa el primer encuentro',
    detalle: `El primer encuentro en persona de cada organizador lo revisa una persona de DORA antes de que alguien se pueda sumar. ${LINEA_PARA_FAMILIAS}`,
    regla: 'Revisión del primer presencial',
  },
  {
    titulo: 'Solo mayores de 18',
    detalle: 'Hoy DORA es solo para personas de 18 años o más.',
    regla: 'Solo 18+',
  },
];

export type PasoDeEncuentro = { titulo: string; detalle: string };

export const PASOS_DE_UN_ENCUENTRO: readonly PasoDeEncuentro[] = [
  { titulo: 'Ya llegué', detalle: 'Al llegar, cada quien lo marca y el grupo ve quién ya está. La ubicación nunca sale del teléfono.' },
  { titulo: '¿Ya estás en casa?', detalle: 'Al terminar, DORA pregunta si ya está en casa y le ayuda a avisarte por WhatsApp.' },
  { titulo: '¿Todo bien?', detalle: 'Después, cada quien cuenta cómo le fue. Si algo no estuvo bien, lo revisa una persona de DORA.' },
];

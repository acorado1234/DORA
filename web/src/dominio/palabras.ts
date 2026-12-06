/**
 * PALABRAS: cómo habla DORA (docs/VISION.md y CLAUDE.md). Sin lema, de vos y nunca de usted ni de tú,
 * lo que se arma son "ganas" o un "encuentro", no un "evento", y ninguna persona tiene "seguidores"
 * (desde el 5 dic solo los tienen las comunidades: la comunidad es el feed; la persona, una tarjeta).
 * La prueba de textos recorre web/src/ con estas reglas y falla si algo se cuela en lo que ve la persona.
 */
export type PalabraQueNoVa = { patron: RegExp; motivo: string };

const NO_ES_LETRA_ANTES = '(?<![\\p{L}_/.])';
const NO_ES_LETRA_DESPUES = '(?![\\p{L}_(:./])';

function palabra(cuales: string): RegExp {
  return new RegExp(`${NO_ES_LETRA_ANTES}(?:${cuales})${NO_ES_LETRA_DESPUES}`, 'iu');
}

export const PALABRAS_QUE_NO_VAN: PalabraQueNoVa[] = [
  { patron: /libera tu potencial/iu, motivo: 'DORA no lleva lema.' },
  { patron: palabra('usted'), motivo: 'En DORA se habla de vos.' },
  { patron: palabra('tú|puedes|tienes|quieres|eres|sabes|necesitas'), motivo: 'Va con voseo: vos, podés, tenés, querés.' },
  { patron: palabra('eventos?'), motivo: 'Lo que se arma son "ganas" o un "encuentro".' },
  { patron: /(?<![\p{L}_])(?:tenés|tiene|tus|mis|followers?)(?:\s+[\d.,k ]+)?\s*seguidor|(?<![\p{L}_])followers?(?![\p{L}_])/iu, motivo: 'Las personas no tienen seguidores: solo las comunidades.' },
  { patron: /\b(?:empieza|nace)\b[^.]{0,30}?\b(?:con|a)\s+\d/iu, motivo: 'Cuántos hacen falta sale de NACE o de los mínimos, nunca de un número escrito a mano.' },
];

/** Qué reglas rompe un texto (vacío si está bien). */
export function palabrasQueNoVan(texto: string): string[] {
  return PALABRAS_QUE_NO_VAN.filter(({ patron }) => patron.test(texto)).map(({ motivo }) => motivo);
}

function sinComentarios(codigo: string): string {
  return codigo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

function sinValoresIncrustados(texto: string): string {
  return texto.replace(/\$\{[^}]*\}/g, ' ');
}

const LITERAL_O_TEXTO_JSX = /'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`|>([^<>{}\n]*\p{L}[^<>{}\n]*)</gu;

/**
 * Los textos de un archivo que puede llegar a ver una persona: frases entre comillas (con al menos
 * un espacio, para no confundir nombres de tablas o rutas) y el texto suelto entre etiquetas JSX.
 */
export function textosVisibles(codigo: string): string[] {
  const textos: string[] = [];
  for (const [, simple, doble, invertida, jsx] of sinComentarios(codigo).matchAll(LITERAL_O_TEXTO_JSX)) {
    const literal = simple ?? doble ?? invertida;
    const crudo = sinValoresIncrustados(literal ?? jsx);
    if (literal !== undefined && !crudo.includes(' ')) continue;
    if (crudo.trim()) textos.push(crudo.trim());
  }
  return textos;
}

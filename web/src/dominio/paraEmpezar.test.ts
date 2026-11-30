import { describe, expect, it } from 'vitest';
import { AREAS } from './catalogos';
import { FRASES_GENERALES, FRASES_POR_INTERES, frasesPara, paraEmpezar } from './paraEmpezar';

const TODAS = [...Object.values(FRASES_POR_INTERES).flat(), ...FRASES_GENERALES];
const PIDEN_DATOS = ['foto', 'apellido', 'instagram', 'tiktok', 'facebook', 'whatsapp', 'número', 'teléfono', 'dirección', 'red social', 'redes', 'seguidores', 'edad'];

describe('Para empezar', () => {
  it('cada interés tiene 3 frases y las generales también', () => {
    for (const area of AREAS) expect(FRASES_POR_INTERES[area.id], area.id).toHaveLength(3);
    expect(Object.keys(FRASES_POR_INTERES).every((id) => AREAS.some((a) => a.id === id))).toBe(true);
    expect(FRASES_GENERALES).toHaveLength(3);
  });

  it('la misma semilla da la misma frase a todos', () => {
    const id = '4b1f0c2e-9a7d-4c1e-8f00-0a1b2c3d4e5f';
    expect(paraEmpezar('musica', id)).toBe(paraEmpezar('musica', id));
    expect(FRASES_POR_INTERES.musica).toContain(paraEmpezar('musica', id));
  });

  it('"Otra" (salto) cambia la frase y da la vuelta a la lista', () => {
    const id = 'encuentro-1';
    const primera = paraEmpezar('deporte', id);
    expect(paraEmpezar('deporte', id, 1)).not.toBe(primera);
    expect(paraEmpezar('deporte', id, 3)).toBe(primera);
    expect(paraEmpezar('deporte', id, -2)).toBe(primera);
  });

  it('un interés sin frases (o ninguno) cae a las generales', () => {
    expect(frasesPara('ajedrez')).toBe(FRASES_GENERALES);
    expect(frasesPara(null)).toBe(FRASES_GENERALES);
    expect(FRASES_GENERALES).toContain(paraEmpezar(null, 'x'));
  });

  it('ninguna frase pide fotos, nombres completos, redes ni datos personales', () => {
    for (const frase of TODAS) {
      for (const palabra of PIDEN_DATOS) expect(frase.toLowerCase(), frase).not.toContain(palabra);
      expect(frase.length, frase).toBeLessThanOrEqual(70);
    }
    expect(new Set(TODAS).size).toBe(TODAS.length);
  });
});

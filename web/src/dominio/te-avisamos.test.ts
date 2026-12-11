import { describe, expect, it } from 'vitest';
import { esDeNoche, horaEnGuatemala, quePushSeEnvia, TIPOS_QUE_LLEGAN_AL_TELEFONO } from './te-avisamos';

/** Una hora de Guatemala (UTC−6) del viernes 11 dic 2026. */
const enGuatemala = (hhmm: string) => new Date(`2026-12-11T${hhmm}:00-06:00`);
const mediodia = enGuatemala('12:00');
const adulta = { enviadosHoy: 0, esEstudiante: false };
const estudiante = { enviadosHoy: 0, esEstudiante: true };
const seArmo = { tipo: 'se_armo', esDeSuInstitucion: false };

describe('Te avisamos: qué tipos llegan al teléfono', () => {
  it('deja pasar los 3: se armó, ¿seguís yendo? y faltan pocas', () => {
    for (const tipo of TIPOS_QUE_LLEGAN_AL_TELEFONO) {
      expect(quePushSeEnvia({ tipo, esDeSuInstitucion: false }, adulta, mediodia)).toBe(true);
    }
    expect(TIPOS_QUE_LLEGAN_AL_TELEFONO).toEqual(['se_armo', 'seguis_yendo', 'faltan_2']);
  });

  it('cualquier otro tipo no sale (ni promoción ni marcas)', () => {
    for (const tipo of ['bienvenida', 'primer_recuerdo', 'aprobada', 'promocion', 'marca', '']) {
      expect(quePushSeEnvia({ tipo, esDeSuInstitucion: false }, adulta, mediodia)).toBe(false);
    }
  });
});

describe('Te avisamos: máximo 2 al día', () => {
  it('el primero y el segundo salen; el tercero no', () => {
    expect(quePushSeEnvia(seArmo, { ...adulta, enviadosHoy: 0 }, mediodia)).toBe(true);
    expect(quePushSeEnvia(seArmo, { ...adulta, enviadosHoy: 1 }, mediodia)).toBe(true);
    expect(quePushSeEnvia(seArmo, { ...adulta, enviadosHoy: 2 }, mediodia)).toBe(false);
  });
});

describe('Te avisamos: nunca de noche (hora de Guatemala)', () => {
  it('la hora sale en Guatemala aunque el reloj esté en UTC', () => {
    expect(horaEnGuatemala(new Date('2026-12-12T04:00:00Z'))).toBe(22);
  });

  it('a las 22:00 y a las 6:59 no sale; a las 7:00 y a las 21:59 sí', () => {
    expect(quePushSeEnvia(seArmo, adulta, enGuatemala('22:00'))).toBe(false);
    expect(quePushSeEnvia(seArmo, adulta, enGuatemala('06:59'))).toBe(false);
    expect(quePushSeEnvia(seArmo, adulta, enGuatemala('07:00'))).toBe(true);
    expect(quePushSeEnvia(seArmo, adulta, enGuatemala('21:59'))).toBe(true);
  });

  it('medianoche también es de noche', () => {
    expect(esDeNoche(enGuatemala('00:00'))).toBe(true);
  });
});

describe('Te avisamos: estudiantes de 13 a 17', () => {
  it('a una estudiante solo le llega lo de su institución', () => {
    expect(quePushSeEnvia({ tipo: 'se_armo', esDeSuInstitucion: false }, estudiante, mediodia)).toBe(false);
    expect(quePushSeEnvia({ tipo: 'se_armo', esDeSuInstitucion: true }, estudiante, mediodia)).toBe(true);
  });

  it('lo de su institución también respeta la noche y el máximo', () => {
    const deSuColegio = { tipo: 'seguis_yendo', esDeSuInstitucion: true };
    expect(quePushSeEnvia(deSuColegio, estudiante, enGuatemala('23:00'))).toBe(false);
    expect(quePushSeEnvia(deSuColegio, { ...estudiante, enviadosHoy: 2 }, mediodia)).toBe(false);
  });
});

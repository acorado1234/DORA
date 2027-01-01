import { describe, expect, it } from 'vitest';
import {
  esDeNoche, esSuscripcionValida, gastaElMaximo, horaEnGuatemala, queOfrecerDeAviso, quePushSeEnvia, seOcultoHoy, TIPOS_QUE_LLEGAN_AL_TELEFONO,
} from './te-avisamos';

/** Una hora de Guatemala (UTC−6) del viernes 11 dic 2026. */
const enGuatemala = (hhmm: string) => new Date(`2026-12-11T${hhmm}:00-06:00`);
const mediodia = enGuatemala('12:00');
const enDosDias = new Date('2026-12-13T12:00:00-06:00');
const adulta = { enviadosHoy: 0, esEstudiante: false };
const estudiante = { enviadosHoy: 0, esEstudiante: true };
const seArmo = { tipo: 'se_armo', esDeSuInstitucion: false, iniciaEn: enDosDias };

describe('Te avisamos: qué tipos llegan al teléfono', () => {
  it('deja pasar los 4: se armó, ¿seguís yendo?, faltan pocas y se canceló', () => {
    for (const tipo of TIPOS_QUE_LLEGAN_AL_TELEFONO) {
      expect(quePushSeEnvia({ tipo, esDeSuInstitucion: false, iniciaEn: enDosDias }, adulta, mediodia)).toBe(true);
    }
    expect(TIPOS_QUE_LLEGAN_AL_TELEFONO).toEqual(['se_armo', 'seguis_yendo', 'faltan_2', 'cancelada']);
  });

  it('cualquier otro tipo no sale (ni promoción ni marcas)', () => {
    for (const tipo of ['bienvenida', 'primer_recuerdo', 'aprobada', 'promocion', 'marca', '']) {
      expect(quePushSeEnvia({ tipo, esDeSuInstitucion: false, iniciaEn: enDosDias }, adulta, mediodia)).toBe(false);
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

describe('Te avisamos: "Se canceló" es la excepción (s60-1)', () => {
  const cancelada = (iniciaEn: string) => ({ tipo: 'cancelada', esDeSuInstitucion: false, iniciaEn: new Date(iniciaEn) });
  const manana8am = cancelada('2026-12-12T08:00:00-06:00');

  it('con el máximo del día gastado, sale igual', () => {
    expect(quePushSeEnvia(cancelada('2026-12-13T12:00:00-06:00'), { ...adulta, enviadosHoy: 2 }, mediodia)).toBe(true);
  });

  it('a las 23:00 sale si el encuentro es a las 8:00; si es en dos días, espera', () => {
    expect(quePushSeEnvia(manana8am, adulta, enGuatemala('23:00'))).toBe(true);
    expect(quePushSeEnvia(cancelada('2026-12-13T12:00:00-06:00'), adulta, enGuatemala('23:00'))).toBe(false);
  });

  it('el límite son 12 horas justas', () => {
    expect(quePushSeEnvia(cancelada('2026-12-12T10:00:00-06:00'), adulta, enGuatemala('22:00'))).toBe(true);
    expect(quePushSeEnvia(cancelada('2026-12-12T10:01:00-06:00'), adulta, enGuatemala('22:00'))).toBe(false);
  });

  it('ningún otro tipo sale de noche aunque el encuentro ya casi empiece', () => {
    expect(quePushSeEnvia({ ...manana8am, tipo: 'seguis_yendo' }, adulta, enGuatemala('23:00'))).toBe(false);
  });
});

describe('Te avisamos: estudiantes de 13 a 17', () => {
  it('a una estudiante solo le llega lo de su institución', () => {
    expect(quePushSeEnvia({ tipo: 'se_armo', esDeSuInstitucion: false, iniciaEn: enDosDias }, estudiante, mediodia)).toBe(false);
    expect(quePushSeEnvia({ tipo: 'se_armo', esDeSuInstitucion: true, iniciaEn: enDosDias }, estudiante, mediodia)).toBe(true);
  });

  it('lo de su institución también respeta la noche y el máximo', () => {
    const deSuColegio = { tipo: 'seguis_yendo', esDeSuInstitucion: true, iniciaEn: enDosDias };
    expect(quePushSeEnvia(deSuColegio, estudiante, enGuatemala('23:00'))).toBe(false);
    expect(quePushSeEnvia(deSuColegio, { ...estudiante, enviadosHoy: 2 }, mediodia)).toBe(false);
  });
});

describe('Te avisamos: qué se ofrece después de "Yo también" (s24-2)', () => {
  const android = { hayClave: true, soportaAvisos: true, esIphone: false, instalada: false, permiso: 'default', yaSuscrita: false, ocultoHoy: false } as const;

  it('en Android con la clave puesta ofrece "Avisame cuando se arme"', () => {
    expect(queOfrecerDeAviso(android)).toBe('avisar');
  });
  it('sin la clave de Adrián no ofrece nada (nadie queda esperando)', () => {
    expect(queOfrecerDeAviso({ ...android, hayClave: false })).toBeNull();
  });
  it('en iPhone sin instalar invita a instalar; instalada, ofrece el aviso', () => {
    expect(queOfrecerDeAviso({ ...android, esIphone: true })).toBe('instalar');
    expect(queOfrecerDeAviso({ ...android, esIphone: true, instalada: true })).toBe('avisar');
  });
  it('no insiste: ni con "Ahora no" hoy, ni ya suscrita, ni con el permiso negado', () => {
    expect(queOfrecerDeAviso({ ...android, ocultoHoy: true })).toBeNull();
    expect(queOfrecerDeAviso({ ...android, yaSuscrita: true })).toBeNull();
    expect(queOfrecerDeAviso({ ...android, permiso: 'denied' })).toBeNull();
  });
  it('si el navegador no sabe recibir avisos, no ofrece nada', () => {
    expect(queOfrecerDeAviso({ ...android, soportaAvisos: false })).toBeNull();
  });
});

describe('Te avisamos: "Ahora no" dura el día de Guatemala', () => {
  it('es de hoy si se tocó hoy en Guatemala, aunque en UTC ya sea otro día', () => {
    expect(seOcultoHoy(enGuatemala('08:00').toISOString(), enGuatemala('21:30'))).toBe(true);
  });
  it('mañana vuelve a ofrecerse; lo raro o vacío cuenta como "no"', () => {
    expect(seOcultoHoy(new Date('2026-12-10T12:00:00-06:00').toISOString(), mediodia)).toBe(false);
    expect(seOcultoHoy('cualquier cosa', mediodia)).toBe(false);
    expect(seOcultoHoy(null, mediodia)).toBe(false);
  });
});

describe('Te avisamos: la suscripción se revisa antes de ir a la base', () => {
  const buena = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc123', p256dh: 'BNc-x_1=', auth: 'a_B-9' };
  it('acepta una suscripción normal', () => {
    expect(esSuscripcionValida(buena)).toBe(true);
  });
  it('rechaza endpoint sin https, muy corto y llaves con caracteres raros', () => {
    expect(esSuscripcionValida({ ...buena, endpoint: 'http://fcm.googleapis.com/fcm/send/abc' })).toBe(false);
    expect(esSuscripcionValida({ ...buena, endpoint: 'https://x.y' })).toBe(false);
    expect(esSuscripcionValida({ ...buena, p256dh: 'con espacio' })).toBe(false);
    expect(esSuscripcionValida({ ...buena, auth: '' })).toBe(false);
  });
});

describe('gastaElMaximo', () => {
  it('"Se canceló" no gasta el máximo del día; los demás avisos sí', () => {
    expect(gastaElMaximo('cancelada')).toBe(false);
    for (const tipo of TIPOS_QUE_LLEGAN_AL_TELEFONO.filter((t) => t !== 'cancelada')) expect(gastaElMaximo(tipo)).toBe(true);
  });
});

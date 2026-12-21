import { describe, expect, it, vi } from 'vitest';
import { textoDeAviso } from './avisos';
import {
  esServicioDeAvisos, mandarTanda, mensajeAlTelefono, resultadoDeRespuesta, type AvisoPorMandar, type ResultadoTelefono,
} from './mandar-avisos';
import { TIPOS_QUE_LLEGAN_AL_TELEFONO } from './te-avisamos';

const MEDIODIA = new Date('2026-12-18T12:00:00-06:00');
const DE_NOCHE = new Date('2026-12-18T23:00:00-06:00');
const telefono = (n: number) => ({ endpoint: `https://fcm.googleapis.com/${n}`, p256dh: 'llave', auth: 'auth' });

function aviso(id: string, cambios: Partial<AvisoPorMandar> = {}): AvisoPorMandar {
  return {
    id, perfilId: 'ana', tipo: 'se_armo', eventoId: 'e1', titulo: 'Ajedrez', iniciaEn: new Date('2026-12-20T12:00:00-06:00'),
    esEstudiante: false, esDeSuInstitucion: false, enviadosHoy: 0, telefonos: [telefono(1)], ...cambios,
  };
}

/** Un envío de mentira que anota lo que pasó; `responde` dice qué contesta cada teléfono. */
function envioDePrueba(avisos: AvisoPorMandar[], responde: (endpoint: string) => ResultadoTelefono = () => 'llego') {
  const estados: Record<string, string> = {};
  return {
    estados,
    tomar: vi.fn<(soloUrgentes: boolean) => Promise<AvisoPorMandar[]>>(async () => avisos),
    mandar: vi.fn(async (t: { endpoint: string }) => responde(t.endpoint)),
    marcar: vi.fn(async (id: string, estado: string) => { estados[id] = estado; }),
    quitarTelefono: vi.fn(async () => {}),
  };
}

describe('Mandar avisos: qué dice', () => {
  it('es el texto de la campana y abre el encuentro, sin hablar de nadie', () => {
    for (const tipo of TIPOS_QUE_LLEGAN_AL_TELEFONO) {
      const { texto, url } = mensajeAlTelefono({ tipo, titulo: 'Ajedrez', eventoId: 'e1' });
      expect(texto).toBe(textoDeAviso(tipo, 'Ajedrez'));
      expect(texto).toBe(textoDeAviso(tipo, 'Ajedrez', 'Ana P.'));
      expect(url).toBe('/eventos/e1');
    }
  });
});

describe('Mandar avisos: una tanda', () => {
  it('de noche pide solo lo urgente; de día, todo', async () => {
    const envio = envioDePrueba([]);
    await mandarTanda(envio, DE_NOCHE);
    await mandarTanda(envio, MEDIODIA);
    expect(envio.tomar.mock.calls).toEqual([[true], [false]]);
  });

  it('de noche sale "Se canceló" de lo que es a la mañana siguiente', async () => {
    const envio = envioDePrueba([aviso('a', { tipo: 'cancelada', enviadosHoy: 2, iniciaEn: new Date('2026-12-19T08:00:00-06:00') })]);
    await mandarTanda(envio, DE_NOCHE);
    expect(envio.estados).toEqual({ a: 'enviado' });
  });

  it('"Se canceló" no le quita lugar a los otros dos del día', async () => {
    const envio = envioDePrueba([aviso('x', { tipo: 'cancelada', eventoId: 'e2' }), aviso('a'), aviso('b'), aviso('c')]);
    await mandarTanda(envio, MEDIODIA);
    expect(envio.estados).toEqual({ x: 'enviado', a: 'enviado', b: 'enviado', c: 'no_sale' });
  });

  it('el tercero del día no sale aunque los tres lleguen juntos; el de otra persona sí', async () => {
    const envio = envioDePrueba([aviso('a'), aviso('b'), aviso('c'), aviso('d', { perfilId: 'beto' })]);
    await mandarTanda(envio, MEDIODIA);
    expect(envio.estados).toEqual({ a: 'enviado', b: 'enviado', c: 'no_sale', d: 'enviado' });
    expect(envio.mandar).toHaveBeenCalledTimes(3);
  });

  it('cuenta también los que ya le salieron hoy', async () => {
    const envio = envioDePrueba([aviso('a', { enviadosHoy: 1 }), aviso('b', { enviadosHoy: 1 })]);
    await mandarTanda(envio, MEDIODIA);
    expect(envio.estados).toEqual({ a: 'enviado', b: 'no_sale' });
  });

  it('"Faltan 2" no sale ni gasta el máximo si ese encuentro ya se armó; el de otro encuentro sí sale', async () => {
    const envio = envioDePrueba([
      aviso('viejo', { tipo: 'faltan_2' }), aviso('armado'), aviso('otro', { tipo: 'faltan_2', eventoId: 'e2' }),
    ]);
    await mandarTanda(envio, MEDIODIA);
    expect(envio.estados).toEqual({ viejo: 'no_sale', armado: 'enviado', otro: 'enviado' });
  });

  it('a una estudiante no le sale lo que no es de su institución', async () => {
    const envio = envioDePrueba([aviso('a', { esEstudiante: true })]);
    await mandarTanda(envio, MEDIODIA);
    expect(envio.estados).toEqual({ a: 'no_sale' });
    expect(envio.mandar).not.toHaveBeenCalled();
  });

  it('un teléfono que ya no existe se quita; si otro lo recibió, cuenta como enviado', async () => {
    const envio = envioDePrueba([aviso('a', { telefonos: [telefono(1), telefono(2)] })], (e) => (e.endsWith('1') ? 'ya-no-existe' : 'llego'));
    await mandarTanda(envio, MEDIODIA);
    expect(envio.quitarTelefono.mock.calls).toEqual([[telefono(1).endpoint]]);
    expect(envio.estados).toEqual({ a: 'enviado' });
  });

  it('uno que falla no gasta el máximo del día ni quita el teléfono', async () => {
    let intentos = 0;
    const envio = envioDePrueba([aviso('a'), aviso('b'), aviso('c')], () => (intentos++ === 0 ? 'fallo' : 'llego'));
    await mandarTanda(envio, MEDIODIA);
    expect(envio.estados).toEqual({ a: 'fallo', b: 'enviado', c: 'enviado' });
    expect(envio.quitarTelefono).not.toHaveBeenCalled();
  });
});

describe('Mandar avisos: con quién habla el servidor', () => {
  it('404 y 410 quieren decir que ese teléfono ya no existe', () => {
    expect([201, 404, 410, 403, 500, undefined].map(resultadoDeRespuesta)).toEqual(['llego', 'ya-no-existe', 'ya-no-existe', 'fallo', 'fallo', 'fallo']);
  });

  it('solo a los servicios de avisos de los navegadores', () => {
    for (const si of ['https://fcm.googleapis.com/fcm/send/x', 'https://web.push.apple.com/x', 'https://updates.push.services.mozilla.com/x', 'https://wns2-by3p.notify.windows.com/x']) {
      expect(esServicioDeAvisos(si)).toBe(true);
    }
    for (const no of ['https://ejemplo.test/x', 'http://fcm.googleapis.com/x', 'https://127.0.0.1/x', 'https://fcm.googleapis.com.malo.test/x', 'https://malopush.apple.com/x', 'https://fcm.googleapis.com:8443/x', 'nada']) {
      expect(esServicioDeAvisos(no)).toBe(false);
    }
  });
});

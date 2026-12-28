import { describe, expect, it } from 'vitest';
import { enlaceDeAviso, textoDeAviso } from './avisos';
import { AHORA_NO_PARA_PASAR_LA_BATUTA, DIAS_DE_SILENCIO, DIAS_ENTRE_AVISOS, estaCallada, puedeAvisarSeguimos, queMostrarSeguimos, rutaParaQueLoArmeOtro, rutaParaSeguir, textoPasarLaBatuta, textoSeguimos } from './seguimos';

const AHORA = new Date('2027-01-04T18:00:00Z');
const haceDias = (d: number) => new Date(AHORA.getTime() - d * 86_400_000);
const comunidad = (dias: number, cambios: Partial<{ ganasAbiertas: number; encuentrosHechos: number }> = {}) =>
  ({ ultimaArmadaEn: haceDias(dias), ganasAbiertas: 0, encuentrosHechos: 3, ...cambios });

describe('¿seguimos? · comunidad callada', () => {
  it('con 13 días no está callada; con 14 sí', () => {
    expect(estaCallada(comunidad(13), AHORA)).toBe(false);
    expect(estaCallada(comunidad(DIAS_DE_SILENCIO), AHORA)).toBe(true);
  });
  it('con ganas abiertas no está callada', () => {
    expect(estaCallada(comunidad(20, { ganasAbiertas: 1 }), AHORA)).toBe(false);
  });
  it('con 1 encuentro hecho no se avisa; con 2 sí', () => {
    expect(estaCallada(comunidad(20, { encuentrosHechos: 1 }), AHORA)).toBe(false);
    expect(estaCallada(comunidad(20, { encuentrosHechos: 2 }), AHORA)).toBe(true);
  });
  it('si nunca se armó nada, no está callada', () => {
    expect(estaCallada({ ultimaArmadaEn: null, ganasAbiertas: 0, encuentrosHechos: 0 }, AHORA)).toBe(false);
  });
});

describe('¿seguimos? · un aviso por semana', () => {
  it('el primero sale; un segundo en la misma semana no; a los 7 días sí', () => {
    expect(puedeAvisarSeguimos(null, AHORA)).toBe(true);
    expect(puedeAvisarSeguimos(haceDias(3), AHORA)).toBe(false);
    expect(puedeAvisarSeguimos(haceDias(7), AHORA)).toBe(true);
  });
});

describe('¿seguimos? · texto', () => {
  it('ofrece el mismo día de la semana del último encuentro, sin reproche', () => {
    expect(textoSeguimos('Ajedrez Z10', 6, new Date('2026-12-19T22:00:00Z'))).toBe('En Ajedrez Z10 fueron 6 la última vez. ¿Armamos el sábado?');
    expect(textoSeguimos('Ajedrez Z10', 1, new Date('2026-12-19T22:00:00Z'))).toBe('En Ajedrez Z10 ya se armó antes. ¿Armamos el sábado?');
  });
  it('la campana lo dice como oferta', () => {
    expect(textoDeAviso('comunidad_callada', 'Ajedrez en el parque')).toBe('¿Armamos otra vez Ajedrez en el parque?');
  });
});

describe('¿seguimos? · qué ve quien organiza (s71-2)', () => {
  const ver = (ahoraNoSeguidos: number, ultimoAhoraNoEn: Date | null, esInstitucion = false) =>
    queMostrarSeguimos({ ahoraNoSeguidos, ultimoAhoraNoEn, esInstitucion }, AHORA);
  it('sin "Ahora no", la tarjeta', () => {
    expect(ver(0, null)).toBe('tarjeta');
  });
  it('un "Ahora no" la esconde una semana y después vuelve', () => {
    expect(ver(1, haceDias(DIAS_ENTRE_AVISOS - 1))).toBeNull();
    expect(ver(1, haceDias(DIAS_ENTRE_AVISOS))).toBe('tarjeta');
  });
  it('dos "Ahora no" seguidos ofrecen que lo arme otra persona, aunque sean de hoy', () => {
    expect(AHORA_NO_PARA_PASAR_LA_BATUTA).toBe(2);
    expect(ver(2, AHORA)).toBe('pasar-la-batuta');
    expect(ver(3, haceDias(30))).toBe('pasar-la-batuta');
  });
  it('en una institución no se ofrece pasar la batuta: deja de insistir', () => {
    expect(ver(2, AHORA, true)).toBeNull();
    expect(ver(0, null, true)).toBe('tarjeta');
  });
  it('"Armar" abre repetir ya llenado; el enlace para el grupo abre armar el próximo', () => {
    expect(rutaParaSeguir('ajedrez-z10', 'e1')).toBe('/comunidades/ajedrez-z10/eventos/nuevo?repetir=e1');
    expect(rutaParaQueLoArmeOtro('ajedrez-z10', 'e1')).toBe('/comunidades/ajedrez-z10/eventos/nuevo?armar=e1');
  });
  it('el mensaje para el grupo pregunta, sin reproche, y trae el enlace', () => {
    expect(textoPasarLaBatuta('Ajedrez Z10', 'https://dora.gt/x')).toBe('¿Alguien arma el próximo de Ajedrez Z10? Con este enlace sale casi listo: https://dora.gt/x');
  });
  it('la campana lleva a la tarjeta de su comunidad; sin comunidad, a sus ganas', () => {
    expect(enlaceDeAviso('comunidad_callada', 'e1', 'ajedrez-z10')).toBe('/comunidades/ajedrez-z10#seguimos');
    expect(enlaceDeAviso('comunidad_callada', 'e1')).toBe('/eventos/e1');
    expect(enlaceDeAviso('se_armo', 'e1', 'ajedrez-z10')).toBe('/eventos/e1');
  });
});

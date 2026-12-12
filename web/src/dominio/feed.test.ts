import { describe, expect, it } from 'vitest';
import {
  cifraCorta, errorAlPublicarFotos, fotoDeAdelantePorPerfil, prepararFrase, prepararTextoDeFoto, rutaDeFotoDePerfil, rutaDeFotoDePublicacion,
  textoMeGusta, textoSalidasVerificadas, textoSeguidores,
} from './feed';

const COMUNIDAD = '11111111-1111-1111-1111-111111111111';
const PUBLICACION = '22222222-2222-2222-2222-222222222222';

describe('feed: rutas de las fotos', () => {
  it('la de una publicación va en la carpeta de su comunidad y su publicación', () => {
    expect(rutaDeFotoDePublicacion(COMUNIDAD, PUBLICACION, 'a/b..c', 'image/jpeg')).toBe(`${COMUNIDAD}/${PUBLICACION}/abc.jpg`);
    expect(rutaDeFotoDePublicacion(COMUNIDAD, PUBLICACION, '', 'image/webp')).toBe(`${COMUNIDAD}/${PUBLICACION}/foto.webp`);
  });
  it('la del perfil va en la carpeta de la persona', () => {
    expect(rutaDeFotoDePerfil(COMUNIDAD, 'cara-1', 'image/jpeg')).toBe(`${COMUNIDAD}/cara-1.jpg`);
  });
});

describe('feed: textos', () => {
  it('el texto de una foto es opcional y nunca lleva números', () => {
    expect(prepararTextoDeFoto('   ')).toBeNull();
    expect(prepararTextoDeFoto('Partida del domingo, escribime al 5555 1234')).toContain('[número oculto]');
  });
  it('sin foto no se publica; los grupos de chat tampoco', () => {
    expect(errorAlPublicarFotos(0, '')).toMatch(/al menos una foto/);
    expect(errorAlPublicarFotos(11, '')).toMatch(/hasta 10/);
    expect(errorAlPublicarFotos(2, 'Nos vemos')).toBeNull();
    expect(errorAlPublicarFotos(1, 'Únanse https://chat.whatsapp.com/abc')).not.toBeNull();
  });
  it('la frase es una sola línea de hasta 140 letras', () => {
    expect(prepararFrase('  Me late\n armar planes  ')).toBe('Me late armar planes');
    expect(prepararFrase('')).toBeNull();
    expect(prepararFrase('x'.repeat(200))).toHaveLength(140);
  });
});

describe('feed: números como en las apps grandes', () => {
  it('cortos y sin decimales de más', () => {
    expect(cifraCorta(0)).toBe('0');
    expect(cifraCorta(999)).toBe('999');
    expect(cifraCorta(1200)).toBe('1.2 k');
    expect(cifraCorta(1000)).toBe('1 k');
    expect(cifraCorta(12_345)).toBe('12 k');
    expect(cifraCorta(1_500_000)).toBe('1.5 M');
  });
  it('con su palabra', () => {
    expect(textoMeGusta(3)).toBe('3 me gusta');
    expect(textoSeguidores(1)).toBe('1 seguidor');
    expect(textoSeguidores(1200)).toBe('1.2 k seguidores');
  });
  it('las salidas verificadas solo con 3 o más', () => {
    expect(textoSalidasVerificadas(2)).toBeNull();
    expect(textoSalidasVerificadas(12)).toBe('12 salidas verificadas');
  });
});

describe('feed: la foto de adelante de cada cara (s50-3)', () => {
  it('toma la de menor orden de cada persona, sin importar cómo llegan', () => {
    const fotos = fotoDeAdelantePorPerfil([
      { perfilId: 'ana', ruta: 'ana/2.jpg', orden: 2 },
      { perfilId: 'beto', ruta: 'beto/1.jpg', orden: 1 },
      { perfilId: 'ana', ruta: 'ana/0.jpg', orden: 0 },
    ]);
    expect(fotos.get('ana')).toBe('ana/0.jpg');
    expect(fotos.get('beto')).toBe('beto/1.jpg');
  });

  it('quien no tiene foto no aparece: sus caras van con iniciales', () => {
    expect(fotoDeAdelantePorPerfil([]).size).toBe(0);
  });
});

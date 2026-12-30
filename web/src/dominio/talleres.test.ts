import { describe, expect, it } from 'vitest';
import { MENSAJE_PARA_EL_COLEGIO_MAX, PASOS_DE_LA_HOJA, codigoDeLaRuta, codigoDeTallerEnCookie, codigoDeTallerValido, prepararTaller, rutaDeHojaDelTaller, rutaDePantallaDelTaller, rutaDeTaller, sugerirCodigoDeTaller, textoParaElColegio, textoTeInvito, validarTaller, valorDeTallerEnCookie } from './talleres';

describe('codigoDeTallerValido', () => {
  it('acepta de 6 a 8 letras o números, en mayúsculas o minúsculas', () => {
    for (const codigo of ['ABC123', 'abc123', 'TALLER01', ' IA2027 ']) expect(codigoDeTallerValido(codigo)).toBe(true);
  });

  it('rechaza lo corto, lo largo, los signos y lo que no es texto', () => {
    for (const codigo of ['ABC12', 'ABCDE1234', 'ABC-123', 'ÁRBOL1', 'AB C123', '', null, 123456]) expect(codigoDeTallerValido(codigo)).toBe(false);
  });
});

describe('textoTeInvito', () => {
  it('dice el taller de… con el nombre', () => {
    expect(textoTeInvito('IA · Colegio Los Pinos')).toBe('Te invitó el taller de IA · Colegio Los Pinos');
  });

  it('no repite "taller" si el nombre ya lo trae', () => {
    expect(textoTeInvito(' Taller de IA · Colegio X ')).toBe('Te invitó el taller de IA · Colegio X');
    expect(textoTeInvito('taller de robótica')).toBe('Te invitó el taller de robótica');
  });

  it('una palabra que solo empieza igual no cuenta como "taller"', () => {
    expect(textoTeInvito('Talleres del Sur')).toBe('Te invitó el taller de Talleres del Sur');
  });
});

describe('codigoDeLaRuta', () => {
  it('saca el código de /taller/CODIGO, en mayúsculas', () => {
    expect(codigoDeLaRuta('/taller/ia2027')).toBe('IA2027');
    expect(codigoDeLaRuta('/taller/TALLER01')).toBe('TALLER01');
  });

  it('nada fuera de /taller/CODIGO ni con códigos raros', () => {
    for (const ruta of ['/taller', '/taller/', '/taller/ABC', '/taller/ABC-123', '/taller/ABC123/otra', '/se-arma', '/x/taller/ABC123']) expect(codigoDeLaRuta(ruta)).toBeNull();
  });
});

describe('cookie de origen del taller', () => {
  it('guarda "taller:CODIGO" y lo lee de vuelta', () => {
    expect(valorDeTallerEnCookie('ia2027')).toBe('taller:IA2027');
    expect(codigoDeTallerEnCookie(valorDeTallerEnCookie('ia2027'))).toBe('IA2027');
  });

  it('los otros orígenes y lo raro no son de un taller', () => {
    for (const valor of ['tiktok', 'recien_llegue', 'taller', 'taller:', 'taller:AB', 'taller:ABC-123', 'taller: ABC123', 'TALLER:ABC123', null, 123]) expect(codigoDeTallerEnCookie(valor)).toBeNull();
  });
});

describe('sugerirCodigoDeTaller', () => {
  it('da 6 letras o números válidos, sin 0, O, 1, I ni L', () => {
    for (const azar of [() => 0, () => 0.5, () => 0.999999]) {
      const codigo = sugerirCodigoDeTaller(azar);
      expect(codigo).toHaveLength(6);
      expect(codigoDeTallerValido(codigo)).toBe(true);
      expect(codigo).not.toMatch(/[0O1IL]/);
    }
  });

  it('cambia con el azar', () => {
    expect(sugerirCodigoDeTaller(() => 0)).not.toBe(sugerirCodigoDeTaller(() => 0.9));
  });
});

describe('prepararTaller y validarTaller', () => {
  it('limpia el nombre y pasa el código a mayúsculas', () => {
    expect(prepararTaller({ nombre: '  IA ·   Colegio X ', codigo: ' ia2027 ', eventoId: ' e1 ' })).toEqual({ nombre: 'IA · Colegio X', codigo: 'IA2027', eventoId: 'e1' });
  });

  it('acepta un taller completo', () => {
    expect(validarTaller({ nombre: 'IA · Colegio X', codigo: 'IA2027', eventoId: 'e1' })).toEqual({});
  });

  it('pide nombre de 3 a 60, código de 6 a 8 y unas ganas', () => {
    const errores = validarTaller({ nombre: 'IA', codigo: 'IA-27', eventoId: '' });
    expect(Object.keys(errores).sort()).toEqual(['codigo', 'eventoId', 'nombre']);
    expect(validarTaller({ nombre: 'x'.repeat(61), codigo: 'ABCDEF', eventoId: 'e1' }).nombre).toBeDefined();
    expect(validarTaller({ nombre: 'x'.repeat(60), codigo: 'ABCDEF', eventoId: 'e1' })).toEqual({});
  });
});

describe('rutaDeTaller', () => {
  it('lleva a /taller/CODIGO en mayúsculas', () => {
    expect(rutaDeTaller(' ia2027 ')).toBe('/taller/IA2027');
  });
});

describe('rutaDePantallaDelTaller', () => {
  it('es la ruta del taller más /pantalla, en mayúsculas', () => {
    expect(rutaDePantallaDelTaller(' ia2027 ')).toBe('/taller/IA2027/pantalla');
  });

  it('no se confunde con el enlace que anota de dónde llegó la persona', () => {
    expect(codigoDeLaRuta(rutaDePantallaDelTaller('IA2027'))).toBeNull();
  });
});

describe('rutaDeHojaDelTaller', () => {
  it('es la ruta del taller más /hoja, en mayúsculas', () => {
    expect(rutaDeHojaDelTaller(' ia2027 ')).toBe('/taller/IA2027/hoja');
  });

  it('no anota de dónde llegó nadie: solo /taller/CODIGO lo hace', () => {
    expect(codigoDeLaRuta(rutaDeHojaDelTaller('IA2027'))).toBeNull();
  });
});

describe('PASOS_DE_LA_HOJA', () => {
  it('son 3 pasos cortos, en voseo y sin cifras de personas fuera del mínimo de 5', () => {
    expect(PASOS_DE_LA_HOJA).toHaveLength(3);
    for (const paso of PASOS_DE_LA_HOJA) expect(paso.length).toBeLessThanOrEqual(60);
    expect(PASOS_DE_LA_HOJA[0]).toMatch(/^Escaneá/);
    expect(PASOS_DE_LA_HOJA.join(' ')).toContain('Yo también');
    expect(PASOS_DE_LA_HOJA.join(' ')).toContain('lugar público');
    expect(PASOS_DE_LA_HOJA.join(' ').match(/\d+/g)).toEqual(['5']);
  });

  it('no usa el lema', () => {
    expect(PASOS_DE_LA_HOJA.join(' ').toLowerCase()).not.toContain('potencial');
  });
});

describe('textoParaElColegio', () => {
  const sitio = 'https://dora-eight-sable.vercel.app';
  const texto = textoParaElColegio({ nombre: ' IA · Colegio Las Rosas ', codigo: 'ia2027' }, sitio);

  it('lleva los dos enlaces: la pantalla y la hoja, en mayúsculas', () => {
    expect(texto).toContain(`${sitio}/taller/IA2027/pantalla`);
    expect(texto).toContain(`${sitio}/taller/IA2027/hoja`);
    expect(texto).toContain('«IA · Colegio Las Rosas»');
  });

  it('no pasa del máximo aunque el nombre sea el más largo', () => {
    expect(texto.length).toBeLessThanOrEqual(MENSAJE_PARA_EL_COLEGIO_MAX);
    const largo = textoParaElColegio({ nombre: 'x'.repeat(60), codigo: 'ABCDEFGH' }, sitio);
    expect(largo.length).toBeLessThanOrEqual(MENSAJE_PARA_EL_COLEGIO_MAX);
  });

  it('habla en voseo y repite las reglas de fuego: nunca a solas, 5 o más, lugar público', () => {
    expect(texto).toContain('proyectala');
    expect(texto).toContain('imprimila');
    expect(texto).toContain('a solas');
    expect(texto).toContain('5 o más');
    expect(texto).toContain('lugar público');
  });

  it('no pide datos de estudiantes ni usa el lema', () => {
    const minusculas = texto.toLowerCase();
    for (const palabra of ['potencial', 'nombre completo', 'teléfono', 'whatsapp']) expect(minusculas).not.toContain(palabra);
  });
});

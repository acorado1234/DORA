/**
 * PRUEBAS DE LAS REGLAS: si alguien cambia una regla sin querer, esto falla.
 * Correr con: npm test
 */
import { describe, expect, it } from 'vitest';
import { esCodigoValido, esCorreoValido, limpiarCodigo, limpiarCorreo } from './acceso';
import { COLORES_COMUNIDAD, NACE } from './catalogos';
import { crearSlug, faltanParaNacer, inicialesComunidad, nacio, nacioConEsteMiembro, prepararComunidad, slugConCola, validarComunidad } from './comunidades';
import {
  aceptaInscripciones, decisionMasTardePresencial, estadoEvento, estaVivo, faltanParaDespegar, MINIMO_EVENTO, ultimaInscripcion, type EventoParaReglas,
} from './eventos';
import {
  iniciales, INTERESES_MAX, leerPerfilDelFormulario, limpiarIntereses, limpiarNombre, validarCambiosPerfil, validarPerfil,
} from './perfiles';
import { avisoMientrasEscribe, buscarChatEnEnlace, buscarContactoExpuesto, ocultarNumeros } from './contacto';
import {
  dominioDe, haceCuanto, limpiarEnlace, limpiarTexto, muroAbierto, prepararPublicacion, TEXTO_PUBLICACION_MAX, validarPublicacion,
} from './publicaciones';

describe('comunidades', () => {
  it('una comunidad abierta nace al llegar a NACE miembros', () => {
    expect(NACE).toBe(5);
    expect(nacio({ tipo: 'abierta', miembros: 4 })).toBe(false);
    expect(nacio({ tipo: 'abierta', miembros: 5 })).toBe(true);
  });
  it('una institución existe desde el inicio', () => {
    expect(nacio({ tipo: 'institucion', miembros: 0 })).toBe(true);
  });
  it('cuenta cuántos faltan', () => {
    expect(faltanParaNacer({ tipo: 'abierta', miembros: 3 })).toBe(2);
    expect(faltanParaNacer({ tipo: 'abierta', miembros: 9 })).toBe(0);
  });
  it('sabe quién la hace nacer', () => {
    expect(nacioConEsteMiembro({ tipo: 'abierta', miembros: 4 })).toBe(true);
    expect(nacioConEsteMiembro({ tipo: 'abierta', miembros: 5 })).toBe(false);
    expect(nacioConEsteMiembro({ tipo: 'institucion', miembros: 4 })).toBe(false);
  });
});

describe('crear comunidades', () => {
  const valida = { nombre: 'Matemáticos de Xela', area: 'matematica', descripcion: 'Retos cada sábado.', color: '#36C7AE' };
  it('acepta una comunidad completa', () => {
    expect(validarComunidad(valida)).toEqual({});
  });
  it('rechaza nombre corto, área, color o descripción larga', () => {
    const e = validarComunidad({ nombre: 'ab', area: 'magia', descripcion: 'x'.repeat(601), color: '#000000' });
    expect(Object.keys(e).sort()).toEqual(['area', 'color', 'descripcion', 'nombre']);
  });
  it('arma direcciones limpias', () => {
    expect(crearSlug('Matemáticos de Xela!')).toBe('matematicos-de-xela');
    expect(crearSlug('  Baile   Folklórico GT  ')).toBe('baile-folklorico-gt');
    expect(crearSlug('¡¡¡')).toBe('comunidad');
    expect(slugConCola('baile-gt', () => 0)).toBe('baile-gt-000');
    expect(slugConCola('baile-gt')).toMatch(/^baile-gt-[a-z0-9]{3}$/);
  });
  it('saca iniciales sin palabras de relleno', () => {
    expect(inicialesComunidad('Matemáticos de Xela')).toBe('MX');
    expect(inicialesComunidad('Colegio de La Salle')).toBe('LS');
    expect(inicialesComunidad('Ajedrez')).toBe('A');
  });
});

describe('eventos', () => {
  const ahora = new Date('2026-10-19T12:00:00-06:00');
  const hora = 3_600_000;
  const base: EventoParaReglas = {
    modalidad: 'presencial',
    iniciaEn: new Date(ahora.getTime() + 48 * hora),
    duracionMin: 60,
    cierraEn: new Date(ahora.getTime() + 24 * hora),
    minimo: 5,
    maximo: 10,
    cancelado: false,
    inscritos: 0,
  };

  it('despega mientras no llegue al mínimo', () => {
    expect(estadoEvento({ ...base, inscritos: 4 }, ahora)).toBe('despegando');
    expect(faltanParaDespegar({ ...base, inscritos: 4 })).toBe(1);
  });
  it('se confirma al llegar al mínimo y se llena al llegar al máximo', () => {
    expect(estadoEvento({ ...base, inscritos: 5 }, ahora)).toBe('confirmado');
    expect(estadoEvento({ ...base, inscritos: 10 }, ahora)).toBe('lleno');
  });
  it('sin máximo nunca se llena', () => {
    expect(estadoEvento({ ...base, maximo: null, inscritos: 500 }, ahora)).toBe('confirmado');
  });
  it('se apaga si cierra la inscripción sin llegar al mínimo', () => {
    const despuesDelCierre = new Date(base.cierraEn.getTime() + 1);
    expect(estadoEvento({ ...base, inscritos: 3 }, despuesDelCierre)).toBe('apagado');
  });
  it('al terminar queda realizado o apagado', () => {
    const despues = new Date(base.iniciaEn.getTime() + 2 * hora);
    expect(estadoEvento({ ...base, inscritos: 6 }, despues)).toBe('realizado');
    expect(estadoEvento({ ...base, inscritos: 2 }, despues)).toBe('apagado');
  });
  it('cancelado gana siempre', () => {
    expect(estadoEvento({ ...base, inscritos: 8, cancelado: true }, ahora)).toBe('cancelado');
  });
  it('antes de la decisión acepta inscripciones mientras haya cupo', () => {
    expect(aceptaInscripciones({ ...base, inscritos: 2 }, ahora)).toBe(true);
    expect(aceptaInscripciones({ ...base, inscritos: 10 }, ahora)).toBe(false);
    expect(estaVivo('lleno')).toBe(true);
    expect(estaVivo('apagado')).toBe(false);
  });
  it('después de la decisión: tardíos solo si llegó al mínimo, hasta 1 h antes en presencial', () => {
    const despuesDeDecidir = new Date(base.cierraEn.getTime() + 1);
    expect(aceptaInscripciones({ ...base, inscritos: 3 }, despuesDeDecidir)).toBe(false);
    expect(aceptaInscripciones({ ...base, inscritos: 7 }, despuesDeDecidir)).toBe(true);
    const mediaHoraAntes = new Date(base.iniciaEn.getTime() - 30 * 60_000);
    expect(aceptaInscripciones({ ...base, inscritos: 7 }, mediaHoraAntes)).toBe(false);
    expect(aceptaInscripciones({ ...base, modalidad: 'virtual', inscritos: 7 }, mediaHoraAntes)).toBe(true);
    expect(ultimaInscripcion(base)).toEqual(new Date(base.iniciaEn.getTime() - hora));
  });
  it('reglas de fuego: mínimo de 5 y presencial decide 24 h antes', () => {
    expect(MINIMO_EVENTO).toBe(NACE);
    expect(decisionMasTardePresencial(new Date('2026-11-20T18:00:00-06:00'))).toEqual(new Date('2026-11-19T18:00:00-06:00'));
  });
});

describe('perfiles', () => {
  const valido = { nombre: 'Ana López', rol: 'Docente', intereses: ['matematica', 'arte'], mayorDeEdad: true };
  it('acepta un perfil completo', () => {
    expect(validarPerfil(valido)).toEqual({});
  });
  it('exige ser mayor de 18', () => {
    expect(validarPerfil({ ...valido, mayorDeEdad: false }).mayorDeEdad).toBeTruthy();
  });
  it('rechaza nombre, rol o intereses inválidos', () => {
    const e = validarPerfil({ nombre: ' ', rol: 'Pirata', intereses: ['magia'], mayorDeEdad: true });
    expect(Object.keys(e).sort()).toEqual(['intereses', 'nombre', 'rol']);
  });
  it('pide de 1 a 5 intereses, sin contar repetidos', () => {
    expect(validarPerfil({ ...valido, intereses: [] }).intereses).toBeTruthy();
    const seis = ['matematica', 'arte', 'musica', 'baile', 'deporte', 'lectura'];
    expect(seis.length).toBe(INTERESES_MAX + 1);
    expect(validarPerfil({ ...valido, intereses: seis }).intereses).toBeTruthy();
    expect(validarPerfil({ ...valido, intereses: ['arte', 'arte', 'arte'] })).toEqual({});
    expect(limpiarIntereses([' arte', 'arte', '', 'baile'])).toEqual(['arte', 'baile']);
  });
  it('limpia el nombre y saca iniciales', () => {
    expect(limpiarNombre('  Ana   López ')).toBe('Ana López');
    expect(iniciales('ana maría lópez')).toBe('AL');
    expect(iniciales('Ana')).toBe('A');
  });
  it('al editar, revisa lo editable sin volver a pedir la confirmación de 18+', () => {
    const { nombre, rol, intereses } = valido;
    expect(validarCambiosPerfil({ nombre, rol, intereses })).toEqual({});
    expect(validarCambiosPerfil({ nombre: 'A', rol, intereses }).nombre).toBeTruthy();
    expect(validarCambiosPerfil({ nombre, rol, intereses: [] }).intereses).toBeTruthy();
  });
  it('lee el formulario de perfil y lo deja limpio', () => {
    const f = new FormData();
    f.set('nombre', '  Ana   López ');
    f.set('rol', 'Docente');
    ['arte', 'arte', ' baile'].forEach((i) => f.append('intereses', i));
    expect(leerPerfilDelFormulario(f)).toEqual({ nombre: 'Ana López', rol: 'Docente', intereses: ['arte', 'baile'], mayorDeEdad: false });
    f.set('mayorDeEdad', 'si');
    expect(leerPerfilDelFormulario(f).mayorDeEdad).toBe(true);
  });
});

describe('acceso', () => {
  it('limpia y valida el correo', () => {
    expect(limpiarCorreo('  Adrian@Gmail.COM ')).toBe('adrian@gmail.com');
    expect(esCorreoValido('adrian@gmail.com')).toBe(true);
    expect(esCorreoValido('adrian@gmail')).toBe(false);
    expect(esCorreoValido('')).toBe(false);
  });

  it('acepta el código aunque venga con espacios o guiones', () => {
    expect(limpiarCodigo(' 123 456 ')).toBe('123456');
    expect(limpiarCodigo('123-456')).toBe('123456');
    expect(esCodigoValido('123456')).toBe(true);
    expect(esCodigoValido('12345678')).toBe(true);
  });

  it('rechaza códigos cortos, largos o con letras', () => {
    expect(esCodigoValido('12345')).toBe(false);
    expect(esCodigoValido('123456789')).toBe(false);
    expect(esCodigoValido('12a456')).toBe(false);
    expect(esCodigoValido(limpiarCodigo(null))).toBe(false);
  });
});

describe('publicaciones', () => {
  it('el muro se abre cuando la comunidad nace', () => {
    expect(muroAbierto({ tipo: 'abierta', miembros: 4 })).toBe(false);
    expect(muroAbierto({ tipo: 'abierta', miembros: 5 })).toBe(true);
    expect(muroAbierto({ tipo: 'institucion', miembros: 1 })).toBe(true);
  });
  it('pide texto y respeta el máximo', () => {
    expect(validarPublicacion({ texto: '   ', enlace: '' }).texto).toBeDefined();
    expect(validarPublicacion({ texto: 'a'.repeat(TEXTO_PUBLICACION_MAX + 1), enlace: '' }).texto).toBeDefined();
    expect(validarPublicacion({ texto: 'Hola, comunidad', enlace: '' })).toEqual({});
    expect(limpiarTexto('  uno\n\n\n\ndos  ')).toBe('uno\n\ndos');
  });
  it('el enlace es opcional, se completa con https y se rechaza si no es un enlace', () => {
    expect(limpiarEnlace('')).toBeNull();
    expect(limpiarEnlace('youtube.com/watch?v=1')).toBe('https://youtube.com/watch?v=1');
    expect(limpiarEnlace('http://ejemplo.com')).toBe('https://ejemplo.com');
    expect(validarPublicacion({ texto: 'Mirá', enlace: 'no es un enlace' }).enlace).toBeDefined();
    expect(validarPublicacion({ texto: 'Mirá', enlace: 'dora.gt/guia' })).toEqual({});
    expect(dominioDe('https://www.youtube.com/watch?v=1')).toBe('youtube.com');
  });
  it('dice hace cuánto se publicó', () => {
    const ahora = new Date('2026-10-20T15:00:00-06:00');
    const antes = (min: number) => new Date(ahora.getTime() - min * 60_000);
    expect(haceCuanto(antes(0.5), ahora)).toBe('ahora');
    expect(haceCuanto(antes(5), ahora)).toBe('hace 5 min');
    expect(haceCuanto(antes(180), ahora)).toBe('hace 3 h');
    expect(haceCuanto(antes(30 * 60), ahora)).toBe('ayer');
    expect(haceCuanto(new Date('2026-10-03T12:00:00-06:00'), ahora)).toBe('3 oct');
  });
});

describe('aquí nadie ve tu número', () => {
  it('detecta teléfonos como los escribe la gente', () => {
    for (const t of ['escribime al 5555-1234', 'whats 4123 4567', 'llamá 22334455', '+502 5555 1234', 'tel. +1 415 555 0134']) {
      expect(buscarContactoExpuesto(t), t).toBe('telefono');
    }
  });
  it('no confunde años, precios ni horas con un teléfono', () => {
    for (const t of ['temporada 2026-2027', 'del 2024 2025', 'cuesta Q150', 'a las 10:30', 'somos 12 personas', 'mirá youtube.com/watch?v=a23456789b']) {
      expect(buscarContactoExpuesto(t), t).toBeNull();
    }
  });
  it('detecta grupos y chats de WhatsApp, Telegram y Discord', () => {
    expect(buscarContactoExpuesto('unite: chat.whatsapp.com/AbC123')).toBe('grupo');
    expect(buscarContactoExpuesto('canal t.me/fiestasgt')).toBe('grupo');
    expect(buscarChatEnEnlace('https://wa.me/50255551234')).toBe('telefono');
    expect(buscarChatEnEnlace('https://discord.gg/xyz')).toBe('grupo');
    expect(buscarChatEnEnlace('https://instagram.com/doragt')).toBeNull();
  });
  it('los chats y grupos frenan con un mensaje que ofrece DORA', () => {
    expect(validarPublicacion({ texto: 'Mi grupo', enlace: 'chat.whatsapp.com/AbC123' }).enlace).toMatch(/el muro es solo de ustedes/);
    expect(validarPublicacion({ texto: 'Unite: t.me/fiestasgt', enlace: '' }).texto).toMatch(/el muro es solo de ustedes/);
    expect(validarPublicacion({ texto: 'Mi Insta', enlace: 'instagram.com/doragt' })).toEqual({});
  });
  it('el número no rebota: sale como [número oculto] y el resto se publica', () => {
    expect(ocultarNumeros('Info al 5555-1234 o al +502 4123 4567, ¡vengan!')).toBe('Info al [número oculto] o al [número oculto], ¡vengan!');
    expect(ocultarNumeros('temporada 2026-2027 a las 10:30')).toBe('temporada 2026-2027 a las 10:30');
    expect(ocultarNumeros('mirá youtube.com/watch?v=a23456789b y llamá 22334455')).toBe('mirá youtube.com/watch?v=a23456789b y llamá [número oculto]');
    expect(prepararPublicacion({ texto: '  Info al 5555-1234 ', enlace: '' })).toEqual({ texto: 'Info al [número oculto]', enlace: '' });
    expect(validarPublicacion(prepararPublicacion({ texto: 'Info al 5555-1234', enlace: '' }))).toEqual({});
    const comunidad = prepararComunidad({ nombre: 'Catálogo Avon', area: 'arte', descripcion: 'Pedidos al 4123-4567', color: COLORES_COMUNIDAD[0] });
    expect(comunidad.descripcion).toBe('Pedidos al [número oculto]');
    expect(validarComunidad(comunidad)).toEqual({});
  });
  it('mientras escribe, avisa suave del número y claro del grupo', () => {
    expect(avisoMientrasEscribe('escribime al 5555-1234')).toMatch(/Ese número no se va a ver/);
    expect(avisoMientrasEscribe('unite: chat.whatsapp.com/AbC123')).toMatch(/el muro es solo de ustedes/);
    expect(avisoMientrasEscribe('nos vemos el sábado a las 10:30')).toBeNull();
  });
});

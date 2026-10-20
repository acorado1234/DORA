/**
 * PRUEBAS DE LAS REGLAS: si alguien cambia una regla sin querer, esto falla.
 * Correr con: npm test
 */
import { describe, expect, it } from 'vitest';
import { NACE } from './catalogos';
import { crearSlug, faltanParaNacer, inicialesComunidad, nacio, nacioConEsteMiembro, slugConCola, validarComunidad } from './comunidades';
import { aceptaInscripciones, estadoEvento, estaVivo, faltanParaDespegar, type EventoParaReglas } from './eventos';
import { iniciales, INTERESES_MAX, limpiarIntereses, limpiarNombre, validarPerfil } from './perfiles';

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
  it('acepta inscripciones solo vivo y antes del cierre', () => {
    expect(aceptaInscripciones({ ...base, inscritos: 2 }, ahora)).toBe(true);
    expect(aceptaInscripciones({ ...base, inscritos: 10 }, ahora)).toBe(false);
    expect(aceptaInscripciones({ ...base, inscritos: 6 }, new Date(base.cierraEn.getTime() + 1))).toBe(false);
    expect(estaVivo('lleno')).toBe(true);
    expect(estaVivo('apagado')).toBe(false);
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
});

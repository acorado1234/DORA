import { describe, expect, it } from 'vitest';
import { confirmoBorrar, queSeBorraAlBorrarCuenta } from './cuenta';

describe('queSeBorraAlBorrarCuenta', () => {
  it('sin nada en DORA: solo lo que se borra y que no se deshace', () => {
    expect(queSeBorraAlBorrarCuenta({ ganasQueVienen: 0, encuentrosQueVienen: 0, encuentrosPasados: 0 })).toEqual([
      'Se borran tu nombre, tus fotos, tus publicaciones y tus recuerdos.',
      'Esto no se puede deshacer.',
    ]);
  });

  it('con ganas, inscripciones y pasado: dice cada cosa, en singular o plural', () => {
    expect(queSeBorraAlBorrarCuenta({ ganasQueVienen: 1, encuentrosQueVienen: 3, encuentrosPasados: 1 })).toEqual([
      'Se borran tu nombre, tus fotos, tus publicaciones y tus recuerdos.',
      'Se cancelan tus ganas que vienen. Quienes iban verán que se canceló.',
      'Dejás de ir a 3 encuentros que vienen.',
      'El encuentro donde ya estuviste sigue contando, sin tu nombre.',
      'Esto no se puede deshacer.',
    ]);
    expect(queSeBorraAlBorrarCuenta({ ganasQueVienen: 0, encuentrosQueVienen: 1, encuentrosPasados: 6 })[1]).toBe('Dejás de ir a 1 encuentro que viene.');
    expect(queSeBorraAlBorrarCuenta({ ganasQueVienen: 0, encuentrosQueVienen: 0, encuentrosPasados: 6 })[1]).toBe('Los 6 encuentros donde ya estuviste siguen contando, sin tu nombre.');
  });
});

describe('confirmoBorrar', () => {
  it('acepta BORRAR aunque venga en minúsculas o con espacios', () => {
    expect(confirmoBorrar('BORRAR')).toBe(true);
    expect(confirmoBorrar('  borrar ')).toBe(true);
  });

  it('con otra palabra, vacío o algo que no es texto, no confirma', () => {
    for (const texto of ['', 'BORRA', 'borrar mi cuenta', 'SÍ', null, undefined, 1]) expect(confirmoBorrar(texto)).toBe(false);
  });
});

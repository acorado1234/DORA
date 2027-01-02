/**
 * PRUEBAS DE LAS REGLAS: si alguien cambia una regla sin querer, esto falla.
 * Correr con: npm test
 */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COLOR_FONDO, COLORES_IMAGEN } from '../estilos/tema';
import manifest from '../app/manifest';
import { esAppNativa, formaDeInstalar, leerFechaOculta, tocaInvitarAInstalar } from './instalable';
import { FRASES_QUE_CUIDAN, PASOS_DE_UN_ENCUENTRO, RUTA_FAMILIAS } from './familias';
import { minimoDeGanas, MINIMO_DESCONOCIDOS, TEXTO_SOMOS_EN_PERSONA, yaCoincidieron } from './minimos';
import { palabrasQueNoVan, textosVisibles } from './palabras';
import { AVISO_CHAT_PRIVADO, enlaceDeRed, limpiarRed, limpiarRedes, textoDeRed } from './redes';
import { DURACIONES_DE_RATO } from './duracion';
import { BYTES_MAXIMOS_RECUERDO, comprimirRecuerdo, destinoDeFuimos, esTipoDeFoto, puedeCompartirLoQueFue, textoFuimos, estaEnVentanaDeRecuerdos, medidasParaRecuerdo, puedeSubirRecuerdo, recuerdosQueQuedan, rutaDeRecuerdo } from './recuerdos';
import { borradorDeOtraMesa, diaDeLaSemana, dondeEs, faltanEnNumero, momentoDeGanas, ganasCerradasParaMi, horaCorta, lugarLiberado, puedeArmarOtraIgual, textoSeLiberoUnLugar, textoSiNoSeCompleta } from './eventos';
import { destinoAlEntrar, destinoParaSumarme, destinoSeguro, entrarPara, esGanasNuevas, tocaConfirmarSumarme, esCodigoValido, esVistaPreviaDeComunidad, esCorreoValido, limpiarCodigo, limpiarCorreo } from './acceso';
import { IDEAS } from './ideas';
import { textoDeCuantos, textoDePocos } from './me-gustaria';
import { IDEAS_DE_MOMENTOS } from './momentos';
import { enlaceDeAviso, numeroDeCampana, textoDeAviso, textoVanJuntos } from './avisos';
import { COLORES_COMUNIDAD, NACE } from './catalogos';
import {
  COMUNIDADES_PARA_ARMAR, comunidadesParaArmar, crearSlug, descripcionDeComunidadParaCompartir, esFormaDeEntrar, faltanParaNacer, inicialesComunidad, nacio, nacioConEsteMiembro, nombreArchivoQr, prepararComunidad,
  abiertasQueCreo, puedeLlevarEnlaceABio, puedeUnirseDirecto, seEntraConInvitacion, slugConCola, textoBotonCreador, textoCuantosSon, textoFormaDeEntrar, tocaInvitarAOrganizar, validarComunidad, elegirParaArmarElProximo, MAXIMO_ARMAR_EN_SEMANA,
} from './comunidades';
import {
  aceptaInscripciones, aFechaGuatemala, agruparMiSemana, estaPublicada, CERCA_MAXIMO, cuandoEs, decisionMasTardePresencial, decisionPara, elegirCerca, ordenParaRecienLlegado, PRIMERAS_DE_TU_ZONA, primerasDeTuZona, esperaDeRevision,
  descripcionParaCompartir, dondeEnVistaPublica, estadoEvento, estaVivo, faltanParaDespegar, fechaCorta, puntajeCerca, textoFaltanPersonas, contadorAlSumarte, contadorGrande, resultadoGrande, textoCuantosVan, type GanasParaCerca,
  comoLlenarDesde, copiarGanasParaRepetir, debeProponerRepetir, diaCorto, tasaDeLlegada, textoLlegaron, ganasParecidas, MINIMO_EVENTO, prepararPuntoEncuentro, puedeVotarRepetir, textoPropuestaRepetir, textoQuierenRepetir, tarjetaFaltanPocas, validarPuntoEncuentro, textoTraeAAlguien, puedeAvisarAlLugar, textoAvisoLugar, ultimaInscripcion, prepararEvento, prepararQueYDeQue, validarEvento, validarQueYDeQue, type DatosEvento, type EventoParaReglas,
} from './eventos';
import {
  cuantosLogros, iniciales, INTERESES_MAX, interesesDePortada, leerPerfilDelFormulario, limpiarIntereses, limpiarNombre, logrosDeArranque, perfilCompleto, validarCambiosPerfil, validarPerfil,
} from './perfiles';
import { avisoMientrasEscribe, buscarChatEnEnlace, ocultarNumeros } from './contacto';
import { CASOS_DE_CHATS, CASOS_DE_ENLACES_VIRTUALES, CASOS_DE_LO_QUE_HACE_FALTA, CASOS_DE_NUMEROS } from './contacto.casos';
import { errorEnLoQueHaceFalta } from './hace-falta';
import { dominioDe, enlaceWhatsApp, esEnlaceValido, limpiarEnlace } from './enlaces';
import { esIdValido } from './ids';
import { respuestaSeguisYendo, resumenConfirmaciones, sePuedeContestar, textoConfirmaciones, tocaPedirConfirmacion } from './confirmaciones';
import { leerOrigen, origenDeLaVisita } from './origen';
import { codigoInvitacionValido, crearCodigoInvitacion, enlaceConInvitacion, textoTeInvito } from './invitaciones';
import {
  distanciaEnMetros, esPrimeraVez, estaCercaDeLaHora, validarSena, estaCercaDelLugar, prepararDetalleTodoBien, puedeDecirTodoBien, textoParaContactoDeConfianza, enlaceParaContactoDeConfianza, estaEnVentanaDeLlegada, tocaPreguntarSiYaEnCasa, textoYaEnCasa, enlaceYaEnCasa, repartirDespuesDelEncuentro, yaPasaronLas12Horas, contarSinConfirmar, nombreConInicial, textoPrimeraVez, textoTeRecibe,
  textoYaEstanAqui,
} from './llegadas';
import {
  enlaceEnMapa, esLugarDelMapaValido, esTipoPublico, leerLugarDelFormulario, leerLugarDelMapa, lugarDesdePhoton, lugaresDesdePhoton, nombreDeTipo, nombreDeTipoOsm,
  normalizarBusqueda, prepararLugar, validarLugar, type DatosLugar, type LugarDelMapa, type ResultadoPhoton,
} from './lugares';
import { esDeTuZona, leerZona, ZONAS } from './zonas';
import { cifraDelCuaderno, pasosDelCuaderno } from './cuaderno';
import { cifrasDelPanel, tasaDelPanel, tituloDelPanel } from './panel';
import { haceCuanto, limpiarTexto, mensajeDeTopePorHora, MOTIVOS_REPORTE, motivoDeReporte, muroAbierto, prepararPublicacion, TEXTO_PUBLICACION_MAX, validarPublicacion } from './publicaciones';
import { cambiarAPlanB, mismaZona, opcionesDePlanB, puedeSerPlanB, type LugarParaPlanB } from './si-llueve';

describe('comunidades', () => {
  it('una comunidad abierta nace al llegar a NACE miembros', () => {
    expect(NACE).toBe(3);
    expect(nacio({ tipo: 'abierta', miembros: 2 })).toBe(false);
    expect(nacio({ tipo: 'abierta', miembros: 3 })).toBe(true);
  });
  it('una institución existe desde el inicio', () => {
    expect(nacio({ tipo: 'institucion', miembros: 0 })).toBe(true);
  });
  it('cuenta cuántos faltan', () => {
    expect(faltanParaNacer({ tipo: 'abierta', miembros: 1 })).toBe(2);
    expect(faltanParaNacer({ tipo: 'abierta', miembros: 9 })).toBe(0);
  });
  it('sabe quién la hace nacer', () => {
    expect(nacioConEsteMiembro({ tipo: 'abierta', miembros: 2 })).toBe(true);
    expect(nacioConEsteMiembro({ tipo: 'abierta', miembros: 3 })).toBe(false);
    expect(nacioConEsteMiembro({ tipo: 'institucion', miembros: 4 })).toBe(false);
  });
});

describe('enlace para la bio y QR', () => {
  it('solo quien creó una comunidad abierta lo ve', () => {
    expect(puedeLlevarEnlaceABio({ tipo: 'abierta', creadaPor: 'uno' }, 'uno')).toBe(true);
    expect(puedeLlevarEnlaceABio({ tipo: 'abierta', creadaPor: 'uno' }, 'dos')).toBe(false);
  });

  it('el botón de /admin dice lo que hará: marcar o quitar la marca Creador', () => {
    expect(textoBotonCreador(false)).toBe('Marcar Creador');
    expect(textoBotonCreador(true)).toBe('Quitar Creador');
  });

  it('el perfil enlaza solo las abiertas que creó esa persona, nunca una institución', () => {
    const lista = [
      { id: 'a', tipo: 'abierta' as const, creadaPor: 'uno' },
      { id: 'b', tipo: 'institucion' as const, creadaPor: 'uno' },
      { id: 'c', tipo: 'abierta' as const, creadaPor: 'dos' },
    ];
    expect(abiertasQueCreo(lista, 'uno').map((c) => c.id)).toEqual(['a']);
    expect(abiertasQueCreo(lista, 'tres')).toEqual([]);
  });
  it('nunca en una institución', () => {
    expect(puedeLlevarEnlaceABio({ tipo: 'institucion', creadaPor: 'uno' }, 'uno')).toBe(false);
  });
  it('el QR baja con el nombre de la comunidad', () => {
    expect(nombreArchivoQr('club-de-ajedrez')).toBe('dora-club-de-ajedrez-qr.png');
  });
});

describe('comunidades para armar (quien llega sin ninguna)', () => {
  const de = (nombre: string, cambios: Partial<{ tipo: 'abierta' | 'institucion'; miembros: number; formaDeEntrar: string; area: string | null }> = {}) =>
    ({ nombre, tipo: 'abierta' as const, miembros: 4, formaDeEntrar: 'abierta', area: 'lectura' as string | null, ...cambios });
  const quien = { areaDeLaIdea: 'deporte', intereses: ['musica'], esAdulto: true };
  const nombres = (cs: { nombre: string }[]) => cs.map((c) => c.nombre);

  it('solo abiertas, nacidas y con entrada libre', () => {
    const todas = [
      de('sirve'), de('justo nace', { miembros: NACE }), de('por nacer', { miembros: NACE - 1 }), de('colegio', { tipo: 'institucion' }),
      de('con invitación', { formaDeEntrar: 'invitacion' }), de('al primer encuentro', { formaDeEntrar: 'primer_encuentro' }),
    ];
    expect(nombres(comunidadesParaArmar(todas, quien))).toEqual(['sirve', 'justo nace']);
  });

  it('primero las de la idea, después las de tus intereses, después las de más miembros', () => {
    const todas = [de('chica'), de('sin área', { area: null, miembros: 9 }), de('música', { area: 'musica' }), de('deporte', { area: 'deporte', miembros: 3 })];
    expect(nombres(comunidadesParaArmar(todas, quien))).toEqual(['deporte', 'música', 'sin área', 'chica']);
    expect(nombres(comunidadesParaArmar(todas, { ...quien, areaDeLaIdea: null }))[0]).toBe('música');
  });

  it('como mucho cinco, y ninguna para estudiantes', () => {
    const muchas = Array.from({ length: 8 }, (_, i) => de(`c${i}`));
    expect(comunidadesParaArmar(muchas, quien)).toHaveLength(COMUNIDADES_PARA_ARMAR);
    expect(comunidadesParaArmar(muchas, { ...quien, esAdulto: false })).toEqual([]);
  });
});

describe('crear comunidades', () => {
  const valida = { nombre: 'Matemáticos de Xela', area: 'matematica', descripcion: 'Retos cada sábado.', color: '#36C7AE', formaDeEntrar: 'abierta' };
  it('acepta una comunidad completa', () => {
    expect(validarComunidad(valida)).toEqual({});
  });
  it('rechaza nombre corto, área, color, descripción larga o una forma de entrar inventada', () => {
    const e = validarComunidad({ nombre: 'ab', area: 'magia', descripcion: 'x'.repeat(601), color: '#000000', formaDeEntrar: 'secreta' });
    expect(Object.keys(e).sort()).toEqual(['area', 'color', 'descripcion', 'formaDeEntrar', 'nombre']);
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
  it('se liberó un lugar: si ya se armó y alguien se bajó tras la decisión, falta uno hasta la última inscripción', () => {
    const despuesDeDecidir = new Date(base.cierraEn.getTime() + 1);
    const seBajoUno = { ...base, inscritos: 4, seArmo: true };
    expect(estadoEvento(seBajoUno, despuesDeDecidir)).toBe('falta_uno');
    expect(aceptaInscripciones(seBajoUno, despuesDeDecidir)).toBe(true);
    expect(estaVivo('falta_uno')).toBe(true);
    expect(agruparMiSemana([seBajoUno], despuesDeDecidir).porArmarse).toEqual([seBajoUno]);
    const mediaHoraAntes = new Date(base.iniciaEn.getTime() - 30 * 60_000);
    expect(estadoEvento(seBajoUno, mediaHoraAntes)).toBe('apagado');
    expect(aceptaInscripciones(seBajoUno, mediaHoraAntes)).toBe(false);
  });
  it('unas ganas que nunca se armaron siguen apagadas tras la decisión', () => {
    const despuesDeDecidir = new Date(base.cierraEn.getTime() + 1);
    expect(estadoEvento({ ...base, inscritos: 4, seArmo: false }, despuesDeDecidir)).toBe('apagado');
    expect(estadoEvento({ ...base, inscritos: 4 }, despuesDeDecidir)).toBe('apagado');
    expect(estadoEvento({ ...base, inscritos: 5, seArmo: true }, despuesDeDecidir)).toBe('confirmado');
  });
  it('reglas de fuego: mínimo de 5 y presencial decide 24 h antes', () => {
    expect(MINIMO_EVENTO).toBe(MINIMO_DESCONOCIDOS);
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

describe('perfil en 1 minuto: logros de arranque', () => {
  const nada = { tieneFoto: false, intereses: ['musica'], comunidades: 0, yoTambien: 0 };
  const todo = { tieneFoto: true, intereses: ['musica', 'lectura', 'deporte'], comunidades: 1, yoTambien: 2 };

  it('sin nada hecho: los 4 pendientes, en orden', () => {
    const logros = logrosDeArranque(nada);
    expect(logros.map((l) => l.id)).toEqual(['foto', 'intereses', 'comunidad', 'yo-tambien']);
    expect(cuantosLogros(logros)).toBe(0);
    expect(perfilCompleto(logros)).toBe(false);
  });

  it('con todo: completo', () => {
    expect(perfilCompleto(logrosDeArranque(todo))).toBe(true);
  });

  it('intereses: hacen falta 3 que existan y sin repetir', () => {
    const conRepetidos = logrosDeArranque({ ...nada, intereses: ['musica', 'musica', 'inventado'] });
    expect(conRepetidos[1].hecho).toBe(false);
    expect(conRepetidos[1].pista).toContain('Llevás 1');
    expect(logrosDeArranque({ ...nada, intereses: todo.intereses })[1].hecho).toBe(true);
  });

  it('cada logro cuenta solo lo suyo', () => {
    expect(cuantosLogros(logrosDeArranque({ ...nada, tieneFoto: true }))).toBe(1);
    expect(cuantosLogros(logrosDeArranque({ ...nada, comunidades: 3 }))).toBe(1);
    expect(cuantosLogros(logrosDeArranque({ ...nada, yoTambien: 1 }))).toBe(1);
  });

  it('la portada usa solo áreas que existen, en el orden elegido y hasta el máximo', () => {
    expect(interesesDePortada(['lectura', 'nada', 'musica']).map((a) => a.id)).toEqual(['lectura', 'musica']);
    expect(interesesDePortada(['musica', 'lectura', 'deporte', 'arte', 'matematica', 'lenguaje']).length).toBeLessThanOrEqual(INTERESES_MAX);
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
    expect(muroAbierto({ tipo: 'abierta', miembros: 2 })).toBe(false);
    expect(muroAbierto({ tipo: 'abierta', miembros: 3 })).toBe(true);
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
  it.each(CASOS_DE_NUMEROS)('%j se guarda como %j', (escrito, guardado) => {
    expect(ocultarNumeros(escrito)).toBe(guardado);
  });
  it.each(CASOS_DE_CHATS)('%j manda a: %s', (escrito, aDonde) => {
    expect(buscarChatEnEnlace(escrito)).toBe(aDonde);
  });
  it.each(CASOS_DE_ENLACES_VIRTUALES)('el enlace de un virtual %j manda a: %s', (enlace, aDonde) => {
    expect(esEnlaceValido(enlace)).toBe(true);
    expect(buscarChatEnEnlace(enlace)).toBe(aDonde);
  });
  it.each(CASOS_DE_LO_QUE_HACE_FALTA)('lo que hace falta %j se guarda: %s', (cosa, seGuarda) => {
    expect(errorEnLoQueHaceFalta(cosa) === null).toBe(seGuarda);
  });
  it('los chats y grupos frenan con un mensaje que ofrece DORA', () => {
    expect(validarPublicacion({ texto: 'Mi grupo', enlace: 'chat.whatsapp.com/AbC123' }).enlace).toMatch(/el muro es solo de ustedes/);
    expect(validarPublicacion({ texto: 'Unite: t.me/fiestasgt', enlace: '' }).texto).toMatch(/el muro es solo de ustedes/);
    expect(validarPublicacion({ texto: 'Mi Insta', enlace: 'instagram.com/doragt' })).toEqual({});
  });
  it('el número no rebota: sale como [número oculto] y el resto se publica', () => {
    expect(prepararPublicacion({ texto: '  Info al 5555-1234 ', enlace: '' })).toEqual({ texto: 'Info al [número oculto]', enlace: '' });
    expect(validarPublicacion(prepararPublicacion({ texto: 'Info al 5555-1234', enlace: '' }))).toEqual({});
    const comunidad = prepararComunidad({ nombre: 'Catálogo Avon', area: 'arte', descripcion: 'Pedidos al 4123-4567', color: COLORES_COMUNIDAD[0], formaDeEntrar: 'abierta' });
    expect(comunidad.descripcion).toBe('Pedidos al [número oculto]');
    expect(validarComunidad(comunidad)).toEqual({});
  });
  it('mientras escribe, avisa suave del número y claro del grupo', () => {
    expect(avisoMientrasEscribe('escribime al 5555-1234')).toMatch(/Ese número no se va a ver/);
    expect(avisoMientrasEscribe('unite: chat.whatsapp.com/AbC123')).toMatch(/el muro es solo de ustedes/);
    expect(avisoMientrasEscribe('nos vemos el sábado a las 10:30')).toBeNull();
  });
});

describe('crear un evento', () => {
  const ahora = new Date('2026-10-20T12:00:00-06:00');
  const LUGAR = '11111111-1111-1111-1111-111111111111';
  const base: DatosEvento = {
    titulo: 'Práctica de guitarra', descripcion: '', modalidad: 'presencial', fecha: '2026-10-24', hora: '10:00',
    duracionMin: '120', minimo: '5', maximo: '', lugarId: LUGAR, puntoEncuentro: '', enlace: '', haceFalta: '', proposito: '', costo: 'gratis',
  };
  const validar = (d: Partial<DatosEvento>, pideProposito = false) => validarEvento({ ...base, ...d }, { pideProposito, ahora });

  it('la hora es de Guatemala y la decisión es 24 h antes (presencial) o 2 h (virtual)', () => {
    const inicia = aFechaGuatemala('2026-10-24', '10:00');
    expect(inicia?.toISOString()).toBe('2026-10-24T16:00:00.000Z');
    expect(decisionPara('presencial', inicia!).toISOString()).toBe('2026-10-23T16:00:00.000Z');
    expect(decisionPara('virtual', inicia!).toISOString()).toBe('2026-10-24T14:00:00.000Z');
    expect(fechaCorta(inicia!)).toBe('sáb 24 oct · 10:00');
  });
  it('un evento bien armado pasa', () => {
    expect(validar({})).toEqual({});
    expect(validar({ modalidad: 'virtual', lugarId: '', enlace: 'meet.google.com/abc-defg-hij' })).toEqual({});
  });
  it('"¿Hace falta algo?" es opcional; si se escribe, va corto y sin números ni enlaces', () => {
    expect(validar({ haceFalta: 'balón' })).toEqual({});
    expect(validar({ haceFalta: '2 balones' }).haceFalta).toBe('Sin números: solo qué hace falta, como "balón".');
    expect(validar({ haceFalta: 'un balón de fútbol número cinco' }).haceFalta).toBe('Máximo 24 letras.');
  });
  it('¿Cuánto gasto? es obligatorio: sin elegir o con un valor inventado no publica', () => {
    expect(validar({ costo: '' }).costo).toBe('Elegí cuánto se gasta más o menos.');
    expect(validar({ costo: 'caro' }).costo).toBe('Elegí cuánto se gasta más o menos.');
    expect(validar({ costo: 'medio' })).toEqual({});
  });
  it('acepta las 3 duraciones de los chips (1 h, 2 h, la tarde) y rechaza una inventada', () => {
    for (const d of DURACIONES_DE_RATO) expect(validar({ duracionMin: String(d.minutos) }).duracionMin).toBeUndefined();
    expect(validar({ duracionMin: '75' }).duracionMin).toBeDefined();
  });
  it('todo arranca con 5 y el cupo no puede ser menor que el mínimo', () => {
    expect(validar({ minimo: '3' }).minimo).toMatch(/5/);
    expect(validar({ minimo: '8', maximo: '6' }).maximo).toBeDefined();
  });
  it('un presencial necesita lugar del catálogo y más de un día de anticipación', () => {
    expect(validar({ lugarId: '' }).lugarId).toBeDefined();
    // Un lugar nuevo del mapa todavía no tiene id: se propone después de validar.
    expect(validarEvento({ ...base, lugarId: '' }, { pideProposito: false, lugarDelMapa: true, ahora }).lugarId).toBeUndefined();
    expect(validar({ fecha: '2026-10-21', hora: '09:00' }).fecha).toMatch(/más de un día/);
    expect(validar({ modalidad: 'virtual', lugarId: '', fecha: '2026-10-21', hora: '09:00' })).toEqual({});
  });
  it('el primer presencial pide propósito', () => {
    expect(validar({}, true).proposito).toBeDefined();
    expect(validar({ proposito: 'Practicar en grupo, para quienes están empezando' }, true)).toEqual({});
  });
  it('aquí nadie ve tu número, tampoco en un evento', () => {
    const listo = prepararEvento({ ...base, titulo: 'Guitarra 5555-1234', descripcion: 'info al 5555-1234', puntoEncuentro: 'mesa del fondo, 5555-1234' });
    expect(listo.titulo).toBe('Guitarra [número oculto]');
    expect(listo.puntoEncuentro).toBe('mesa del fondo, [número oculto]');
    expect(listo.descripcion).toBe('info al [número oculto]');
    expect(validar(listo)).toEqual({});
    expect(validar({ descripcion: 'unite: t.me/guitarragt' }).descripcion).toMatch(/grupo de chat|el muro es solo de ustedes/);
    expect(validar({ modalidad: 'virtual', lugarId: '', enlace: 'chat.whatsapp.com/abc' }).enlace).toMatch(/grupo de chat/);
  });
});

describe('editar unas ganas: qué y de qué se trata', () => {
  it('pide el mismo nombre y descripción que al crearlas', () => {
    expect(validarQueYDeQue({ titulo: 'Ajedrez en zona 10', descripcion: '' })).toEqual({});
    expect(validarQueYDeQue({ titulo: ' a ', descripcion: '' }).titulo).toMatch(/al menos 3/);
    expect(validarQueYDeQue({ titulo: 'Ajedrez', descripcion: 'x'.repeat(2001) }).descripcion).toMatch(/Máximo/);
    expect(validarQueYDeQue({ titulo: 'Ajedrez', descripcion: 'unite: t.me/ajedrezgt' }).descripcion).toMatch(/grupo de chat|el muro es solo de ustedes/);
  });
  it('un número en la descripción editada sale oculto', () => {
    expect(prepararQueYDeQue({ titulo: '  Ajedrez   sábado ', descripcion: ' Dudas al 5555-1234 ' }))
      .toEqual({ titulo: 'Ajedrez sábado', descripcion: 'Dudas al [número oculto]' });
    expect(prepararQueYDeQue({ titulo: 'Ajedrez', descripcion: '   ' }).descripcion).toBeNull();
  });
});

describe('lugares', () => {
  const base: DatosLugar = { nombre: 'Biblioteca de prueba', tipo: 'biblioteca', direccion: 'Dirección de prueba, zona 1', zona: 'Zona 1', seConsume: false };
  const validar = (cambios: Partial<DatosLugar>) => validarLugar({ ...base, ...cambios });

  it('un lugar completo pasa', () => {
    expect(validar({})).toEqual({});
  });

  it('el nombre va de 3 a 80 letras, sin contar espacios de más', () => {
    expect(validar({ nombre: '  ab  ' }).nombre).toBeDefined();
    expect(validar({ nombre: 'a'.repeat(81) }).nombre).toBeDefined();
    expect(validar({ nombre: 'Café' })).toEqual({});
  });

  it('el tipo tiene que ser uno de la base y la zona es obligatoria', () => {
    expect(validar({ tipo: 'casa' }).tipo).toBeDefined();
    expect(validar({ tipo: '' }).tipo).toBeDefined();
    expect(validar({ zona: '   ' }).zona).toBeDefined();
    expect(validar({ direccion: 'z1' }).direccion).toBeDefined();
  });

  it('se guarda sin espacios de más y lee la casilla de "se consume"', () => {
    expect(prepararLugar({ ...base, nombre: '  Café   de prueba ', zona: ' Zona 10 ' })).toMatchObject({ nombre: 'Café de prueba', zona: 'Zona 10' });
    const f = new FormData();
    f.set('nombre', 'Café de prueba'); f.set('tipo', 'cafe'); f.set('seConsume', 'si');
    expect(leerLugarDelFormulario(f)).toMatchObject({ nombre: 'Café de prueba', tipo: 'cafe', direccion: '', seConsume: true });
    expect(nombreDeTipo('cafe')).toBe('Café o restaurante');
    expect(nombreDeTipo('raro')).toBe('Lugar público');
  });
});

describe('lugares desde el mapa (OpenStreetMap)', () => {
  const photon = (cambios: Partial<NonNullable<ResultadoPhoton['properties']>> = {}, coordenadas = [-90.51, 14.62]): ResultadoPhoton => ({
    geometry: { coordinates: coordenadas },
    properties: {
      osm_type: 'N', osm_id: 123, osm_key: 'amenity', osm_value: 'cafe', name: 'Café de prueba',
      street: '6a avenida', housenumber: '1-23', district: 'Zona 10', city: 'Guatemala', countrycode: 'GT', ...cambios,
    },
  });

  it('un café del mapa se vuelve un lugar listo para proponer', () => {
    expect(lugarDesdePhoton(photon())).toEqual({
      osmId: 'node/123', nombre: 'Café de prueba', tipoOsm: 'amenity=cafe',
      direccion: '6a avenida 1-23, Zona 10, Guatemala', zona: 'Zona 10', latitud: 14.62, longitud: -90.51,
    });
  });

  it('solo tipos públicos con gente y encargado: nada de casas, calles ni oficinas', () => {
    expect(esTipoPublico('amenity=library')).toBe(true);
    expect(esTipoPublico('shop=mall')).toBe(true);
    expect(lugarDesdePhoton(photon({ osm_key: 'building', osm_value: 'house' }))).toBeNull();
    expect(lugarDesdePhoton(photon({ osm_key: 'highway', osm_value: 'residential' }))).toBeNull();
    expect(lugarDesdePhoton(photon({ osm_key: 'office', osm_value: 'company' }))).toBeNull();
  });

  it('sin nombre, fuera de Guatemala o sin id no entra', () => {
    expect(lugarDesdePhoton(photon({ name: undefined }))).toBeNull();
    expect(lugarDesdePhoton(photon({ countrycode: 'MX' }))).toBeNull();
    expect(lugarDesdePhoton(photon({}, [-99.13, 19.43]))).toBeNull();
    expect(lugarDesdePhoton(photon({ osm_type: undefined }))).toBeNull();
  });

  it('si el mapa no trae calle, la dirección usa lo que sepa', () => {
    expect(lugarDesdePhoton(photon({ street: undefined, housenumber: undefined, osm_type: 'W' }))).toMatchObject({
      osmId: 'way/123', direccion: 'Zona 10, Guatemala',
    });
  });

  it('no repite el mismo lugar', () => {
    expect(lugaresDesdePhoton([photon(), photon(), photon({ osm_id: 9 })]).map((l) => l.osmId)).toEqual(['node/123', 'node/9']);
  });

  it('lo que llega del formulario se vuelve a revisar', () => {
    const bueno = lugarDesdePhoton(photon()) as LugarDelMapa;
    const f = new FormData();
    f.set('lugarDelMapa', JSON.stringify(bueno));
    expect(leerLugarDelMapa(f)).toEqual(bueno);
    f.set('lugarDelMapa', JSON.stringify({ ...bueno, tipoOsm: 'building=house' }));
    expect(leerLugarDelMapa(f)).toBeNull();
    f.set('lugarDelMapa', '{roto');
    expect(leerLugarDelMapa(f)).toBeNull();
    expect(esLugarDelMapaValido({ ...bueno, osmId: 'casa/1' })).toBe(false);
  });

  it('quien revisa ve el lugar en el mapa, solo con un id de OpenStreetMap válido', () => {
    expect(enlaceEnMapa('way/456')).toBe('https://www.openstreetmap.org/way/456');
    expect(enlaceEnMapa('javascript:alert(1)')).toBeNull();
    expect(enlaceEnMapa(null)).toBeNull();
  });

  it('nombres para la gente y búsqueda sin tildes', () => {
    expect(nombreDeTipoOsm('shop=mall')).toBe('Centro comercial');
    expect(nombreDeTipoOsm(null)).toBe('Lugar público');
    expect(normalizarBusqueda('  Café   CAYALÁ ')).toBe('cafe cayala');
  });
});

describe('revisión del primer presencial (regla de fuego 3)', () => {
  const creado = new Date('2026-10-26T10:00:00Z');
  const despues = (horas: number) => new Date(creado.getTime() + horas * 3_600_000);

  it('recién llegado: quedan las 24 h', () => {
    expect(esperaDeRevision(creado, despues(0.5))).toEqual({ horas: 0, vencida: false, texto: 'Recién llegó · quedan 24 h' });
  });
  it('cuenta las horas completas que lleva esperando', () => {
    expect(esperaDeRevision(creado, despues(5.9))).toEqual({ horas: 5, vencida: false, texto: 'Esperando 5 h · quedan 19 h' });
  });
  it('a las 24 h ya se pasó de la promesa', () => {
    expect(esperaDeRevision(creado, despues(24)).vencida).toBe(true);
    expect(esperaDeRevision(creado, despues(30)).texto).toBe('Esperando 30 h · ya pasó de 24 h');
  });
  it('un reloj atrasado nunca da horas negativas', () => {
    expect(esperaDeRevision(creado, despues(-2)).horas).toBe(0);
  });
});

describe('ids', () => {
  it('acepta un uuid y rechaza lo demás', () => {
    expect(esIdValido('3f2b8c1e-9a4d-4e7f-8b6a-1c2d3e4f5a6b')).toBe(true);
    expect(esIdValido('ajedrez')).toBe(false);
    expect(esIdValido("1' or '1'='1")).toBe(false);
  });
});

describe('mi semana', () => {
  const ahora = new Date('2026-11-02T09:00:00-06:00'); // lunes 2 nov, 9:00 en Guatemala
  const enHoras = (h: number) => new Date(ahora.getTime() + h * 3_600_000);
  const ganas = (id: string, iniciaEnHoras: number, inscritos: number, cambios: Partial<EventoParaReglas> = {}) => ({
    id, modalidad: 'presencial' as const, iniciaEn: enHoras(iniciaEnHoras), duracionMin: 120,
    cierraEn: enHoras(iniciaEnHoras - 24), minimo: 5, maximo: null, cancelado: false, inscritos, ...cambios,
  });

  it('dice hoy, mañana o la fecha, en hora de Guatemala', () => {
    expect(cuandoEs(enHoras(6), ahora)).toBe('Hoy a las 15:00');
    expect(cuandoEs(enHoras(16), ahora)).toBe('Mañana a las 01:00');
    expect(cuandoEs(enHoras(14.5), ahora)).toBe('Hoy a las 23:30');
    expect(cuandoEs(enHoras(72), ahora)).toBe('jue 5 nov · 09:00');
  });

  it('separa lo que ya se armó de lo que todavía espera, en orden de fecha', () => {
    const lista = [
      ganas('tarde', 60, 2),
      ganas('armada', 30, 5),
      ganas('pronto', 48, 3),
      ganas('apagada', 6, 2, { cierraEn: enHoras(-18) }),
      ganas('cancelada', 50, 5, { cancelado: true }),
      ganas('terminada', -5, 6),
    ];
    const { seArmo, porArmarse } = agruparMiSemana(lista, ahora);
    expect(seArmo.map((e) => e.id)).toEqual(['armada']);
    expect(porArmarse.map((e) => e.id)).toEqual(['pronto', 'tarde']);
  });

  it('una semana sin ganas queda vacía, sin errores', () => {
    expect(agruparMiSemana([], ahora)).toEqual({ seArmo: [], porArmarse: [] });
  });

  it('solo están publicadas las que no necesitaban revisión o ya la aprobaron', () => {
    expect(estaPublicada('no_requiere')).toBe(true);
    expect(estaPublicada('aprobada')).toBe(true);
    expect(estaPublicada('pendiente')).toBe(false);
    expect(estaPublicada('rechazada')).toBe(false);
  });
});

describe('avisos', () => {
  it('cada aviso dice el hecho, sin pronombres', () => {
    expect(textoDeAviso('faltan_2', 'Ajedrez')).toBe('Faltan 2 para Ajedrez');
    expect(textoDeAviso('se_armo', 'Ajedrez')).toBe('Se armó: Ajedrez');
    expect(textoDeAviso('otra_vez', 'Ajedrez')).toBe('Otra vez: Ajedrez');
    expect(textoDeAviso('hay_dia', 'Ajedrez')).toBe('Ya hay día para Ajedrez: ¿vas?');
    expect(textoDeAviso('lugar_respondio', 'Ajedrez')).toBe('El lugar respondió sobre Ajedrez');
    expect(textoDeAviso('primer_recuerdo', 'Ajedrez')).toBe('Ya hay fotos de Ajedrez');
    expect(textoDeAviso('aprobada', 'Ajedrez')).toBe('Ganas aprobadas: Ajedrez');
    expect(textoDeAviso('rechazada', 'Ajedrez')).toBe('No se publicaron: Ajedrez');
    expect(textoDeAviso('bienvenida', 'Ajedrez')).toBe('Te dieron la bienvenida en Ajedrez. Ya sos parte de la comunidad.');
    expect(textoDeAviso('por_tu_invitacion', 'Ajedrez', 'Mario R.')).toBe('Mario R. se sumó por tu invitación a Ajedrez.');
    expect(textoDeAviso('seguis_yendo', 'Ajedrez')).toBe('¿Seguís yendo mañana a Ajedrez?');
    expect(textoDeAviso('quedaron_pocos', 'Ajedrez')).toBe('Quedaron pocos en Ajedrez. Traé a alguien o probemos otro día.');
    expect(textoDeAviso('no_encuentra_lugar', 'Ajedrez', 'Ana R.')).toBe('Ana R. no encuentra el lugar de Ajedrez.');
    expect(textoDeAviso('cancelada', 'Ajedrez')).toBe('Se canceló: Ajedrez');
    expect(textoDeAviso('raro', 'Ajedrez')).toBe('Ajedrez');
  });
  it('la campana muestra hasta 9+ y nada si no hay', () => {
    expect(numeroDeCampana(0)).toBeNull();
    expect(numeroDeCampana(3)).toBe('3');
    expect(numeroDeCampana(12)).toBe('9+');
  });
});

describe('Cerca: ganas por armarse que te pueden gustar', () => {
  const ahora = new Date('2026-11-02T09:00:00-06:00');
  const enDias = (d: number) => new Date(ahora.getTime() + d * 86_400_000);
  const afinidad = { misComunidades: new Set(['mia']), intereses: ['ajedrez', 'musica'] };
  const ganas = (id: string, comunidadId: string | null, area: string | null, dias: number, inscritos = 1, cambios: Partial<GanasParaCerca> = {}) => ({
    id, comunidadId, area, modalidad: 'presencial' as const, iniciaEn: enDias(dias), duracionMin: 120,
    cierraEn: enDias(dias - 1), minimo: 5, maximo: null, cancelado: false, inscritos, ...cambios,
  });

  it('tu comunidad pesa más que tu interés, y tu interés más que la fecha', () => {
    const tuya = puntajeCerca(ganas('a', 'mia', null, 10), afinidad, ahora);
    const interes = puntajeCerca(ganas('b', 'otra', 'ajedrez', 2), afinidad, ahora);
    const nada = puntajeCerca(ganas('c', 'otra', 'baile', 2), afinidad, ahora);
    expect(tuya).toBeGreaterThan(interes);
    expect(interes).toBeGreaterThan(nada);
  });

  it('solo entran las que todavía se pueden armar: nada armado, apagado, cancelado ni pasado', () => {
    const lista = [
      ganas('viva', 'mia', null, 3),
      ganas('armada', 'mia', null, 3, 5),
      ganas('apagada', 'mia', null, 0.5, 2, { cierraEn: enDias(-0.5) }),
      ganas('cancelada', 'mia', null, 3, 1, { cancelado: true }),
      ganas('pasada', 'mia', null, -2),
    ];
    expect(elegirCerca(lista, afinidad, ahora).map((e) => e.id)).toEqual(['viva']);
  });

  it('hasta 10: ~8 de lo tuyo y 2 distintas', () => {
    const lista = [
      ...Array.from({ length: 12 }, (_, i) => ganas(`m${i}`, 'mia', null, 2 + i)),
      ...Array.from({ length: 5 }, (_, i) => ganas(`d${i}`, 'otra', 'baile', 2 + i)),
    ];
    const elegidas = elegirCerca(lista, afinidad, ahora);
    expect(elegidas).toHaveLength(CERCA_MAXIMO);
    expect(elegidas.filter((e) => e.id.startsWith('d'))).toHaveLength(2);
  });

  it('si no hay suficientes de lo tuyo, completa con distintas', () => {
    const lista = [ganas('m', 'mia', null, 2), ...Array.from({ length: 4 }, (_, i) => ganas(`d${i}`, 'otra', 'baile', 2 + i))];
    expect(elegirCerca(lista, afinidad, ahora).map((e) => e.id)).toEqual(['m', 'd0', 'd1', 'd2', 'd3']);
  });

  it('sin ganas, Cerca queda vacía sin errores', () => {
    expect(elegirCerca([], afinidad, ahora)).toEqual([]);
  });

  it('entre las de tu zona, primero las que caen en una hora de DORA, sin esconder las demás', () => {
    const enZona = (e: ReturnType<typeof ganas>, zona: string) => ({ ...e, zona });
    const sabado10 = new Date('2026-11-07T10:00:00-06:00');
    const lista = [
      enZona(ganas('antes', 'mia', null, 2), 'Zona 1'),
      enZona(ganas('en-hora', 'mia', null, 0, 1, { iniciaEn: sabado10, cierraEn: enDias(4) }), 'Zona 1'),
      enZona(ganas('otra-zona', 'mia', null, 0, 1, { iniciaEn: sabado10, cierraEn: enDias(4) }), 'Mixco'),
    ];
    const horasDora = [{ diaSemana: 6, hora: '10:00' }];
    expect(elegirCerca(lista, { ...afinidad, zona: 'Zona 1', horasDora }, ahora).map((e) => e.id)).toEqual(['en-hora', 'antes', 'otra-zona']);
  });

  it('sin horas de DORA en tu zona, Cerca ordena igual que siempre', () => {
    const lista = [ganas('pronto', 'mia', null, 2), ganas('luego', 'mia', null, 5)].map((e) => ({ ...e, zona: 'Zona 1' }));
    const conAfinidad = { ...afinidad, zona: 'Zona 1' };
    expect(elegirCerca(lista, { ...conAfinidad, horasDora: [] }, ahora)).toEqual(elegirCerca(lista, conAfinidad, ahora));
    expect(elegirCerca(lista, conAfinidad, ahora).map((e) => e.id)).toEqual(['pronto', 'luego']);
  });

  it('con tu zona, las ganas de tu zona salen primero; sin zona, el orden de antes', () => {
    const lista = [ganas('lejos', 'mia', null, 2), ganas('aqui', 'mia', null, 9, 1, { zona: 'zona 10' }), ganas('otra', 'otra', 'baile', 2, 1, { zona: 'Zona 10' })];
    expect(elegirCerca(lista, { ...afinidad, zona: 'Zona 10' }, ahora).map((e) => e.id)).toEqual(['aqui', 'lejos', 'otra']);
    expect(elegirCerca(lista, afinidad, ahora).map((e) => e.id)).toEqual(['lejos', 'aqui', 'otra']);
  });

  describe('primeras ganas de tu zona (quien llega sin ganas)', () => {
    const z10 = { zona: 'Zona 10' };
    it('ordenParaRecienLlegado: tu zona primero, luego las más cerca de 5, luego la fecha', () => {
      const lista = [
        ganas('lejos4', 'otra', null, 2, 4, { zona: 'Zona 1' }),
        ganas('aqui2', 'otra', null, 2, 2, z10),
        ganas('aqui4tarde', 'otra', null, 6, 4, z10),
        ganas('aqui4pronto', 'otra', null, 3, 4, z10),
      ];
      expect(ordenParaRecienLlegado(lista, 'Zona 10', ahora).map((e) => e.id)).toEqual(['aqui4pronto', 'aqui4tarde', 'aqui2', 'lejos4']);
    });

    it('las armadas, cerradas o pasadas no entran', () => {
      const lista = [
        ganas('viva', 'otra', null, 3, 1, z10),
        ganas('armada', 'otra', null, 3, 5, z10),
        ganas('cerrada', 'otra', null, 0.5, 2, { ...z10, cierraEn: enDias(-0.5) }),
        ganas('pasada', 'otra', null, -2, 1, z10),
      ];
      expect(ordenParaRecienLlegado(lista, 'Zona 10', ahora).map((e) => e.id)).toEqual(['viva']);
    });

    it('el bloque: solo de tu zona y hasta 3; sin zona o sin ganas en tu zona, nada', () => {
      const lista = [ganas('lejos', 'otra', null, 2, 4, { zona: 'Zona 1' }), ...Array.from({ length: 5 }, (_, i) => ganas(`a${i}`, 'otra', null, 2 + i, 1, z10))];
      expect(primerasDeTuZona(lista, 'Zona 10', ahora).map((e) => e.id)).toEqual(['a0', 'a1', 'a2']);
      expect(primerasDeTuZona(lista, 'Zona 10', ahora)).toHaveLength(PRIMERAS_DE_TU_ZONA);
      expect(primerasDeTuZona(lista, null, ahora)).toEqual([]);
      expect(primerasDeTuZona(lista, 'Mixco', ahora)).toEqual([]);
    });
  });
});

describe('zonas', () => {
  it('lista cerrada: 18 zonas de la ciudad y 5 municipios', () => {
    expect(ZONAS).toHaveLength(23);
    expect(ZONAS).toContain('Zona 18');
    expect(ZONAS).toContain('Antigua');
  });
  it('del selector solo entra una zona de la lista; lo demás es "sin zona"', () => {
    expect(leerZona(' Mixco ')).toBe('Mixco');
    expect(leerZona('')).toBeNull();
    expect(leerZona('5a calle 1-23')).toBeNull();
    expect(leerZona(null)).toBeNull();
  });
  it('misma zona sin importar mayúsculas ni espacios; sin una de las dos, no', () => {
    expect(esDeTuZona(' zona  10', 'Zona 10')).toBe(true);
    expect(esDeTuZona('Zona 1', 'Zona 10')).toBe(false);
    expect(esDeTuZona(null, 'Zona 10')).toBe(false);
    expect(esDeTuZona('Zona 10', null)).toBe(false);
  });
});

describe('"Ya llegué"', () => {
  const inicia = new Date('2026-11-07T10:00:00-06:00');
  const minutos = (m: number) => new Date(inicia.getTime() + m * 60_000);

  it('se puede marcar desde 30 min antes hasta 1 h después', () => {
    expect(estaEnVentanaDeLlegada(inicia, minutos(-31))).toBe(false);
    expect(estaEnVentanaDeLlegada(inicia, minutos(-30))).toBe(true);
    expect(estaEnVentanaDeLlegada(inicia, minutos(0))).toBe(true);
    expect(estaEnVentanaDeLlegada(inicia, minutos(60))).toBe(true);
    expect(estaEnVentanaDeLlegada(inicia, minutos(61))).toBe(false);
  });

  it('muestra nombre e inicial, nunca el nombre completo', () => {
    expect(nombreConInicial('Ana María Pérez')).toBe('Ana P.');
    expect(nombreConInicial('  luis   rivas ')).toBe('luis R.');
    expect(nombreConInicial('Cata')).toBe('Cata');
    expect(textoYaEstanAqui([{ nombre: 'Ana Pérez', verificada: true }, { nombre: 'Luis Rivas' }])).toBe('Ya están aquí: Ana P. ✓, Luis R.');
    expect(textoYaEstanAqui([{ nombre: 'Ana Pérez' }])).toBe('Ya está aquí: Ana P.');
    expect(textoYaEstanAqui([])).toBeNull();
  });
});

describe('cuando faltan pocas', () => {
  const ahora = new Date('2026-11-02T09:00:00-06:00');
  const enHoras = (h: number) => new Date(ahora.getTime() + h * 3_600_000);
  const ganas = (inscritos: number, cambios: Partial<EventoParaReglas> = {}): EventoParaReglas => ({
    modalidad: 'presencial', iniciaEn: enHoras(72), duracionMin: 120, cierraEn: enHoras(48), minimo: 5, maximo: null,
    cancelado: false, inscritos, ...cambios,
  });

  it('a quien ya va, con 1 o 2 por llegar, le sale "Traé a alguien"', () => {
    expect(tarjetaFaltanPocas(ganas(3), true, ahora)).toBe(2);
    expect(tarjetaFaltanPocas(ganas(4), true, ahora)).toBe(1);
  });

  it('no sale si no vas, si faltan más, si ya se armó o si ya se decidió', () => {
    expect(tarjetaFaltanPocas(ganas(3), false, ahora)).toBeNull();
    expect(tarjetaFaltanPocas(ganas(2), true, ahora)).toBeNull();
    expect(tarjetaFaltanPocas(ganas(5), true, ahora)).toBeNull();
    expect(tarjetaFaltanPocas(ganas(3, { cierraEn: enHoras(-1) }), true, ahora)).toBeNull();
  });

  it('si ya se armó y alguien dijo "No puedo" después de la decisión, también sale (falta 1)', () => {
    const corta = ganas(4, { cierraEn: enHoras(-1), seArmo: true });
    expect(tarjetaFaltanPocas(corta, true, ahora)).toBe(1);
    expect(tarjetaFaltanPocas(corta, false, ahora)).toBeNull();
  });

  it('el mensaje dice la zona, nunca el lugar exacto, y trae el enlace', () => {
    const texto = textoTraeAAlguien({ titulo: 'Ajedrez', iniciaEn: new Date('2026-11-07T10:00:00-06:00'), zona: 'Zona 10', faltan: 2, url: 'https://dora/eventos/1' });
    expect(texto).toBe('Faltan 2 para armar Ajedrez el sáb 7 nov · 10:00 en Zona 10. ¿Te sumás? https://dora/eventos/1');
    expect(textoTraeAAlguien({ titulo: 'Ajedrez', iniciaEn: new Date('2026-11-07T10:00:00-06:00'), zona: null, faltan: 1, url: 'u' })).toMatch(/^Falta 1 para armar Ajedrez el sáb 7 nov · 10:00\. /);
  });
});

describe('"Avisale al lugar"', () => {
  const ahora = new Date('2026-11-14T12:00:00-06:00');
  const enHoras = (h: number) => new Date(ahora.getTime() + h * 3_600_000);
  const ganas = (inscritos: number, cambios: Partial<EventoParaReglas> = {}): EventoParaReglas => ({
    modalidad: 'presencial', iniciaEn: enHoras(48), duracionMin: 120, cierraEn: enHoras(24), minimo: 5, maximo: null, cancelado: false, inscritos, ...cambios,
  });

  it('solo quien organiza, en persona y ya armadas', () => {
    expect(puedeAvisarAlLugar(ganas(5), true, ahora)).toBe(true);
    expect(puedeAvisarAlLugar(ganas(8, { maximo: 8 }), true, ahora)).toBe(true);
    expect(puedeAvisarAlLugar(ganas(5), false, ahora)).toBe(false);
    expect(puedeAvisarAlLugar(ganas(4), true, ahora)).toBe(false);
    expect(puedeAvisarAlLugar(ganas(5, { modalidad: 'virtual' }), true, ahora)).toBe(false);
    expect(puedeAvisarAlLugar(ganas(5, { cancelado: true }), true, ahora)).toBe(false);
    expect(puedeAvisarAlLugar(ganas(5, { iniciaEn: enHoras(-5) }), true, ahora)).toBe(false);
  });

  it('dice cuántos, día, hora y lugar, y ningún nombre aunque se lo pasen', () => {
    const conNombres = { cantidad: 6, iniciaEn: new Date('2026-11-19T19:00:00-06:00'), lugar: '  Café   Barista Zona 10 ', organizador: 'Ana López', quienesVan: ['Luis Pérez'] };
    const texto = textoAvisoLugar(conNombres);
    expect(texto).toBe('Hola, somos 6 personas de DORA y nos vamos a juntar el jue 19 nov a las 19:00 en Café Barista Zona 10. ¿Nos pueden guardar una mesa? Gracias.');
    expect(texto).not.toMatch(/Ana|López|Luis|Pérez/);
  });
});

describe('punto de encuentro', () => {
  it('es opcional; si se escribe, va de 3 a 120 letras', () => {
    expect(validarPuntoEncuentro('')).toBeNull();
    expect(validarPuntoEncuentro('   ')).toBeNull();
    expect(validarPuntoEncuentro('ok')).toMatch(/3 letras/);
    expect(validarPuntoEncuentro('a'.repeat(121))).toMatch(/120/);
    expect(validarPuntoEncuentro('En la entrada, mesa con el tablero amarillo')).toBeNull();
  });
  it('un chat o un grupo frena con el mensaje amable (igual que la base)', () => {
    expect(validarPuntoEncuentro('Nos vemos en t.me/fiestasgt')).toMatch(/el muro es solo de ustedes/);
    expect(validarPuntoEncuentro('Avisame por wa.me/50255551234')).toMatch(/seguí la plática aquí/);
  });
  it('se guarda sin espacios de más y sin números de teléfono', () => {
    expect(prepararPuntoEncuentro('  En la   entrada  ')).toBe('En la entrada');
    expect(prepararPuntoEncuentro('llamame al 5555-1234')).toBe('llamame al [número oculto]');
  });
});

describe('"Ya llegué" verificado en el teléfono', () => {
  const cafe = { lat: 14.6, lon: -90.51 };
  /** Un punto a `metros` al norte del café (en un meridiano, la distancia es exacta). */
  const alNorte = (metros: number) => cafe.lat + (metros / 6_371_000) * (180 / Math.PI);

  it('mide distancias en metros', () => {
    expect(distanciaEnMetros(cafe.lat, cafe.lon, cafe.lat, cafe.lon)).toBe(0);
    expect(distanciaEnMetros(cafe.lat, cafe.lon, alNorte(1000), cafe.lon)).toBeCloseTo(1000, 3);
  });

  it('a 149 m sí cuenta como llegada; a 151 m, no', () => {
    expect(estaCercaDelLugar(alNorte(149), cafe.lon, cafe.lat, cafe.lon)).toBe(true);
    expect(estaCercaDelLugar(alNorte(151), cafe.lon, cafe.lat, cafe.lon)).toBe(false);
  });
});

describe('¿Repetimos?', () => {
  const ganas = { iniciaEn: new Date('2026-11-07T10:00:00-06:00'), duracionMin: 120, cancelado: false };
  const a = (texto: string) => new Date(`2026-11-07T${texto}:00-06:00`);

  it('se vota solo después de que terminan y solo si llegaste', () => {
    expect(puedeVotarRepetir(ganas, true, a('11:59'))).toBe(false);
    expect(puedeVotarRepetir(ganas, true, a('12:00'))).toBe(true);
    expect(puedeVotarRepetir(ganas, false, a('15:00'))).toBe(false);
    expect(puedeVotarRepetir({ ...ganas, cancelado: true }, true, a('15:00'))).toBe(false);
  });

  it('quien organiza ve solo cuántos, en palabras', () => {
    expect(textoQuierenRepetir(0)).toBeNull();
    expect(textoQuierenRepetir(1)).toBe('1 persona quiere repetir');
    expect(textoQuierenRepetir(4)).toBe('4 quieren repetir');
  });
});

describe('repetir con un toque', () => {
  const sabado = new Date('2026-11-07T10:00:00-06:00');
  const ganas = { titulo: 'Ajedrez', descripcion: null, modalidad: 'presencial' as const, iniciaEn: sabado, duracionMin: 120, minimo: 5, maximo: 8, lugarId: '11111111-1111-1111-1111-111111111111' };

  it('se propone con 3 o más "Repetimos"', () => {
    expect(debeProponerRepetir(2)).toBe(false);
    expect(debeProponerRepetir(3)).toBe(true);
    expect(debeProponerRepetir(null)).toBe(false);
    expect(textoPropuestaRepetir(sabado)).toBe('Varios quieren repetir. ¿Lo armamos el próximo sábado a la misma hora?');
  });

  it('copia qué, dónde y la hora, una semana después', () => {
    expect(copiarGanasParaRepetir(ganas, new Date('2026-11-08T09:00:00-06:00'))).toEqual({
      titulo: 'Ajedrez', descripcion: '', modalidad: 'presencial', fecha: '2026-11-14', hora: '10:00',
      duracionMin: '120', minimo: '5', maximo: '8', lugarId: ganas.lugarId,
    });
  });

  it('copia cuánto se gasta si lo tenía; si eran viejas, lo deja para elegir', () => {
    expect(copiarGanasParaRepetir({ ...ganas, costo: 'poco' }, new Date('2026-11-08T09:00:00-06:00')).costo).toBe('poco');
    expect(copiarGanasParaRepetir({ ...ganas, costo: null }, new Date('2026-11-08T09:00:00-06:00')).costo).toBeUndefined();
  });

  it('si esa semana ya no da tiempo para decidir, propone la siguiente', () => {
    expect(copiarGanasParaRepetir(ganas, new Date('2026-11-13T12:00:00-06:00')).fecha).toBe('2026-11-21');
    // Unas virtuales que se armaron con 2 se repiten pidiendo lo que acepta el formulario.
    expect(copiarGanasParaRepetir({ ...ganas, modalidad: 'virtual', minimo: 2 }, new Date('2026-11-08T09:00:00-06:00')).minimo).toBe(String(MINIMO_EVENTO));
  });
});

describe('cómo se entra a una comunidad', () => {
  const c = (formaDeEntrar: string, miembros: number) => ({ tipo: 'abierta' as const, miembros, formaDeEntrar });

  it('abierta: siempre con Unirme', () => {
    expect(puedeUnirseDirecto(c('abierta', 12))).toBe(true);
  });
  it('las demás: Unirme solo mientras no nace (fundadores)', () => {
    expect(puedeUnirseDirecto(c('primer_encuentro', 2))).toBe(true);
    expect(puedeUnirseDirecto(c('primer_encuentro', 3))).toBe(false);
    expect(puedeUnirseDirecto(c('invitacion', 9))).toBe(false);
  });
  it('sin Unirme, siempre se dice el camino', () => {
    expect(textoFormaDeEntrar('primer_encuentro')).toMatch(/Vení a unas ganas/);
    expect(textoFormaDeEntrar('invitacion')).toMatch(/enlace de alguien que ya está/);
    expect(textoFormaDeEntrar('abierta')).toBeNull();
    expect(esFormaDeEntrar('invitacion')).toBe(true);
    expect(esFormaDeEntrar('secreta')).toBe(false);
  });
  it('con el enlace de un miembro, solo en comunidades abiertas ya nacidas "Con invitación"', () => {
    expect(seEntraConInvitacion(c('invitacion', 3))).toBe(true);
    expect(seEntraConInvitacion(c('invitacion', 2))).toBe(false);
    expect(seEntraConInvitacion(c('primer_encuentro', 9))).toBe(false);
    expect(seEntraConInvitacion({ tipo: 'institucion', miembros: 30, formaDeEntrar: 'invitacion' })).toBe(false);
  });
});

describe('"Te recibe Luis"', () => {
  const inicia = new Date('2026-11-07T10:00:00-06:00');
  const a = (texto: string) => new Date(`2026-11-07T${texto}:00-06:00`);

  it('sale cerca de la hora: de 2 h antes a 1 h después de que termina', () => {
    expect(estaCercaDeLaHora(inicia, 120, a('07:59'))).toBe(false);
    expect(estaCercaDeLaHora(inicia, 120, a('08:00'))).toBe(true);
    expect(estaCercaDeLaHora(inicia, 120, a('13:00'))).toBe(true);
    expect(estaCercaDeLaHora(inicia, 120, a('13:01'))).toBe(false);
  });

  it('primera vez = ningún encuentro anterior en esa comunidad', () => {
    expect(esPrimeraVez(0)).toBe(true);
    expect(esPrimeraVez(1)).toBe(false);
  });

  it('dice quién recibe, con nombre e inicial, y avisa la primera vez', () => {
    expect(textoTeRecibe('Luis Rivas')).toBe('Te recibe Luis R.');
    expect(textoPrimeraVez('Luis Rivas')).toBe('Es tu primera vez: Luis sabe que venís.');
  });
});

describe('"Se llenó. Armá otra igual"', () => {
  const ahora = new Date('2026-11-02T09:00:00-06:00');
  const sabado = new Date('2026-11-07T10:00:00-06:00');
  const llenas = {
    titulo: 'Ajedrez en el parque', descripcion: 'Traé tablero', comunidadId: 'ajedrez', revision: 'no_requiere', lugarId: 'parque',
    modalidad: 'presencial' as const, iniciaEn: sabado, duracionMin: 120, cierraEn: new Date(sabado.getTime() - 86_400_000),
    minimo: 5, maximo: 6, cancelado: false, inscritos: 6, costo: null,
  };
  const afuera = { voy: false, organizo: false };

  it('se ofrece a quien se quedó afuera de unas ganas llenas de una comunidad', () => {
    expect(puedeArmarOtraIgual(llenas, afuera, ahora)).toBe(true);
  });

  it('no a quien va u organiza, ni si no están llenas, sin comunidad o sin publicar', () => {
    expect(puedeArmarOtraIgual(llenas, { voy: true, organizo: false }, ahora)).toBe(false);
    expect(puedeArmarOtraIgual(llenas, { voy: false, organizo: true }, ahora)).toBe(false);
    expect(puedeArmarOtraIgual({ ...llenas, inscritos: 5 }, afuera, ahora)).toBe(false);
    expect(puedeArmarOtraIgual({ ...llenas, comunidadId: null }, afuera, ahora)).toBe(false);
    expect(puedeArmarOtraIgual({ ...llenas, revision: 'pendiente' }, afuera, ahora)).toBe(false);
  });

  it('no si ya no da tiempo de que las nuevas junten su mínimo antes de decidir', () => {
    expect(puedeArmarOtraIgual(llenas, afuera, new Date(sabado.getTime() - 3_600_000))).toBe(false);
  });

  it('el borrador es lo mismo, el mismo día y a la misma hora; sin lugar si salió del catálogo', () => {
    const borrador = borradorDeOtraMesa(llenas, new Set(['parque']));
    expect(borrador).toMatchObject({ titulo: 'Ajedrez en el parque', fecha: '2026-11-07', hora: '10:00', minimo: '5', maximo: '6', lugarId: 'parque' });
    expect(borradorDeOtraMesa(llenas, new Set()).lugarId).toBe('');
  });
});

describe('"Ya hay unas ganas así"', () => {
  const ahora = new Date('2026-11-02T09:00:00-06:00');
  const sabado = new Date('2026-11-07T10:00:00-06:00');
  const enDias = (d: number) => new Date(sabado.getTime() + d * 86_400_000);
  const ganas = (id: string, dias: number, cambios: Partial<EventoParaReglas & { comunidadId: string | null }> = {}) => ({
    id, comunidadId: 'ajedrez', modalidad: 'presencial' as const, iniciaEn: enDias(dias), duracionMin: 120,
    cierraEn: new Date(enDias(dias).getTime() - 86_400_000), minimo: 5, maximo: null, cancelado: false, inscritos: 2, ...cambios,
  });

  it('encuentra las de la misma comunidad, a ±7 días, que todavía se pueden armar', () => {
    const lista = [
      ganas('domingo', 1),
      ganas('lejos', 9),
      ganas('otra-comunidad', 1, { comunidadId: 'baile' }),
      ganas('armada', 1, { inscritos: 5 }),
      ganas('cancelada', 1, { cancelado: true }),
      ganas('martes', 3),
    ];
    expect(ganasParecidas(lista, 'ajedrez', sabado, ahora).map((e) => e.id)).toEqual(['domingo', 'martes']);
  });

  it('máximo 2, las más cercanas a la fecha primero', () => {
    const lista = [ganas('a', -5), ganas('b', 2), ganas('c', -1)];
    expect(ganasParecidas(lista, 'ajedrez', sabado, ahora).map((e) => e.id)).toEqual(['c', 'b']);
  });

  it('sin parecidas, el flujo sigue igual', () => {
    expect(ganasParecidas([], 'ajedrez', sabado, ahora)).toEqual([]);
  });
});

describe('"Te invitó Ana"', () => {
  it('el código son 8 letras y números al azar, sin ids', () => {
    const codigo = crearCodigoInvitacion();
    expect(codigo).toMatch(/^[a-z0-9]{8}$/);
    expect(codigoInvitacionValido(codigo)).toBe(true);
    expect(crearCodigoInvitacion(() => 0)).toBe('aaaaaaaa');
  });
  it('solo acepta códigos con esa forma', () => {
    expect(codigoInvitacionValido('abcd2345')).toBe(true);
    expect(codigoInvitacionValido('ABCD2345')).toBe(false);
    expect(codigoInvitacionValido('11111111-1111-1111-1111-111111111111')).toBe(false);
    expect(codigoInvitacionValido(undefined)).toBe(false);
  });
  it('el enlace lleva solo el código y la línea dice quién ya está', () => {
    expect(enlaceConInvitacion('https://dora/eventos/1', 'abcd2345')).toBe('https://dora/eventos/1?de=abcd2345');
    expect(enlaceConInvitacion('https://dora/eventos/1', null)).toBe('https://dora/eventos/1');
    expect(textoTeInvito('Ana M.')).toBe('Te invitó Ana M. · ya está dentro');
  });
});

describe('"Van juntos"', () => {
  it('dice con quién vas, sin conteos', () => {
    expect(textoVanJuntos(['Mario R.'])).toBe('Van juntos · Mario R.');
    expect(textoVanJuntos(['Mario R.', 'Ana M.'])).toBe('Van juntos · Mario R., Ana M.');
    expect(textoVanJuntos([])).toBeNull();
  });
});

describe('volver a las ganas o a la comunidad después de entrar', () => {
  const ganas = '/eventos/11111111-1111-1111-1111-111111111111';
  it('acepta solo la página de unas ganas, con o sin código', () => {
    expect(destinoSeguro(ganas)).toBe(ganas);
    expect(destinoSeguro(`${ganas}?de=abcd2345`)).toBe(`${ganas}?de=abcd2345`);
  });
  it('y la de una comunidad, con o sin código', () => {
    expect(destinoSeguro('/comunidades/club-de-lectura?de=abcd2345')).toBe('/comunidades/club-de-lectura?de=abcd2345');
    expect(destinoSeguro('/comunidades/club-de-lectura')).toBe('/comunidades/club-de-lectura');
    expect(destinoSeguro('/comunidades/club/eventos/nuevo')).toBeNull();
    expect(destinoSeguro('/comunidades/../admin')).toBeNull();
  });
  it('y el formulario de unas ganas nuevas, pero nunca otro sitio', () => {
    expect(destinoSeguro('/ganas/nueva')).toBe('/ganas/nueva');
    expect(destinoSeguro('/ganas/nueva?desde=x')).toBeNull();
    expect(destinoSeguro('https://otro.com/ganas/nueva')).toBeNull();
    expect(destinoSeguro('//otro.com/ganas/nueva')).toBeNull();
    expect(entrarPara('/ganas/nueva')).toBe('/entrar?para=nuevas');
    // El destino se guarda al tocar una forma de entrar, y solo ese: los demás ya vienen guardados.
    expect(destinoAlEntrar('nuevas')).toBe('/ganas/nueva');
    for (const para of ['ganas', 'comunidad', 'feed', '', '/admin', null, undefined]) expect(destinoAlEntrar(para)).toBeNull();
  });
  it('y con la idea que tocó sin cuenta ("Armarlas"), que no se pierde al entrar', () => {
    for (const { id } of [...IDEAS, ...IDEAS_DE_MOMENTOS]) {
      const destino = `/ganas/nueva?idea=${id}`;
      expect(destinoSeguro(destino)).toBe(destino);
      expect(entrarPara(destino)).toBe(`/entrar?para=nuevas&idea=${id}`);
      expect(destinoAlEntrar('nuevas', id)).toBe(destino);
    }
    for (const mala of ['', 'a&de=x', '../admin', '//otro.com', null, undefined]) expect(destinoAlEntrar('nuevas', mala)).toBe('/ganas/nueva');
    expect(destinoAlEntrar('ganas', 'fut-5')).toBeNull();
    for (const ruta of ['/ganas/nueva', '/ganas/nueva?idea=fut-5']) expect(esGanasNuevas(ruta)).toBe(true);
    for (const ruta of ['/', '/comunidades/club', '/ganas/nueva?hueco=1']) expect(esGanasNuevas(ruta)).toBe(false);
  });
  it('y las ganas con "sumarme=1" (el "Yo también" que tocó sin cuenta), nada más', () => {
    expect(destinoParaSumarme(ganas.slice(9), null)).toBe(`${ganas}?sumarme=1`);
    expect(destinoParaSumarme(ganas.slice(9), 'abcd2345')).toBe(`${ganas}?de=abcd2345&sumarme=1`);
    expect(destinoSeguro(`${ganas}?sumarme=1`)).toBe(`${ganas}?sumarme=1`);
    expect(destinoSeguro(`${ganas}?de=abcd2345&sumarme=1`)).toBe(`${ganas}?de=abcd2345&sumarme=1`);
    expect(destinoSeguro(`${ganas}?sumarme=2`)).toBeNull();
    expect(destinoSeguro(`${ganas}?sumarme=1&de=abcd2345`)).toBeNull();
    expect(destinoSeguro('/comunidades/club?sumarme=1')).toBeNull();
    expect(destinoSeguro(`https://otro.com${ganas}?sumarme=1`)).toBeNull();
    expect(destinoSeguro(`//otro.com${ganas}?sumarme=1`)).toBeNull();
    expect(entrarPara(`${ganas}?de=abcd2345&sumarme=1`)).toBe('/entrar?para=ganas');
  });
  it('"Te estás sumando a…" solo sale si volvió con sumarme=1 y todavía se puede sumar', () => {
    expect(tocaConfirmarSumarme('1', true)).toBe(true);
    // Ya inscrita, o ganas llenas, cerradas o sin publicar: puedeApuntarse es false y no sale.
    expect(tocaConfirmarSumarme('1', false)).toBe(false);
    expect(tocaConfirmarSumarme(undefined, true)).toBe(false);
    expect(tocaConfirmarSumarme(['1', '1'], true)).toBe(false);
  });
  it('y "Para vos" (la primera pantalla), nada más', () => {
    expect(destinoSeguro('/')).toBe('/');
    expect(entrarPara('/')).toBe('/entrar?para=feed');
    expect(destinoSeguro('/?x=1')).toBeNull();
  });
  it('la pantalla de entrar dice adónde vuelve', () => {
    expect(entrarPara(`${ganas}?de=abcd2345`)).toBe('/entrar?para=ganas');
    expect(entrarPara('/comunidades/club?de=abcd2345')).toBe('/entrar?para=comunidad');
  });
  it('ignora otros sitios y rutas raras', () => {
    expect(destinoSeguro('https://otro.sitio/eventos/1')).toBeNull();
    expect(destinoSeguro('//otro.sitio')).toBeNull();
    expect(destinoSeguro('/admin/revisar')).toBeNull();
    expect(destinoSeguro(`${ganas}?de=abcd2345&x=1`)).toBeNull();
    expect(destinoSeguro(undefined)).toBeNull();
  });
});

describe('vista previa sin cuenta', () => {
  it('muestra solo el día, sin hora', () => {
    expect(diaCorto('2026-11-07')).toBe('sáb 7 nov');
    expect(diaCorto('raro')).toBe('');
  });
});

describe('resultados de cada encuentro', () => {
  it('dice cuántos llegaron y la tasa', () => {
    expect(textoLlegaron(3, 5)).toBe('3 de 5 llegaron');
    expect(textoCuantosVan(1)).toBe('Va 1 persona. Los nombres se ven al sumarse.');
    expect(textoCuantosVan(4)).toBe('Van 4 personas. Los nombres se ven al sumarse.');
    expect(textoLlegaron(0, 5)).toBe('Nadie marcó "Ya llegué"');
    expect(tasaDeLlegada(3, 5)).toBe(60);
    expect(tasaDeLlegada(0, 0)).toBeNull();
  });
});

describe('seña para encontrarse', () => {
  it('es opcional; si se escribe, va de 3 a 80 letras', () => {
    expect(validarSena('')).toBeNull();
    expect(validarSena('ok')).toMatch(/3 letras/);
    expect(validarSena('a'.repeat(81))).toMatch(/80/);
    expect(validarSena('camisa roja, mochila verde')).toBeNull();
  });
});

describe('¿Ya estás en casa?', () => {
  const e = { iniciaEn: new Date('2026-11-14T10:00:00-06:00'), duracionMin: 120, modalidad: 'presencial' };
  const fin = e.iniciaEn.getTime() + 120 * 60_000;
  const despuesDelFin = (min: number) => new Date(fin + min * 60_000);
  const llego = { llegue: true, yaContesto: false };

  it('se pregunta de 30 min a 12 h después del fin', () => {
    expect(tocaPreguntarSiYaEnCasa(e, despuesDelFin(20), llego)).toBe(false);
    expect(tocaPreguntarSiYaEnCasa(e, despuesDelFin(30), llego)).toBe(true);
    expect(tocaPreguntarSiYaEnCasa(e, despuesDelFin(12 * 60 - 1), llego)).toBe(true);
    expect(tocaPreguntarSiYaEnCasa(e, despuesDelFin(12 * 60 + 1), llego)).toBe(false);
  });

  it('no se pregunta sin "Ya llegué", si ya contestó ¿Todo bien? ni en línea', () => {
    expect(tocaPreguntarSiYaEnCasa(e, despuesDelFin(40), { llegue: false, yaContesto: false })).toBe(false);
    expect(tocaPreguntarSiYaEnCasa(e, despuesDelFin(40), { llegue: true, yaContesto: true })).toBe(false);
    expect(tocaPreguntarSiYaEnCasa({ ...e, modalidad: 'virtual' }, despuesDelFin(40), llego)).toBe(false);
  });

  it('si se fue temprano, se pregunta desde la hora en que se fue (aunque no marcara "Ya llegué")', () => {
    const fin17 = { iniciaEn: new Date('2026-11-14T15:00:00-06:00'), duracionMin: 120, modalidad: 'presencial' };
    const salio = new Date('2026-11-14T16:10:00-06:00');
    const a = (hora: string) => new Date(`2026-11-14T${hora}:00-06:00`);
    const conSalida = { llegue: false, yaContesto: false, salioTempranoEn: salio };
    expect(tocaPreguntarSiYaEnCasa(fin17, a('16:09'), conSalida)).toBe(false);
    expect(tocaPreguntarSiYaEnCasa(fin17, a('16:10'), conSalida)).toBe(true);
    expect(tocaPreguntarSiYaEnCasa(fin17, a('17:15'), conSalida)).toBe(true);
    expect(tocaPreguntarSiYaEnCasa(fin17, new Date('2026-11-15T05:01:00-06:00'), conSalida)).toBe(false);
    expect(tocaPreguntarSiYaEnCasa(fin17, a('16:20'), { ...conSalida, yaContesto: true })).toBe(false);
    // Sin salida, igual que siempre: antes del fin no se pregunta.
    expect(tocaPreguntarSiYaEnCasa(fin17, a('16:10'), { llegue: true, yaContesto: false, salioTempranoEn: null })).toBe(false);
  });

  it('Mi semana: el encuentro del que me fui temprano pasa a "¿Ya estás en casa?"', () => {
    const enCurso = { id: 'e1', iniciaEn: new Date('2026-11-14T15:00:00-06:00'), duracionMin: 120, modalidad: 'presencial' };
    const ahora = new Date('2026-11-14T16:30:00-06:00');
    expect(repartirDespuesDelEncuentro([enCurso], new Set(), ahora).yaEnCasa).toHaveLength(0);
    const r = repartirDespuesDelEncuentro([enCurso], new Set(), ahora, new Map([['e1', new Date('2026-11-14T16:10:00-06:00')]]));
    expect(r.yaEnCasa.map((e) => e.id)).toEqual(['e1']);
    expect(r.todoBien).toHaveLength(0);
  });

  it('el mensaje es corto y no promete rescate', () => {
    const texto = textoYaEnCasa('  Café   y ajedrez ');
    expect(texto).toBe('Ya llegué a casa de «Café y ajedrez», todo bien.');
    expect(texto.toLowerCase()).not.toMatch(/te cuidamos|rescat|emergencia|seguridad/);
  });

  it('el equipo cuenta "sin confirmar" solo después de 12 h y sin repetir personas', () => {
    expect(yaPasaronLas12Horas(e, despuesDelFin(12 * 60 - 1))).toBe(false);
    expect(yaPasaronLas12Horas(e, despuesDelFin(12 * 60))).toBe(true);
    expect(yaPasaronLas12Horas({ ...e, modalidad: 'virtual' }, despuesDelFin(13 * 60))).toBe(false);
    expect(contarSinConfirmar(['a', 'b', 'c', 'a'], new Set(['b']))).toBe(2);
    expect(contarSinConfirmar([], new Set())).toBe(0);
  });
});

describe('¿Todo bien?', () => {
  const inicia = new Date('2026-11-14T15:00:00-06:00');
  const e = { iniciaEn: inicia, duracionMin: 60, cancelado: false, modalidad: 'presencial', revision: 'no_requiere' };
  const enHoras = (h: number) => new Date(inicia.getTime() + h * 3_600_000);

  it('se contesta desde que empiezan hasta 7 días después de que terminan, si ibas', () => {
    expect(puedeDecirTodoBien(e, true, enHoras(-0.5))).toBe(false);
    expect(puedeDecirTodoBien(e, true, enHoras(0.5))).toBe(true);
    expect(puedeDecirTodoBien(e, true, enHoras(1 + 7 * 24 - 0.1))).toBe(true);
    expect(puedeDecirTodoBien(e, true, enHoras(1 + 7 * 24 + 0.1))).toBe(false);
    expect(puedeDecirTodoBien(e, false, enHoras(2))).toBe(false);
  });
  it('no en virtuales, canceladas ni sin publicar', () => {
    expect(puedeDecirTodoBien({ ...e, modalidad: 'virtual' }, true, enHoras(2))).toBe(false);
    expect(puedeDecirTodoBien({ ...e, cancelado: true }, true, enHoras(2))).toBe(false);
    expect(puedeDecirTodoBien({ ...e, revision: 'pendiente' }, true, enHoras(2))).toBe(false);
  });
  it('el detalle es opcional y tiene tope', () => {
    expect(prepararDetalleTodoBien('   ')).toEqual({ detalle: null, error: null });
    expect(prepararDetalleTodoBien('  Me  pidieron el número ')).toEqual({ detalle: 'Me pidieron el número', error: null });
    expect(prepararDetalleTodoBien('a'.repeat(601)).error).toMatch(/600/);
  });
  it('el aviso al equipo de DORA lleva a Cuidado; los demás, a sus ganas', () => {
    expect(textoDeAviso('algo_no_bien', 'Café y ajedrez')).toBe('Algo no estuvo bien en Café y ajedrez. Revisar en Cuidado.');
    expect(enlaceDeAviso('algo_no_bien', 'x')).toBe('/admin/cuidado');
    expect(enlaceDeAviso('se_armo', 'abc')).toBe('/eventos/abc');
  });
});

describe('avisar a alguien de confianza', () => {
  it('dice qué, dónde y a qué hora termina, con 30 min de margen', () => {
    const texto = textoParaContactoDeConfianza({
      titulo: 'Café y ajedrez', lugar: 'Café Central', direccion: '6a avenida, zona 1', iniciaEn: new Date('2026-11-14T15:00:00-06:00'), duracionMin: 90,
    });
    expect(texto).toBe('Voy a Café y ajedrez (DORA) el sáb 14 nov · 15:00 en Café Central, 6a avenida, zona 1. Termina a las 16:30. Si no te escribo para las 17:00, llamame.');
  });
  it('sin dirección, solo el lugar', () => {
    const texto = textoParaContactoDeConfianza({ titulo: 'Lectura', lugar: 'Biblioteca', direccion: null, iniciaEn: new Date('2026-11-14T15:00:00-06:00'), duracionMin: 60 });
    expect(texto).toContain('en Biblioteca. Termina');
  });
  it('al pie, el enlace a cómo cuida DORA', () => {
    const texto = textoParaContactoDeConfianza({
      titulo: 'Lectura', lugar: 'Biblioteca', direccion: null, iniciaEn: new Date('2026-11-14T15:00:00-06:00'), duracionMin: 60, enlaceFamilias: 'https://dora.gt/familias',
    });
    expect(texto.endsWith('llamame. Así cuida DORA: https://dora.gt/familias')).toBe(true);
  });
  it('el enlace de WhatsApp lleva el mismo mensaje; sin lugar, no hay enlace', () => {
    const evento = { titulo: 'Lectura', iniciaEn: new Date('2026-11-14T15:00:00-06:00'), duracionMin: 60 };
    const enlace = enlaceParaContactoDeConfianza(evento, { nombre: 'Biblioteca', direccion: null }, 'https://dora.gt/familias');
    expect(enlace).toBe(enlaceWhatsApp(textoParaContactoDeConfianza({ ...evento, lugar: 'Biblioteca', direccion: null, enlaceFamilias: 'https://dora.gt/familias' })));
    expect(enlaceParaContactoDeConfianza(evento, null, 'https://dora.gt/familias')).toBeNull();
  });
});

describe('cómo cuida DORA (/familias)', () => {
  it('5 frases cortas, cada una apoyada en una regla que ya está hecha', () => {
    expect(FRASES_QUE_CUIDAN).toHaveLength(5);
    for (const f of FRASES_QUE_CUIDAN) {
      expect(f.titulo.length).toBeLessThanOrEqual(60);
      expect(f.regla.length).toBeGreaterThan(0);
    }
  });
  it('el mínimo con desconocidos sale de la regla, no escrito a mano', () => {
    expect(FRASES_QUE_CUIDAN.some((f) => f.titulo.includes(`${MINIMO_DESCONOCIDOS}`))).toBe(true);
  });
  it('un encuentro en 3 pasos, y nada de lema', () => {
    expect(PASOS_DE_UN_ENCUENTRO.map((p) => p.titulo)).toEqual(['Ya llegué', '¿Ya estás en casa?', '¿Todo bien?']);
    const todo = JSON.stringify([FRASES_QUE_CUIDAN, PASOS_DE_UN_ENCUENTRO]);
    expect(todo).not.toMatch(/libera tu potencial/i);
    expect(RUTA_FAMILIAS).toBe('/familias');
  });
});

describe('tarjeta para WhatsApp', () => {
  const vista = { dia: '2026-11-14', zona: 'Zona 10', modalidad: 'presencial', minimo: 5, van: 2, invita: null };
  it('día, zona y cuánto falta; nunca lugar exacto ni hora', () => {
    expect(descripcionParaCompartir(vista)).toBe('sáb 14 nov · Zona 10 · Faltan 3 personas (se arma con 5).');
  });
  it('con quién invita, y "Se armó" cuando llegan', () => {
    expect(descripcionParaCompartir({ ...vista, van: 5, invita: 'Ana M.' })).toBe('Te invitó Ana M. · sáb 14 nov · Zona 10 · Se armó (se arma con 5).');
  });
  it('virtual o sin zona', () => {
    expect(dondeEnVistaPublica({ modalidad: 'virtual', zona: 'Zona 1' })).toBe('Virtual');
    expect(dondeEnVistaPublica({ modalidad: 'presencial', zona: null })).toBe('Lugar público');
    expect(textoFaltanPersonas(2, 1)).toBe('Falta 1 persona');
    expect(textoFaltanPersonas(3, 3)).toBe('Se armó');
    expect(textoFaltanPersonas(5, 4)).toBe('Falta 1 persona');
  });
});

describe('contador grande de quien llega sin cuenta', () => {
  it('dice cuántos faltan, en singular y plural', () => {
    expect(contadorGrande(5, 0)).toEqual({ grande: 'Faltan 5', chico: 'personas para que se arme' });
    expect(contadorGrande(5, 1)).toEqual({ grande: 'Faltan 4', chico: 'personas para que se arme' });
    expect(contadorGrande(5, 4)).toEqual({ grande: 'Falta 1', chico: 'persona para que se arme' });
  });
  it('al llegar al mínimo (o pasarlo) celebra y dice cuántos van', () => {
    expect(contadorGrande(5, 5)).toEqual({ grande: '¡Se armó!', chico: 'Ya van 5' });
    expect(contadorGrande(5, 8)).toEqual({ grande: '¡Se armó!', chico: 'Ya van 8' });
  });
});

describe('¿se armó?: el resultado de unas ganas pasadas', () => {
  it('se armó: dice cuántos llegaron; sin ese dato, cuántos se sumaron', () => {
    expect(resultadoGrande({ minimo: 5, sumados: 7, seArmo: true, llegaron: 5 })).toEqual({ grande: '¡Se armó!', chico: 'Llegaron 5 personas' });
    expect(resultadoGrande({ minimo: 5, sumados: 7, seArmo: true, llegaron: null })).toEqual({ grande: '¡Se armó!', chico: 'Se sumaron 7 personas' });
  });
  it('no se armó: dice cuántos faltaron, sin reproche', () => {
    expect(resultadoGrande({ minimo: 5, sumados: 2, seArmo: false, llegaron: null })).toEqual({ grande: 'No se armó', chico: 'Esta vez faltaron 3 personas' });
    expect(resultadoGrande({ minimo: 5, sumados: 4, seArmo: false, llegaron: null }).chico).toBe('Esta vez faltó 1 persona');
  });
});

describe('toque inmediato en "Yo también"', () => {
  it('el contador ya cuenta a quien acaba de tocar', () => {
    expect(contadorAlSumarte(5, 1, false)).toBe('Faltan 4 personas');
    expect(contadorAlSumarte(5, 1, true)).toBe('Faltan 3 personas');
    expect(contadorAlSumarte(5, 4, true)).toBe('Se armó');
  });
});

describe('reportar una publicación', () => {
  it('solo motivos de la lista, y cada uno cabe en la base (3 a 500 letras)', () => {
    expect(motivoDeReporte('venta')).toBe('Venta o publicidad');
    expect(motivoDeReporte('cualquier cosa')).toBeNull();
    expect(motivoDeReporte(null)).toBeNull();
    for (const m of MOTIVOS_REPORTE) expect(m.texto.length).toBeGreaterThanOrEqual(3);
  });
});

describe('tope por hora', () => {
  it('muestra el mensaje de la base tal cual; otros errores, no', () => {
    expect(mensajeDeTopePorHora(new Error('No se pudo publicar: Llegaste a 10 publicaciones en una hora. Esperá un rato para publicar otra.')))
      .toBe('Llegaste a 10 publicaciones en una hora. Esperá un rato para publicar otra.');
    expect(mensajeDeTopePorHora(new Error('No se pudo reportar: Ya mandaste muchos reportes en una hora. Esperá un rato.')))
      .toBe('Ya mandaste muchos reportes en una hora. Esperá un rato.');
    expect(mensajeDeTopePorHora(new Error('No se pudo publicar: new row violates row-level security policy'))).toBeNull();
    expect(mensajeDeTopePorHora('cualquier cosa')).toBeNull();
  });
});

describe('recuerdos del encuentro', () => {
  const inicia = new Date('2026-11-07T15:00:00-06:00');
  const ganas = { iniciaEn: inicia, duracionMin: 60, cancelado: false, esDeInstitucion: false };
  const enHoras = (h: number) => new Date(inicia.getTime() + h * 3_600_000);

  it('se sube desde que terminan hasta 7 días después', () => {
    expect(estaEnVentanaDeRecuerdos(ganas, enHoras(0.5))).toBe(false);
    expect(estaEnVentanaDeRecuerdos(ganas, enHoras(1))).toBe(true);
    expect(estaEnVentanaDeRecuerdos(ganas, enHoras(1 + 7 * 24))).toBe(true);
    expect(estaEnVentanaDeRecuerdos(ganas, enHoras(1 + 7 * 24 + 0.1))).toBe(false);
  });

  it('hasta 3 fotos por persona', () => {
    expect(recuerdosQueQuedan(0)).toBe(3);
    expect(recuerdosQueQuedan(2)).toBe(1);
    expect(recuerdosQueQuedan(5)).toBe(0);
    expect(puedeSubirRecuerdo(ganas, true, 2, enHoras(2))).toBe(true);
    expect(puedeSubirRecuerdo(ganas, true, 3, enHoras(2))).toBe(false);
  });

  it('solo quien llegó, sin cancelar y nunca en una institución', () => {
    expect(puedeSubirRecuerdo(ganas, false, 0, enHoras(2))).toBe(false);
    expect(puedeSubirRecuerdo({ ...ganas, cancelado: true }, true, 0, enHoras(2))).toBe(false);
    expect(puedeSubirRecuerdo({ ...ganas, esDeInstitucion: true }, true, 0, enHoras(2))).toBe(false);
  });

  it('la ruta va en la carpeta de las ganas y de la persona, con un nombre limpio', () => {
    expect(rutaDeRecuerdo('e1', 'p1', 'mi foto!.png', 'image/jpeg')).toBe('e1/p1/mifotopng.jpg');
    expect(rutaDeRecuerdo('e1', 'p1', '../../', 'image/webp')).toBe('e1/p1/foto.webp');
  });

  it('achica la foto sin agrandarla y sin cambiar su forma', () => {
    expect(medidasParaRecuerdo(4000, 3000, 1600)).toEqual({ ancho: 1600, alto: 1200 });
    expect(medidasParaRecuerdo(3000, 4000, 1600)).toEqual({ ancho: 1200, alto: 1600 });
    expect(medidasParaRecuerdo(800, 600, 1600)).toEqual({ ancho: 800, alto: 600 });
  });

  it('una foto de 5 MB queda en 1 MB o menos', async () => {
    // Una foto de teléfono de 4000×3000 que pesa 5 MB a calidad 0.92: el peso crece con los píxeles y la calidad.
    const bytesPorPixel = 5_000_000 / (4000 * 3000 * 0.92);
    const pruebas: number[] = [];
    const foto = await comprimirRecuerdo(async (lado, calidad) => {
      const { ancho, alto } = medidasParaRecuerdo(4000, 3000, lado);
      pruebas.push(lado);
      return { size: Math.round(ancho * alto * calidad * bytesPorPixel) };
    });
    expect(foto).not.toBeNull();
    expect(foto!.size).toBeLessThanOrEqual(BYTES_MAXIMOS_RECUERDO);
    expect(pruebas[0]).toBe(1600);
  });

  it('si ninguna versión cabe en 1 MB, no se sube', async () => {
    expect(await comprimirRecuerdo(async () => ({ size: BYTES_MAXIMOS_RECUERDO + 1 }))).toBeNull();
  });
});

describe('palabras de DORA (VISION.md)', () => {
  it('ve el lema, el usted, el tuteo y el "evento"', () => {
    expect(palabrasQueNoVan('Libera tu potencial')).toHaveLength(1);
    expect(palabrasQueNoVan('Si usted quiere entrar')).toHaveLength(1);
    expect(palabrasQueNoVan('Tú puedes armarlo')).toHaveLength(1);
    expect(palabrasQueNoVan('Creá tu evento')).toHaveLength(1);
    expect(palabrasQueNoVan('Eventos que despegan')).toHaveLength(1);
  });

  it('ve los "seguidores" y el número escrito a mano de cuántos hacen falta', () => {
    expect(palabrasQueNoVan('Tenés 40 seguidores')).toHaveLength(1);
    expect(palabrasQueNoVan('Tus seguidores')).toHaveLength(1);
    expect(palabrasQueNoVan('1.2 k followers')).toHaveLength(1);
    expect(palabrasQueNoVan('Ajedrez Guate · 1.2 k seguidores')).toEqual([]);
    expect(palabrasQueNoVan('Ganá followers')).toHaveLength(1);
    expect(palabrasQueNoVan('Todo empieza con 5')).toHaveLength(1);
    expect(palabrasQueNoVan('Son 2 · nace con 5')).toHaveLength(1);
    expect(palabrasQueNoVan('Nace cuando llegamos a 5.')).toHaveLength(1);
  });

  it('deja pasar el número cuando sale de NACE (valor incrustado)', () => {
    expect(textosVisibles('const t = `Son ${n} · nace con ${NACE}`;').flatMap(palabrasQueNoVan)).toEqual([]);
  });

  it('deja pasar el voseo, "ustedes", "tu" y los nombres de código', () => {
    expect(palabrasQueNoVan('Vos podés armarlo con ustedes en tu zona')).toEqual([]);
    expect(palabrasQueNoVan('select evento_id, eventos(titulo) from /eventos/x')).toEqual([]);
  });

  it('saca solo frases y texto JSX, sin comentarios ni valores incrustados', () => {
    const codigo = "// un evento\nconst t = from('eventos');\nconst f = `Aprobar ${evento.titulo}`;\n<p>Tengo ganas</p>";
    expect(textosVisibles(codigo)).toEqual(['Aprobar', 'Tengo ganas']);
  });

  it('ningún texto de web/src/ rompe las palabras de DORA', () => {
    const raiz = new URL('../', import.meta.url);
    const archivos = readdirSync(raiz, { recursive: true, encoding: 'utf8' })
      .filter((ruta) => /\.tsx?$/.test(ruta) && !ruta.includes('.test.'));
    const fallas = archivos.flatMap((ruta) =>
      textosVisibles(readFileSync(new URL(ruta, raiz), 'utf8'))
        .flatMap((texto) => palabrasQueNoVan(texto).map((motivo) => `${ruta}: "${texto.slice(0, 60)}" → ${motivo}`)),
    );
    expect(fallas).toEqual([]);
  });
});

describe('¿Seguís yendo? (el día antes)', () => {
  const ahora = new Date('2026-11-12T12:00:00Z');
  const presencialEn = (horas: number) => ({ modalidad: 'presencial' as const, iniciaEn: new Date(ahora.getTime() + horas * 3_600_000), cancelado: false });

  it('se pregunta entre 18 y 30 horas antes: a las 17 no, a las 24 sí, a las 31 no', () => {
    expect(tocaPedirConfirmacion(presencialEn(17), ahora)).toBe(false);
    expect(tocaPedirConfirmacion(presencialEn(24), ahora)).toBe(true);
    expect(tocaPedirConfirmacion(presencialEn(31), ahora)).toBe(false);
  });

  it('en línea o cancelado, no se pregunta', () => {
    expect(tocaPedirConfirmacion({ ...presencialEn(24), modalidad: 'virtual' }, ahora)).toBe(false);
    expect(tocaPedirConfirmacion({ ...presencialEn(24), cancelado: true }, ahora)).toBe(false);
  });

  it('la pregunta se contesta hasta que empiezan, solo en presenciales vigentes', () => {
    const en = (h: number) => new Date(ahora.getTime() + h * 3_600_000);
    const presencial = { modalidad: 'presencial' as const, iniciaEn: en(20), cancelado: false };
    expect(sePuedeContestar(presencial, ahora)).toBe(true);
    expect(sePuedeContestar({ ...presencial, iniciaEn: en(2) }, ahora)).toBe(true);
    expect(sePuedeContestar({ ...presencial, iniciaEn: en(-1) }, ahora)).toBe(false);
    expect(sePuedeContestar({ ...presencial, iniciaEn: en(48) }, ahora)).toBe(false);
    expect(sePuedeContestar({ ...presencial, cancelado: true }, ahora)).toBe(false);
    expect(sePuedeContestar({ ...presencial, modalidad: 'virtual' }, ahora)).toBe(false);
  });

  it('lee la respuesta: sin fila ya no va, con fecha va, sin fecha falta contestar', () => {
    expect(respuestaSeguisYendo(null)).toBe('no_voy');
    expect(respuestaSeguisYendo({ confirmadoEn: ahora })).toBe('voy');
    expect(respuestaSeguisYendo({ confirmadoEn: null })).toBe('pendiente');
  });

  it('el contador de quien organiza cuenta sin nombres', () => {
    expect(textoConfirmaciones({ confirmados: 1, sinResponder: 4 })).toBe('1 confirmado · 4 sin responder');
    expect(textoConfirmaciones({ confirmados: 5, sinResponder: 0 })).toBe('5 confirmados · todos contestaron');
  });

  it('cuenta confirmados y sin responder; nadie se saca', () => {
    expect(resumenConfirmaciones([{ confirmadoEn: ahora }, { confirmadoEn: null }, { confirmadoEn: null }])).toEqual({ confirmados: 1, sinResponder: 2 });
    expect(resumenConfirmaciones([])).toEqual({ confirmados: 0, sinResponder: 0 });
  });
});

describe('¿Ya estás en casa? en Mi semana', () => {
  const inicio = new Date('2026-11-14T10:00:00-06:00');
  const en = (id: string, modalidad = 'presencial') => ({ id, iniciaEn: inicio, duracionMin: 120, modalidad });
  const fin = inicio.getTime() + 120 * 60_000;

  it('pregunta "¿Ya estás en casa?" solo si llegaste y es la hora; lo demás queda en "¿Todo bien?"', () => {
    const ahora = new Date(fin + 40 * 60_000);
    const { yaEnCasa, todoBien } = repartirDespuesDelEncuentro([en('a'), en('b'), en('c', 'virtual')], new Set(['a', 'c']), ahora);
    expect(yaEnCasa.map((e) => e.id)).toEqual(['a']);
    expect(todoBien.map((e) => e.id)).toEqual(['b', 'c']);
  });

  it('pasadas las 12 h, vuelve al "¿Todo bien?" de siempre (nunca se pregunta dos veces lo mismo)', () => {
    const { yaEnCasa, todoBien } = repartirDespuesDelEncuentro([en('a')], new Set(['a']), new Date(fin + 13 * 3_600_000));
    expect(yaEnCasa).toEqual([]);
    expect(todoBien.map((e) => e.id)).toEqual(['a']);
  });

  it('el enlace abre WhatsApp sin número: la persona elige a quién', () => {
    expect(enlaceYaEnCasa('Caminata  de prueba')).toBe(`https://wa.me/?text=${encodeURIComponent('Ya llegué a casa de «Caminata de prueba», todo bien.')}`);
  });
});

describe('"Fuimos 6": compartir lo que fue', () => {
  const sabado = new Date('2026-11-14T22:00:00Z'); // sáb 14 nov, 4 p. m. en Guatemala
  const url = 'https://dora.gt/comunidades/ajedrez?de=abcd2345';

  it('dice cuántos llegaron, qué, dónde y el día; nunca nombres', () => {
    expect(textoFuimos({ cantidad: 6, que: '  Café   y ajedrez ', lugar: 'Parque Central', iniciaEn: sabado, url }))
      .toBe(`Fuimos 6 a «Café y ajedrez» en Parque Central, el sáb 14 nov. ¿Te animás al próximo? ${url}`);
  });

  it('si solo una persona marcó "Ya llegué", no dice "Fuimos 1"', () => {
    expect(textoFuimos({ cantidad: 1, que: 'Correr', lugar: null, iniciaEn: sabado, url })).toMatch(/^Fui a «Correr», el sáb 14 nov\./);
  });

  it('solo quien llegó, ya terminadas, no canceladas y nunca en una institución', () => {
    const e = { cancelado: false, esDeInstitucion: false };
    expect(puedeCompartirLoQueFue(e, true, true)).toBe(true);
    expect(puedeCompartirLoQueFue(e, false, true)).toBe(false);
    expect(puedeCompartirLoQueFue(e, true, false)).toBe(false);
    expect(puedeCompartirLoQueFue({ ...e, cancelado: true }, true, true)).toBe(false);
    expect(puedeCompartirLoQueFue({ ...e, esDeInstitucion: true }, true, true)).toBe(false);
  });

  describe('adónde lleva el enlace', () => {
    const ahora = new Date('2026-11-15T00:00:00Z');
    const pasada = { id: 'e1', comunidadId: 'c1' };
    const ganas = (id: string, dias: number, extra: Partial<{ comunidadId: string | null; cancelado: boolean; revision: string }> = {}) => ({
      id, comunidadId: 'c1', cancelado: false, revision: 'no_requiere', iniciaEn: new Date(ahora.getTime() + dias * 86_400_000), ...extra,
    });

    it('a las próximas ganas de la comunidad a las que ya voy, la más cercana', () => {
      expect(destinoDeFuimos(pasada, 'ajedrez', [ganas('e3', 9), ganas('e2', 2)], ahora)).toEqual({ tipo: 'ganas', ruta: '/eventos/e2', id: 'e2' });
    });

    it('si no hay próximas (o son de otra comunidad, canceladas o sin aprobar), cae a la comunidad', () => {
      const otras = [ganas('e1', 0), ganas('e4', 3, { comunidadId: 'c2' }), ganas('e5', 3, { cancelado: true }), ganas('e6', 3, { revision: 'pendiente' }), ganas('e7', -1)];
      expect(destinoDeFuimos(pasada, 'ajedrez', otras, ahora)).toEqual({ tipo: 'comunidad', ruta: '/comunidades/ajedrez' });
    });

    it('sin comunidad, vuelve a las mismas ganas', () => {
      expect(destinoDeFuimos({ id: 'e1', comunidadId: null }, null, [], ahora)).toEqual({ tipo: 'ganas', ruta: '/eventos/e1', id: 'e1' });
    });
  });
});

describe('enlaceWhatsApp', () => {
  it('abre WhatsApp con el mensaje codificado y sin número (la persona elige a quién)', () => {
    expect(enlaceWhatsApp('Fuimos 6 a «Café» ¿vamos? https://x.y/a?b=1&c=2'))
      .toBe('https://wa.me/?text=Fuimos%206%20a%20%C2%ABCaf%C3%A9%C2%BB%20%C2%BFvamos%3F%20https%3A%2F%2Fx.y%2Fa%3Fb%3D1%26c%3D2');
  });
});

describe('cuaderno de la beta', () => {
  const base = { conCuenta: 40, conPerfil: 30, enGanas: 15, enGanasArmadas: 12, llegaron: 9, contestaron: 6, volvieron: 3 };

  it('cada paso dice qué parte del anterior siguió y marca el más bajo', () => {
    const pasos = pasosDelCuaderno(base);
    expect(pasos).toHaveLength(7);
    expect(pasos.map((p) => p.porcentaje)).toEqual([null, 75, 50, 80, 75, 67, 50]);
    expect(pasos.filter((p) => p.masBajo).map((p) => p.nombre)).toEqual(['Se sumaron a unas ganas o tiraron las suyas']);
  });

  it('1 y 2 se dicen "pocas" y no llevan porcentaje; 0 se dice 0', () => {
    expect(cifraDelCuaderno(0)).toBe('0');
    expect(cifraDelCuaderno(1)).toBe('pocas');
    expect(cifraDelCuaderno(2)).toBe('pocas');
    expect(cifraDelCuaderno(3)).toBe('3');
    const pasos = pasosDelCuaderno({ ...base, contestaron: 2, volvieron: 0 });
    expect(pasos[5]).toMatchObject({ cifra: 'pocas', porcentaje: null });
    expect(pasos[6]).toMatchObject({ cifra: '0', porcentaje: null });
  });

  it('sin nadie todavía, ningún paso se marca', () => {
    const pasos = pasosDelCuaderno({ conCuenta: 0, conPerfil: 0, enGanas: 0, enGanasArmadas: 0, llegaron: 0, contestaron: 0, volvieron: 0 });
    expect(pasos.every((p) => p.cifra === '0' && p.porcentaje === null && !p.masBajo)).toBe(true);
  });
});

describe('compartir una comunidad', () => {
  it('solo la página de una comunidad se abre sin cuenta', () => {
    expect(esVistaPreviaDeComunidad('/comunidades/baile-gt')).toBe(true);
    expect(esVistaPreviaDeComunidad('/comunidades/nueva')).toBe(false);
    expect(esVistaPreviaDeComunidad('/comunidades')).toBe(false);
    expect(esVistaPreviaDeComunidad('/comunidades/baile-gt/editar')).toBe(false);
    expect(esVistaPreviaDeComunidad('/comunidades/baile-gt/eventos/nuevo')).toBe(false);
    expect(esVistaPreviaDeComunidad('/comunidades/../admin')).toBe(false);
  });

  it('dice cuántos son, nunca quiénes', () => {
    expect(textoCuantosSon({ miembros: 6, nacio: true })).toBe('Son 6');
    expect(textoCuantosSon({ miembros: 1, nacio: false })).toBe(`Es 1 persona · nace con ${NACE}`);
  });

  it('la tarjeta de WhatsApp lleva quién invita y una descripción corta', () => {
    expect(descripcionDeComunidadParaCompartir({ descripcion: 'Bailamos los sábados.', miembros: 6, nacio: true, invita: 'Ana M.' }))
      .toBe('Te invitó Ana M. · Son 6 · Bailamos los sábados.');
    expect(descripcionDeComunidadParaCompartir({ descripcion: null, miembros: 2, nacio: false, invita: null }))
      .toBe(`Son 2 · nace con ${NACE}`);
    const larga = descripcionDeComunidadParaCompartir({ descripcion: 'a'.repeat(300), miembros: 6, nacio: true, invita: null });
    expect(larga.length).toBeLessThan(170);
    expect(larga.endsWith('…')).toBe(true);
  });
});

describe('pasar la batuta: ¿querés armar el próximo vos?', () => {
  const ahora = new Date('2026-11-17T12:00:00Z');
  const base = { llegadasVerificadasEnComunidad: 2, organizoEnComunidad: false, ocultaHasta: null, ahora };

  it('con 1 llegada todavía no', () => {
    expect(tocaInvitarAOrganizar({ ...base, llegadasVerificadasEnComunidad: 1 })).toBe(false);
  });
  it('con 2 llegadas y sin haber organizado, sí', () => {
    expect(tocaInvitarAOrganizar(base)).toBe(true);
  });
  it('si ya organizó en esa comunidad, no', () => {
    expect(tocaInvitarAOrganizar({ ...base, organizoEnComunidad: true })).toBe(false);
  });
  it('si dijo "Ahora no" y vence mañana, no', () => {
    expect(tocaInvitarAOrganizar({ ...base, ocultaHasta: new Date('2026-11-18T12:00:00Z') })).toBe(false);
  });
  it('si su "Ahora no" venció ayer, sí', () => {
    expect(tocaInvitarAOrganizar({ ...base, ocultaHasta: new Date('2026-11-16T12:00:00Z') })).toBe(true);
  });
  it('el umbral se puede subir', () => {
    expect(tocaInvitarAOrganizar({ ...base, umbral: 3 })).toBe(false);
  });
});

describe('"Para armar" en Mi semana', () => {
  const ahora = new Date('2026-11-21T12:00:00Z');
  const candidata = (comunidadId: string, cambios: Partial<{ esInstitucion: boolean; organizoEnComunidad: boolean; ocultaHasta: Date | null }> = {}) => ({
    comunidadId, eventoId: `e-${comunidadId}`, esInstitucion: false, llegadasVerificadasEnComunidad: 2, organizoEnComunidad: false, ocultaHasta: null, ...cambios,
  });
  const ninguna = new Set<string>();

  it('con 3 comunidades donde toca, propone solo 2', () => {
    const elegidas = elegirParaArmarElProximo([candidata('a'), candidata('b'), candidata('c')], ninguna, ahora);
    expect(MAXIMO_ARMAR_EN_SEMANA).toBe(2);
    expect(elegidas.map((c) => c.comunidadId)).toEqual(['a', 'b']);
  });
  it('una vez por comunidad', () => {
    expect(elegirParaArmarElProximo([candidata('a'), candidata('a'), candidata('b')], ninguna, ahora).map((c) => c.comunidadId)).toEqual(['a', 'b']);
  });
  it('si esa comunidad ya tiene "Para repetir", no la repite', () => {
    expect(elegirParaArmarElProximo([candidata('a'), candidata('b')], new Set(['a']), ahora).map((c) => c.comunidadId)).toEqual(['b']);
  });
  it('en una institución, nunca', () => {
    expect(elegirParaArmarElProximo([candidata('a', { esInstitucion: true })], ninguna, ahora)).toEqual([]);
  });
  it('respeta la regla de siempre: si organizó ahí o dijo "Ahora no", no; las que no tocan no gastan lugar', () => {
    const manana = new Date('2026-11-22T12:00:00Z');
    const elegidas = elegirParaArmarElProximo(
      [candidata('a', { organizoEnComunidad: true }), candidata('b', { ocultaHasta: manana }), candidata('c'), candidata('d')], ninguna, ahora,
    );
    expect(elegidas.map((c) => c.comunidadId)).toEqual(['c', 'd']);
  });
});

describe('pasar la batuta: con qué se llena "Tengo ganas de…"', () => {
  const anterior = { organizadorId: 'uno', comunidadId: 'cafe' };
  it('quien las organizó, las repite', () => {
    expect(comoLlenarDesde(anterior, { perfilId: 'uno', comunidadId: 'cafe', llego: false })).toBe('repetir');
  });
  it('quien llegó y no organizó, arma el próximo', () => {
    expect(comoLlenarDesde(anterior, { perfilId: 'dos', comunidadId: 'cafe', llego: true })).toBe('armar-el-proximo');
  });
  it('quien no llegó, empieza en blanco', () => {
    expect(comoLlenarDesde(anterior, { perfilId: 'dos', comunidadId: 'cafe', llego: false })).toBeNull();
  });
  it('ganas de otra comunidad, en blanco', () => {
    expect(comoLlenarDesde(anterior, { perfilId: 'uno', comunidadId: 'otra', llego: true })).toBeNull();
    expect(comoLlenarDesde({ ...anterior, comunidadId: null }, { perfilId: 'dos', comunidadId: 'cafe', llego: true })).toBeNull();
  });
});

describe('mínimos según riesgo', () => {
  const ganas = (modalidad: 'presencial' | 'virtual', conInstitucion = false, todosYaCoincidieron = false) =>
    minimoDeGanas({ modalidad, conInstitucion, todosYaCoincidieron });

  it('virtual entre adultos se arma con 2', () => expect(ganas('virtual')).toBe(2));
  it('virtual con una institución sigue en 5', () => expect(ganas('virtual', true)).toBe(5));
  it('presencial donde todos ya coincidieron se arma con 3', () => expect(ganas('presencial', false, true)).toBe(3));
  it('presencial entre desconocidos se arma con 5', () => expect(ganas('presencial')).toBe(5));
  it('presencial con institución sigue en 5 aunque ya coincidieran', () => expect(ganas('presencial', true, true)).toBe(5));
  it('nunca baja de 2: nadie a solas', () => {
    for (const m of ['presencial', 'virtual'] as const)
      for (const i of [true, false]) for (const y of [true, false]) expect(ganas(m, i, y)).toBeGreaterThanOrEqual(2);
  });

  it('ya coincidieron: cada persona llegó a un mismo encuentro con otra', () => {
    expect(yaCoincidieron([['a'], ['a', 'b'], ['b']])).toBe(true);
  });
  it('no coincidieron si una persona no tiene llegada común', () => {
    expect(yaCoincidieron([['a'], ['a'], ['c']])).toBe(false);
    expect(yaCoincidieron([['a'], ['a'], []])).toBe(false);
  });
  it('con menos de 2 personas no hay coincidencia', () => {
    expect(yaCoincidieron([['a']])).toBe(false);
    expect(yaCoincidieron([])).toBe(false);
  });
});

describe('el número del mínimo se explica en un solo lugar', () => {
  it('la frase de "somos" sale del mínimo entre desconocidos, no de un 5 escrito a mano', () => {
    expect(TEXTO_SOMOS_EN_PERSONA).toBe(`Con desconocidos, en persona, somos ${MINIMO_DESCONOCIDOS}.`);
  });
});

describe('DORA instalable', () => {
  const tokens = readFileSync(new URL('../estilos/tokens.css', import.meta.url), 'utf8');
  const fondoDeTokens = tokens.match(/--bg:\s*(#[0-9a-f]{6})/i)?.[1];

  it('el color del teléfono es el mismo --bg de tokens.css', () => {
    expect(fondoDeTokens).toBe(COLOR_FONDO);
    expect(manifest().theme_color).toBe(fondoDeTokens);
    expect(manifest().background_color).toBe(fondoDeTokens);
  });

  it('la imagen de un enlace compartido usa los colores de tokens.css', () => {
    for (const [nombre, color] of Object.entries(COLORES_IMAGEN)) expect(tokens).toContain(`--${nombre}: ${color};`);
  });

  it('se abre a pantalla completa, en español de Guatemala, con su ícono recortable', () => {
    const datos = manifest();
    expect(datos).toMatchObject({ name: 'DORA', short_name: 'DORA', display: 'standalone', start_url: '/', lang: 'es-GT' });
    expect(datos.icons?.map((icono) => icono.sizes)).toEqual(['192x192', '512x512', '512x512']);
    expect(datos.icons?.some((icono) => icono.purpose === 'maskable')).toBe(true);
  });

  it('los íconos salen de marca/app (nunca dibujados aparte)', () => {
    const copiar = readFileSync(new URL('../../scripts/copiar-marca.mjs', import.meta.url), 'utf8');
    for (const icono of manifest().icons ?? []) expect(copiar).toContain(`'${icono.src.replace('/marca/', '')}'`);
  });
});

describe('DORA en la app de la tienda (Capacitor)', () => {
  it('reconoce la app nativa solo si Capacitor dice que es nativa', () => {
    expect(esAppNativa({ isNativePlatform: () => true })).toBe(true);
    expect(esAppNativa({ isNativePlatform: () => false })).toBe(false);
  });

  it('en el navegador (sin Capacitor o con algo raro) no es app nativa', () => {
    expect(esAppNativa(undefined)).toBe(false);
    expect(esAppNativa(null)).toBe(false);
    expect(esAppNativa({ isNativePlatform: true })).toBe(false);
  });

  it('en la app nativa nunca se invita a instalar', () => {
    const instalada = esAppNativa({ isNativePlatform: () => true });
    expect(tocaInvitarAInstalar({ instalada, ultimaVezOculta: null, ahora: new Date(), yaHizoAlgo: true })).toBe(false);
  });
});

describe('invitación a instalar DORA', () => {
  const ahora = new Date('2026-11-17T15:00:00Z');
  const haceDias = (n: number) => new Date(ahora.getTime() - n * 24 * 60 * 60 * 1000);
  const base = { instalada: false, ultimaVezOculta: null, ahora, yaHizoAlgo: true };

  it('a quien ya la abre instalada, nunca', () => {
    expect(tocaInvitarAInstalar({ ...base, instalada: true })).toBe(false);
  });
  it('si dijo "Ahora no" hace 3 días, todavía no; hace 15, sí', () => {
    expect(tocaInvitarAInstalar({ ...base, ultimaVezOculta: haceDias(3) })).toBe(false);
    expect(tocaInvitarAInstalar({ ...base, ultimaVezOculta: haceDias(15) })).toBe(true);
  });
  it('sin un "Yo también" ni una comunidad, no hay nada a qué volver: no se invita', () => {
    expect(tocaInvitarAInstalar({ ...base, yaHizoAlgo: false })).toBe(false);
  });
  it('quien ya hizo algo y nunca la ocultó, sí', () => {
    expect(tocaInvitarAInstalar(base)).toBe(true);
  });

  const SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
  const CHROME_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0 Mobile/15E148 Safari/604.1';
  const INSTAGRAM = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 300.0';
  const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';

  it('la forma depende del teléfono y del navegador', () => {
    expect(formaDeInstalar(ANDROID, true)).toBe('boton');
    expect(formaDeInstalar(ANDROID, false)).toBeNull();
    expect(formaDeInstalar(SAFARI, false)).toBe('pasos-iphone');
    expect(formaDeInstalar(CHROME_IPHONE, false)).toBe('abrir-en-safari');
    expect(formaDeInstalar(INSTAGRAM, false)).toBe('abrir-en-safari');
  });
  it('una fecha guardada rara cuenta como "nunca la ocultó"', () => {
    expect(leerFechaOculta(null)).toBeNull();
    expect(leerFechaOculta('cualquier cosa')).toBeNull();
    expect(leerFechaOculta('2026-11-03T10:00:00.000Z')?.toISOString()).toBe('2026-11-03T10:00:00.000Z');
  });
});

describe('redes de la comunidad', () => {
  it('acepta @usuario, el enlace de Instagram y una web https', () => {
    expect(limpiarRed('instagram', '@ana.gt')).toEqual({ valor: 'ana.gt' });
    expect(limpiarRed('instagram', 'https://www.instagram.com/ana.gt/')).toEqual({ valor: 'ana.gt' });
    expect(limpiarRed('tiktok', 'tiktok.com/@ana_gt')).toEqual({ valor: 'ana_gt' });
    expect(limpiarRed('web', 'https://ana.gt')).toEqual({ valor: 'https://ana.gt' });
    expect(limpiarRed('web', 'ana.gt')).toEqual({ valor: 'https://ana.gt' });
    expect(limpiarRed('web', '  ')).toEqual({ valor: null });
  });

  it('rechaza un teléfono y los enlaces a chats privados, ofreciendo el camino', () => {
    expect(limpiarRed('instagram', '+502 5555-5555')).toEqual({ error: AVISO_CHAT_PRIVADO });
    expect(limpiarRed('web', 'https://wa.me/50255555555')).toEqual({ error: AVISO_CHAT_PRIVADO });
    expect(limpiarRed('web', 'discord.gg/abc')).toEqual({ error: AVISO_CHAT_PRIVADO });
    expect(limpiarRed('web', 't.me/grupo')).toEqual({ error: AVISO_CHAT_PRIVADO });
    expect(AVISO_CHAT_PRIVADO).toMatch(/Instagram sí/);
  });

  it('un usuario con espacios o una web sin dominio no van', () => {
    expect('error' in limpiarRed('instagram', 'ana gt')).toBe(true);
    expect('error' in limpiarRed('web', 'hola')).toBe(true);
  });

  it('las tres juntas: limpias o con el aviso de cada campo', () => {
    expect(limpiarRedes({ instagram: '@ana.gt', tiktok: '', web: 'ana.gt' })).toEqual({ redes: { instagram: 'ana.gt', tiktok: null, web: 'https://ana.gt' } });
    expect(limpiarRedes({ instagram: '', tiktok: '', web: 'wa.me/1' })).toEqual({ errores: { web: AVISO_CHAT_PRIVADO } });
  });

  it('cada red lleva a su sitio y se muestra corta', () => {
    expect(enlaceDeRed('instagram', 'ana.gt')).toBe('https://www.instagram.com/ana.gt');
    expect(enlaceDeRed('tiktok', 'ana_gt')).toBe('https://www.tiktok.com/@ana_gt');
    expect(textoDeRed('instagram', 'ana.gt')).toBe('@ana.gt');
    expect(textoDeRed('web', 'https://www.ana.gt/')).toBe('ana.gt');
  });
});

describe('panel de la comunidad', () => {
  it('con 1 y 2 dice "pocas"; con 3 o más, el número; con 0, 0', () => {
    expect(cifrasDelPanel({ apuntados: 6, llegaron: 2, volvieron: 1 })).toEqual([
      { nombre: 'Se apuntaron', cifra: '6' }, { nombre: 'Llegaron', cifra: 'pocas' }, { nombre: 'Volvieron', cifra: 'pocas' },
    ]);
    expect(cifrasDelPanel({ apuntados: 3, llegaron: 3, volvieron: 0 }).map((c) => c.cifra)).toEqual(['3', '3', '0']);
  });

  it('la tasa de llegada solo sale si ninguna de las dos cifras es "pocas" ni cero', () => {
    expect(tasaDelPanel({ apuntados: 6, llegaron: 5, volvieron: 0 })).toBe(83);
    expect(tasaDelPanel({ apuntados: 6, llegaron: 2, volvieron: 0 })).toBeNull();
    expect(tasaDelPanel({ apuntados: 0, llegaron: 0, volvieron: 0 })).toBeNull();
  });

  it('en una comunidad de creador el título es "Tu convocatoria"', () => {
    expect(tituloDelPanel(true)).toBe('Tu convocatoria');
    expect(tituloDelPanel(false)).toBe('Panel de la comunidad');
  });
});

describe('enlace que nunca caduca (s42-1)', () => {
  it('unas ganas canceladas se cierran para quien no iba ni organizaba', () => {
    expect(ganasCerradasParaMi({ cancelado: true }, false, false)).toBe(true);
    expect(ganasCerradasParaMi({ cancelado: true }, true, false)).toBe(false);
    expect(ganasCerradasParaMi({ cancelado: true }, false, true)).toBe(false);
    expect(ganasCerradasParaMi({ cancelado: false }, false, false)).toBe(false);
  });
});

describe('se liberó un lugar (s47-2)', () => {
  const ahora = new Date('2026-12-10T09:00:00-06:00');
  const enHoras = (h: number) => new Date(ahora.getTime() + h * 3_600_000);
  const ganas = (inscritos: number, cambios: Partial<EventoParaReglas> = {}): EventoParaReglas => ({
    modalidad: 'presencial', iniciaEn: enHoras(20), duracionMin: 120, cierraEn: enHoras(-4), minimo: 5, maximo: null,
    cancelado: false, inscritos, seArmo: true, ...cambios,
  });

  it('ya armada y corta tras la decisión: cuántos faltan y hasta la última inscripción (1 h antes)', () => {
    expect(lugarLiberado(ganas(4), ahora)).toEqual({ faltan: 1, hasta: enHoras(19) });
    expect(lugarLiberado(ganas(3), ahora)?.faltan).toBe(2);
  });

  it('no aplica si está completa, si nunca se armó, si todavía no se decide o si ya pasó la última inscripción', () => {
    expect(lugarLiberado(ganas(5), ahora)).toBeNull();
    expect(lugarLiberado(ganas(4, { seArmo: false }), ahora)).toBeNull();
    expect(lugarLiberado(ganas(4, { cierraEn: enHoras(2) }), ahora)).toBeNull();
    expect(lugarLiberado(ganas(4, { iniciaEn: enHoras(0.5) }), ahora)).toBeNull();
  });

  it('los textos dicen cuántos faltan y la hora límite, nunca quién se bajó', () => {
    expect(textoSeLiberoUnLugar(1)).toBe('Falta 1: se liberó un lugar');
    expect(textoSeLiberoUnLugar(2)).toBe('Faltan 2: se liberaron 2 lugares');
    expect(textoSiNoSeCompleta(new Date('2026-12-11T04:00:00-06:00'))).toBe(`Si no se completa antes de las ${horaCorta(new Date('2026-12-11T04:00:00-06:00'))}, no se hace.`);
  });
});

describe('de dónde llegan (?de=tiktok)', () => {
  const GANAS = '/eventos/123e4567-e89b-12d3-a456-426614174000';

  it('solo cuentan los orígenes de la lista; lo raro no cuenta', () => {
    for (const o of ['tiktok', 'instagram', 'whatsapp', 'otro']) expect(leerOrigen(o)).toBe(o);
    for (const raro of ['TikTok', 'facebook', 'tiktok ', '', 'abcd2345', null, undefined, ['tiktok'], 'toString']) expect(leerOrigen(raro)).toBeNull();
  });

  it('se toma en /se-arma y en unas ganas, no en otras páginas', () => {
    expect(origenDeLaVisita('/se-arma', 'tiktok')).toBe('tiktok');
    expect(origenDeLaVisita(GANAS, 'instagram')).toBe('instagram');
    expect(origenDeLaVisita(GANAS, 'abcd2345')).toBeNull();
    for (const ruta of ['/', '/entrar', '/se-arma/otra', `${GANAS}/editar`]) expect(origenDeLaVisita(ruta, 'tiktok')).toBeNull();
  });

  it('"Recién llegué" cuenta en /recien-llegue, aunque el enlace no lleve ?de; en otra ruta no', () => {
    expect(leerOrigen('recien_llegue')).toBe('recien_llegue');
    expect(origenDeLaVisita('/recien-llegue', 'recien_llegue')).toBe('recien_llegue');
    expect(origenDeLaVisita('/recien-llegue', null)).toBe('recien_llegue');
    expect(origenDeLaVisita('/recien-llegue', 'cualquiera')).toBe('recien_llegue');
    expect(origenDeLaVisita('/recien-llegue', 'tiktok')).toBe('tiktok');
    for (const ruta of ['/se-arma', GANAS, '/', '/recien-llegue/otra']) {
      expect(origenDeLaVisita(ruta, null)).toBeNull();
    }
    expect(origenDeLaVisita('/', 'recien_llegue')).toBeNull();
  });

  it('"whatsapp" no se confunde con un código de invitación', () => {
    expect(codigoInvitacionValido('whatsapp')).toBe(false);
    expect(codigoInvitacionValido('abcd2345')).toBe(true);
  });
});

describe('faltanEnNumero', () => {
  it('"Falta 1" en singular y "Faltan N" en plural', () => {
    expect(faltanEnNumero(1)).toBe('Falta 1');
    expect(faltanEnNumero(4)).toBe('Faltan 4');
  });
});

describe('esTipoDeFoto', () => {
  it('solo viajan JPEG y WebP', () => {
    expect(esTipoDeFoto('image/jpeg')).toBe(true);
    expect(esTipoDeFoto('image/webp')).toBe(true);
    for (const tipo of ['image/png', 'image/heic', 'image/gif', 'application/pdf', '']) expect(esTipoDeFoto(tipo)).toBe(false);
  });
});

describe('momentoDeGanas', () => {
  it('solo las publicadas se encienden: armándose mientras faltan, armadas con el mínimo o llenas', () => {
    expect(momentoDeGanas('despegando', true)).toBe('armandose');
    expect(momentoDeGanas('confirmado', true)).toBe('armada');
    expect(momentoDeGanas('lleno', true)).toBe('armada');
  });
  it('sin publicar, o ya pasadas, apagadas o canceladas, va la portada de siempre', () => {
    for (const estado of ['despegando', 'confirmado', 'lleno'] as const) expect(momentoDeGanas(estado, false)).toBeNull();
    for (const estado of ['falta_uno', 'apagado', 'realizado', 'cancelado'] as const) expect(momentoDeGanas(estado, true)).toBeNull();
  });
});

describe('dondeEs', () => {
  const lugar = { nombre: 'Café del Parque', zona: 'Zona 10' };
  it('presencial con lugar: nombre y zona, sin dirección', () => {
    expect(dondeEs({ modalidad: 'presencial' }, lugar)).toBe('Café del Parque · Zona 10');
    expect(dondeEs({ modalidad: 'presencial' }, { nombre: 'Café del Parque', zona: null })).toBe('Café del Parque');
  });
  it('virtual nunca dice un lugar; presencial sin lugar lo dice claro', () => {
    expect(dondeEs({ modalidad: 'virtual' }, lugar)).toBe('Virtual');
    expect(dondeEs({ modalidad: 'presencial' }, null)).toBe('Lugar por confirmar');
  });
});

describe('diaDeLaSemana', () => {
  it('usa la hora de Guatemala, no la del servidor', () => {
    // Sábado 2 ene 2027, 11:30 p. m. en Guatemala = domingo 05:30 UTC.
    expect(diaDeLaSemana(new Date('2027-01-03T05:30:00Z'))).toBe('sábado');
    expect(diaDeLaSemana(new Date('2027-01-03T06:00:00Z'))).toBe('domingo');
  });
});

describe('textoDePocos', () => {
  it('con menos de 3 nunca dice un número, y cambia si ya la marcaste', () => {
    expect(textoDePocos(true)).toBe('Sos de los primeros');
    expect(textoDePocos(false)).toBe('Sé de los primeros');
    expect(textoDeCuantos({ titulo: 'Jugar ajedrez' }, 'Zona 10', 2, true)).toBe(textoDePocos(true));
    expect(textoDeCuantos({ titulo: 'Jugar ajedrez' }, 'Zona 10', 2, false)).not.toMatch(/\d/);
  });
});

describe('si llueve: plan B (s52-1)', () => {
  const parque: LugarParaPlanB = { id: 'parque', activo: true, estado: 'aprobado', techado: false, zona: 'Zona 1' };
  const biblioteca: LugarParaPlanB = { id: 'biblioteca', activo: true, estado: 'aprobado', techado: true, zona: ' zona  1 ' };

  it('un lugar techado, aprobado y de la misma zona sí puede ser plan B', () => {
    expect(puedeSerPlanB(parque, biblioteca)).toBe(true);
  });

  it('no puede sin techo, sin aprobar, apagado, de otra zona, sin zona o si es el mismo lugar', () => {
    expect(puedeSerPlanB(parque, { ...biblioteca, techado: false })).toBe(false);
    expect(puedeSerPlanB(parque, { ...biblioteca, estado: 'en_revision' })).toBe(false);
    expect(puedeSerPlanB(parque, { ...biblioteca, activo: false })).toBe(false);
    expect(puedeSerPlanB(parque, { ...biblioteca, zona: 'Zona 10' })).toBe(false);
    expect(puedeSerPlanB({ ...parque, zona: null }, { ...biblioteca, zona: null })).toBe(false);
    expect(puedeSerPlanB({ ...parque, techado: true }, { ...parque, techado: true })).toBe(false);
  });

  it('la zona se compara sin mayúsculas ni espacios de más; vacía nunca coincide', () => {
    expect(mismaZona('Zona 1', 'zona   1')).toBe(true);
    expect(mismaZona('Zona 1', 'Zona 10')).toBe(false);
    expect(mismaZona('  ', '  ')).toBe(false);
  });

  it('opcionesDePlanB deja solo los que pueden, en el mismo orden', () => {
    const otra = { ...biblioteca, id: 'salon' };
    expect(opcionesDePlanB(parque, [otra, parque, { ...biblioteca, techado: false }, biblioteca]).map((l) => l.id)).toEqual(['salon', 'biblioteca']);
  });

  it('cambiarAPlanB pasa el encuentro al lugar techado y ya no deja otro plan B; sin plan B no cambia', () => {
    expect(cambiarAPlanB({ lugarId: 'parque', planBLugarId: 'biblioteca' })).toEqual({ lugarId: 'biblioteca', planBLugarId: null });
    expect(cambiarAPlanB({ lugarId: 'parque', planBLugarId: null })).toBeNull();
  });
});

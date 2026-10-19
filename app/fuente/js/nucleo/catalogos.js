/**
 * CATÁLOGOS: áreas, grados, roles, departamentos, tipos de institución,
 * colores, públicos, duraciones, cierres, edades, directorio inicial de
 * instituciones (INST_SEED), tipos y categorías de plantillas y las oficiales.
 * Si falta una opción en un menú desplegable, casi siempre se agrega aquí.
 */
/* ================= catálogos ================= */
var AREAS=[['matematica','Matemática','#36C7AE'],['lenguaje','Lenguaje','#9DB8E8'],['sociales','Ciencias Sociales','#F29E6B'],['naturales','Ciencias Naturales','#B9E66B'],['fisica','Física','#8FD3C7'],['quimica','Química','#E8A3C4'],['biologia','Biología','#7ED69B'],['ingles','Idiomas','#F2C14E'],['tecnologia','Tecnología e IA','#5FD4F0'],['arte','Arte','#F28FB0'],['musica','Música','#C7A6F2'],['baile','Baile','#FF9BD8'],['lectura','Lectura y escritura','#D9B38C'],['deporte','Deporte','#FFB36B'],['emprende','Emprendimiento','#E6D36B'],['comunidad','Comunidad y voluntariado','#A9C7FF']];
var AMAP={};AREAS.forEach(function(a){AMAP[a[0]]=a;});
var LEGACY={'Matemática':'matematica','Comunicación y Lenguaje':'lenguaje','Ciencias Naturales':'naturales','Ciencias Sociales':'sociales','Inglés':'ingles','Física':'fisica','Química':'quimica','Biología':'biologia','Computación':'tecnologia','Arte':'arte','Educación Física':'deporte','Productividad y Desarrollo':'emprende'};
function areaId(x){return AMAP[x]?x:(LEGACY[x]||'');}
function areaN(x){var a=AMAP[areaId(x)];return a?a[1]:'';}
function areaC(x){var a=AMAP[areaId(x)];return a?a[2]:'#36C7AE';}
function pill(x){var id=areaId(x);if(!id)return '';return '<span class="pill" style="--c:'+areaC(id)+'"><i></i>'+esc(areaN(id))+'</span>';}
function areaOpts(sel,empty){return '<option value="">'+(empty||'Elegí')+'</option>'+AREAS.map(function(a){return '<option value="'+a[0]+'"'+(sel===a[0]?' selected':'')+'>'+a[1]+'</option>';}).join('');}
var GRADOS=['Preprimaria','1.º a 3.º primaria','4.º a 6.º primaria','1.º a 3.º básico','4.º bachillerato','5.º bachillerato','Universidad','Adultos'];
var ROLES=['Docente','Estudiante universitario','Profesional','Artista o creador','Coordinación o dirección','Familia','Otro'];
var DEPTOS=['Alta Verapaz','Baja Verapaz','Chimaltenango','Chiquimula','El Progreso','Escuintla','Guatemala','Huehuetenango','Izabal','Jalapa','Jutiapa','Petén','Quetzaltenango','Quiché','Retalhuleu','Sacatepéquez','San Marcos','Santa Rosa','Sololá','Suchitepéquez','Totonicapán','Zacapa'];
var TIPOS_INST=['Colegio','Escuela pública','Instituto','Universidad','Academia','Otra'];
var COLORES=['#36C7AE','#5FD4F0','#C7A6F2','#F28FB0','#F2C14E','#FFB36B','#7ED69B','#9DB8E8'];
var PUBLICOS=[['todos','Todo público'],['docentes','Docentes'],['universitarios','Universitarios'],['familias','Familias'],['estudiantes','Estudiantes de colegio (con su institución)']];
var DURS=[[30,'30 min'],[60,'1 hora'],[90,'1 h 30'],[120,'2 horas'],[180,'3 horas'],[240,'Medio día'],[480,'Día completo']];
var CIERRES=[[2,'2 horas antes'],[24,'1 día antes'],[72,'3 días antes'],[168,'1 semana antes']];
var EDADES=[[0,'Sin edad mínima'],[6,'6 años o más'],[12,'12 años o más'],[15,'15 años o más'],[18,'Solo adultos']];
/* Directorio inicial: instituciones reales. Ninguna aparece como oficial hasta verificarla. */
var INST_SEED=[
 ['liceo-javier','Liceo Javier','Colegio'],['colegio-americano','Colegio Americano de Guatemala','Colegio'],['monte-maria','Colegio Monte María','Colegio'],
 ['belga','Colegio Belga Guatemalteco','Colegio'],['aleman','Colegio Alemán de Guatemala','Colegio'],['liceo-guatemala','Liceo Guatemala','Colegio'],
 ['interamericano','Colegio Interamericano','Colegio'],['colegio-maya','Colegio Maya','Colegio'],['austriaco','Colegio Austriaco Guatemalteco','Colegio'],
 ['valle-verde','Colegio Valle Verde','Colegio'],['lehnsen','Colegio Lehnsen','Colegio'],['capouilliez','Colegio Capouilliez','Colegio'],
 ['la-salle','Colegio La Salle','Colegio'],['suizo-americano','Colegio Suizo Americano','Colegio'],['don-bosco','Colegio Don Bosco','Colegio'],
 ['san-jose-infantes','Colegio San José de los Infantes','Colegio'],['incv','Instituto Nacional Central para Varones','Instituto'],
 ['inca','Instituto Normal para Señoritas Centro América','Instituto'],['fischmann','Instituto Técnico Vocacional Dr. Imrich Fischmann','Instituto'],
 ['usac','Universidad de San Carlos de Guatemala','Universidad'],['url','Universidad Rafael Landívar','Universidad'],['uvg','Universidad del Valle de Guatemala','Universidad'],
 ['ufm','Universidad Francisco Marroquín','Universidad'],['galileo','Universidad Galileo','Universidad'],['umg','Universidad Mariano Gálvez','Universidad'],
 ['unis','Universidad del Istmo','Universidad'],['upana','Universidad Panamericana','Universidad'],['urural','Universidad Rural de Guatemala','Universidad'],
 ['umes','Universidad Mesoamericana','Universidad'],['udv','Universidad da Vinci de Guatemala','Universidad']
];
var TIPOS=[{id:'plan',l:'Planificación de clase'},{id:'actividad',l:'Actividad que no se puede copiar'},{id:'rubrica',l:'Rúbrica'},{id:'preguntas',l:'Preguntas para pensar'},{id:'padres',l:'Mensaje para padres'}];
var CATS=['Planificar','Crear material','Evaluar sin copia','Retroalimentar','Familias','Inclusión'];
var OFICIALES=[
  {id:'o1',cat:'Planificar',t:'Clase de 45 minutos lista',d:'Una clase completa con inicio, desarrollo y cierre.',p:'Actuá como docente experto de [MATERIA] en Guatemala. Prepará una clase de 45 minutos sobre [TEMA] para estudiantes de [GRADO]. Incluí: objetivo en una oración, actividad de inicio de 5 minutos, desarrollo con una actividad práctica en grupos, cierre con 3 preguntas de comprensión y la tarea para la casa. Usá ejemplos de la vida diaria en Guatemala.'},
  {id:'o2',cat:'Planificar',t:'Unidad de 4 semanas',d:'Ruta semanal con metas y evaluación.',p:'Diseñá una unidad de 4 semanas sobre [TEMA] para [GRADO] en [MATERIA]. Para cada semana: meta de aprendizaje, 2 actividades, un recurso sencillo y cómo voy a saber si aprendieron. Al final, un proyecto integrador que los estudiantes puedan presentar.'},
  {id:'o3',cat:'Crear material',t:'Ejercicios en tres niveles',d:'Fácil, medio y reto, con respuestas.',p:'Creá 9 ejercicios sobre [TEMA] para [GRADO]: 3 fáciles, 3 de nivel medio y 3 de reto. Agregá las respuestas al final, separadas, y una pista corta para cada ejercicio de reto.'},
  {id:'o4',cat:'Crear material',t:'Explicación con analogía',d:'El tema difícil, explicado como historia.',p:'Explicá [TEMA] a estudiantes de [GRADO] usando una analogía de la vida cotidiana en Guatemala (mercado, fútbol, cocina, bus). Máximo 200 palabras. Después, 2 preguntas para comprobar que entendieron la analogía.'},
  {id:'o5',cat:'Evaluar sin copia',t:'Tarea que la IA no resuelve sola',d:'Pide experiencia propia, proceso y defensa oral.',p:'Rediseñá esta tarea para que no se pueda resolver solo copiando de una IA: [PEGÁ TU TAREA]. La nueva versión debe pedir algo de la experiencia personal del estudiante o de su comunidad, mostrar el proceso (borradores o pasos) y terminar con una defensa oral de 2 minutos. Grado: [GRADO].'},
  {id:'o6',cat:'Evaluar sin copia',t:'Usar la IA a favor, con reglas',d:'Una tarea donde usar IA es parte del ejercicio.',p:'Diseñá una actividad sobre [TEMA] para [GRADO] donde los estudiantes SÍ usen IA, pero tengan que: 1) mostrar qué le preguntaron, 2) encontrar al menos un error o una debilidad en la respuesta, y 3) mejorarla con sus propias palabras. Incluí instrucciones para el estudiante y cómo calificarla.'},
  {id:'o7',cat:'Evaluar sin copia',t:'Rúbrica de 4 niveles',d:'Criterios claros que el estudiante entiende.',p:'Creá una rúbrica para evaluar [ACTIVIDAD] de [GRADO] en [MATERIA]. 4 criterios y 4 niveles (Inicial, En proceso, Logrado, Destacado). Redactá cada nivel en lenguaje que un estudiante entienda. Incluí un criterio sobre el uso responsable de la IA.'},
  {id:'o8',cat:'Retroalimentar',t:'Comentarios que motivan',d:'Retroalimentación útil sin desanimar.',p:'Te voy a pegar el trabajo de un estudiante de [GRADO] sobre [TEMA]. Escribí una retroalimentación con: algo concreto que hizo bien, una sola cosa que mejorar con un ejemplo de cómo, y una pregunta que lo haga pensar más. Tono cálido y breve. No escribas el trabajo por él. Trabajo: [PEGÁ AQUÍ, SIN EL NOMBRE DEL ESTUDIANTE]'},
  {id:'o9',cat:'Familias',t:'Mensaje claro para padres',d:'Avisos cortos, sin tecnicismos.',p:'Redactá un mensaje de WhatsApp para padres de [GRADO] explicando [TEMA O AVISO]. Máximo 80 palabras, tono amable y claro, con una sola acción concreta que deben hacer y la fecha.'},
  {id:'o10',cat:'Familias',t:'IA en casa: guía para padres',d:'Cómo acompañar a sus hijos con la IA.',p:'Escribí una guía de una página para padres de [GRADO] sobre cómo acompañar a sus hijos en el uso de la inteligencia artificial para hacer tareas: 3 cosas que sí ayudan, 3 señales de alerta y 3 preguntas que pueden hacerle a su hijo. Lenguaje sencillo, sin tecnicismos.'},
  {id:'o11',cat:'Inclusión',t:'Adaptar para quien necesita apoyo',d:'La misma meta, distinto camino.',p:'Adaptá esta actividad sobre [TEMA] para un estudiante de [GRADO] que necesita más apoyo en lectura: [PEGÁ LA ACTIVIDAD]. Mantené la misma meta de aprendizaje, simplificá instrucciones, agregá apoyos visuales que pueda dibujar en la pizarra y dividí la tarea en pasos cortos.'},
  {id:'o12',cat:'Inclusión',t:'Versión para grupos grandes',d:'Que funcione con 40 estudiantes y poco material.',p:'Adaptá esta actividad sobre [TEMA] para un grupo de 40 estudiantes de [GRADO], con un solo pizarrón y sin computadoras ni internet en el aula: [PEGÁ LA ACTIVIDAD]. Dame la organización de grupos, tiempos y qué hace el docente en cada momento.'}
];


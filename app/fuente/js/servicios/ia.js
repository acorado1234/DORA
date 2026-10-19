/**
 * DORA IA: instrucciones por tipo, prompt, mensaje de sistema (SYS) y llamada
 * a la IA. Si la IA responde mal o con otro tono, se ajusta aquí.
 */
/* ================= IA ================= */
var iaCtl=null;
function tipoInstr(t){return {
  plan:'Prepará una planificación de clase de 45 minutos con: objetivo en una oración, inicio (5 min), desarrollo con actividad práctica en grupos, cierre con 3 preguntas de comprensión y tarea corta.',
  actividad:'Diseñá una actividad que no se pueda resolver solo copiando de una IA: que pida experiencia personal o de la comunidad del estudiante, que muestre el proceso, y que termine con una defensa oral breve. Incluí instrucciones para el estudiante y cómo calificarla.',
  rubrica:'Creá una rúbrica con 4 criterios y 4 niveles (Inicial, En proceso, Logrado, Destacado), en lenguaje que un estudiante entienda, con un criterio sobre el uso responsable de la IA. Presentala como lista por criterio, no como tabla.',
  preguntas:'Escribí 8 preguntas que hagan pensar (no de memoria): 3 para conectar con la vida diaria, 3 para analizar y 2 para crear o proponer. Agregá para cada una qué respuesta buena se esperaría.',
  padres:'Redactá un mensaje claro y amable para padres de familia sobre este tema, de máximo 120 palabras, con una acción concreta que pueden hacer en casa.'}[t];}
function buildPrompt(){
  var I=ui.ia,a=areaN(I.area),base;
  if(I.from)base=I.from.p.replace(/\[MATERIA\]/g,a||'[MATERIA]').replace(/\[TEMA\]/g,I.tema||'[TEMA]').replace(/\[GRADO\]/g,I.grado||'[GRADO]');
  else base=tipoInstr(I.tipo)+'\nÁrea: '+(a||'la que corresponda')+'.\nGrado: '+(I.grado||'el que corresponda')+'.\nTema: '+(I.tema||'(sin tema)')+'.';
  if(I.extra.trim())base+='\nContexto: '+I.extra.trim().slice(0,1500);
  return base;
}
var SYS='Sos DORA, asistente para personas que enseñan en Guatemala. Respondé en español de Guatemala, claro y práctico, listo para usar, sin introducciones largas. Usá títulos cortos con ## y listas con guiones. Considerá aulas con pocos recursos. No inventés datos ni estadísticas.\n\n';
function iaErr(e){var c=e&&e.code;if(c==='cancelled')return '';if(c==='not_granted'||c==='sampling_disabled'||c==='not_declared'||c==='capability_disabled'||c==='capability_removed'){sampleFn=null;return 'DORA IA no está disponible aquí. Copiá la instrucción y usala en tu IA.';}if(c==='rate_limited')return 'Muchos pedidos seguidos. Esperá un momento e intentá otra vez.';if(c==='refused')return 'DORA no puede ayudar con ese pedido. Probá con otro enfoque.';return 'No se pudo crear ahora. Intentá otra vez.';}
function iaGo(){
  var I=ui.ia;
  if(!I.tema.trim()&&!I.from){I.err='Escribí el tema para que DORA sepa de qué se trata.';doRender(true);return;}
  if(!sampleFn)return;
  I.busy=true;I.err='';I.out='';doRender(true);iaCtl=new AbortController();
  sampleFn(SYS+buildPrompt(),{signal:iaCtl.signal,cache:false,onText:function(u){I.out=u.text;var el=document.querySelector('.out');if(el)el.innerHTML=md(I.out);else if(ui.tab==='biblioteca')doRender(true);}})
  .then(function(r){I.busy=false;I.out=r.text;if(r.truncated)I.err='La respuesta quedó cortada. Pedí algo más corto.';doRender(true);})
  .catch(function(e){I.busy=false;if(e&&e.text)I.out=e.text;I.err=iaErr(e);doRender(true);});
}
function evIA(){
  var d=ui.draft;if(!sampleFn)return;if(!(d.titulo||'').trim()){toast('Poné primero el nombre del evento.');return;}
  d.busyDesc=true;doRender(true);
  sampleFn('Escribí la descripción de un evento educativo o comunitario en Guatemala. Máximo 70 palabras, en español de Guatemala, tono cálido y concreto. Incluí qué se va a aprender o hacer y qué llevar si aplica. Sin títulos, sin emojis, sin inventar datos como precios o nombres.\nEvento: '+d.titulo.trim()+'\nÁrea: '+(areaN(d.area)||'general')+'\nModalidad: '+(d.modalidad==='presencial'?'presencial':'virtual')+'\nDuración: '+((DURS.filter(function(x){return x[0]===Number(d.dur||60);})[0]||[0,'1 hora'])[1])+'\nPara: '+((PUBLICOS.filter(function(p){return p[0]===(d.publico||'todos');})[0]||[0,''])[1]),{cache:false})
  .then(function(r){d.busyDesc=false;d.descripcion=String(r.text||'').trim().slice(0,1500);doRender(true);})
  .catch(function(e){d.busyDesc=false;var m=iaErr(e);if(m)toast(m);doRender(true);});
}


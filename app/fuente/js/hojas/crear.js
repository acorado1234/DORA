/**
 * HOJA CREAR: formulario del botón + (post, evento, comunidad, pedido).
 */
function composeSheet(tipo){
  var d=ui.draft,h='<form id="fCompose" class="stack" style="gap:14px" novalidate>',T;
  var areaSel='<select class="input" id="c-area" data-in="draft" data-k="area">'+areaOpts(d.area)+'</select>';
  if(tipo==='comunidad'){
    h+=fld('c-nombre','Nombre de la comunidad',inp('c-nombre','nombre',d.nombre,'Ej. Matemáticos de Xela',60));
    h+=fld('c-area','Categoría',areaSel);
    h+=fld('c-desc','¿De qué se trata?',txa('c-desc','descripcion',d.descripcion,'Quiénes son, qué hacen juntos, cada cuánto se reúnen.',600,90));
    h+='<div class="field"><span class="lbl">Color</span><div class="colors" role="group" aria-label="Color">'+COLORES.map(function(c){return '<button type="button" style="--c:'+c+'" data-a="color" data-id="'+c+'" aria-pressed="'+((d.color||COLORES[0])===c)+'" aria-label="Color '+c+'"></button>';}).join('')+'</div></div>';
    h+='<div class="card row" style="padding:12px 14px">'+cav({nombre:d.nombre||'Tu comunidad',color:d.color||COLORES[0]},'lg')+'<div class="grow"><b>'+esc(d.nombre||'Tu comunidad')+'</b><br><span class="note">Nace cuando llegan '+NACE+' personas. Vos sos la primera.</span></div></div>';
    h+='<button type="submit" class="btn btn-primary btn-block">'+ic('orbit',19)+'Crear comunidad</button></form>';
    return wrapSheet('Crear una comunidad',h);
  }
  if(tipo==='evento'){
    var c=d.comId&&comOf(d.comId),inst=c&&c.tipo==='institucion'&&c.verificado;
    h+=fld('c-titulo','Nombre del evento',inp('c-titulo','titulo',d.titulo,'Ej. Guitarra básica',80));
    h+=dondeSel(d);
    h+='<div class="two">'+fld('c-area','Área',areaSel)+fld('c-dur','Duración',sel('c-dur','dur',DURS,d.dur||60))+'</div>';
    h+='<div class="field"><span class="lbl">Modalidad</span><div class="seg" role="group" aria-label="Modalidad"><button type="button" data-a="modalidad" data-id="virtual" aria-pressed="'+(d.modalidad!=='presencial')+'">'+ic('video',16)+'Virtual</button><button type="button" data-a="modalidad" data-id="presencial" aria-pressed="'+(d.modalidad==='presencial')+'">'+ic('pin',16)+'Presencial</button></div></div>';
    h+=d.modalidad==='presencial'?fld('c-lugar','Lugar',inp('c-lugar','lugar',d.lugar,'Ej. Parque La Industria, zona 9',100)):fld('c-enlace','Enlace de la reunión (Meet, Zoom…)',inp('c-enlace','enlace',d.enlace,'https://meet.google.com/…',300,'url')+'<span class="note">Solo lo ven las personas inscritas cuando el evento despega. Podés agregarlo después.</span>');
    h+=fld('c-fecha','Fecha y hora','<input class="input" id="c-fecha" type="datetime-local" data-in="draft" data-k="fecha" value="'+esc(d.fecha||'')+'">');
    h+='<div class="field"><span class="lbl">Mínimo para que exista</span><div class="between"><div class="stepper"><button type="button" data-a="min" data-id="-1" aria-label="Menos">−</button><output aria-live="polite">'+(d.minimo||5)+'</output><button type="button" data-a="min" data-id="1" aria-label="Más">+</button></div><span class="note" style="max-width:170px">Si no se llena antes del cierre, el evento no despega.</span></div></div>';
    h+='<div class="two">'+fld('c-max','Cupo máximo',sel('c-max','maximo',[[0,'Sin límite'],[10,'10'],[15,'15'],[20,'20'],[30,'30'],[50,'50'],[100,'100'],[300,'300']],d.maximo||0))+fld('c-cierre','Cierre del mínimo',sel('c-cierre','cierreH',CIERRES,d.cierreH||24))+'</div>';
    var pubs=PUBLICOS.filter(function(p){return p[0]!=='estudiantes'||inst;});
    h+='<div class="two">'+fld('c-pub','¿Para quién?',sel('c-pub','publico',pubs,d.publico||'todos'))+fld('c-edad','Edad mínima',sel('c-edad','edadMin',EDADES,d.edadMin||0))+'</div>';
    if(!inst)h+='<p class="note" style="margin-top:-6px">Los eventos para estudiantes de colegio solo los publica una institución oficial.</p>';
    h+=fld('c-desc','Descripción',txa('c-desc','descripcion',d.descripcion,'¿Qué van a aprender o hacer? ¿Qué deben llevar?',1500,110)+(sampleFn?'<button type="button" class="btn btn-ghost btn-sm" style="align-self:flex-start;padding:0 4px" data-a="ev-ia"'+(d.busyDesc?' disabled':'')+'>'+ic('spark',16)+(d.busyDesc?'Escribiendo…':'Que DORA la escriba')+'</button>':''));
    if(c)h+='<div class="field"><span class="lbl">Organiza</span><div class="seg" role="group" aria-label="Organiza"><button type="button" data-a="porcom" data-id="0" aria-pressed="'+(!d.porCom)+'">'+esc(me.nombre.split(' ')[0])+'</button><button type="button" data-a="porcom" data-id="1" aria-pressed="'+(!!d.porCom)+'">'+esc(c.nombre)+'</button></div></div>';
    if(d.publico==='estudiantes'||d.publico==='familias'||d.modalidad==='presencial')h+='<div class="warnbox">'+ic('shield',18)+'<span>Los menores no se inscriben solos: los inscribe su docente o su familia. En eventos presenciales con menores, siempre con un adulto responsable de su institución.</span></div>';
    h+='<button type="submit" class="btn btn-primary btn-block">'+ic('rocket',19)+'Publicar evento</button></form>';
    return wrapSheet('Proponer un evento',h,d.pedidoId?'Respondés a un pedido de la comunidad':'');
  }
  if(tipo==='pedido'){
    h+=fld('c-tema','¿Qué querés aprender?',inp('c-tema','tema',d.tema,'Ej. Usar Canva para mis clases',100));
    h+='<div class="two">'+fld('c-area','Área',areaSel)+fld('c-meta','¿Cuántos para armarlo?',sel('c-meta','meta',[[5,'5 personas'],[10,'10 personas'],[20,'20 personas'],[30,'30 personas']],d.meta||10))+'</div>';
    h+=dondeSel(d);
    h+=fld('c-det','Detalle (opcional)',txa('c-det','detalle',d.detalle,'Ej. Algo práctico, de una hora, en la tarde.',500,80));
    h+='<button type="submit" class="btn btn-primary btn-block">Publicar pedido</button></form>';
    return wrapSheet('Quiero aprender…',h);
  }
  if(tipo==='post'){
    T='Compartir una idea';
    h+=fld('c-texto','Tu publicación',txa('c-texto','texto',d.texto,'Ej. Hoy aprendí que…',2000,120));
    h+=fld('c-area','Área (opcional)','<select class="input" id="c-area" data-in="draft" data-k="area">'+areaOpts(d.area,'Ninguna')+'</select>');
  } else if(tipo==='material'){
    T='Compartir material';
    h+=fld('c-titulo','Nombre del material',inp('c-titulo','titulo',d.titulo,'Ej. Lotería de fracciones',80));
    h+=fld('c-texto','¿Qué es y cómo se usa?',txa('c-texto','texto',d.texto,'',1500,90));
    h+='<div class="two">'+fld('c-area','Área',areaSel)+fld('c-grado','Para',gradoSel(d.grado,'Cualquiera'))+'</div>';
    h+=fotoField(d,'Foto o captura (opcional)');
    h+=fld('c-enlace','Enlace (opcional)',inp('c-enlace','enlace',d.enlace,'https://drive.google.com/… o Canva',300,'url'));
    h+=fld('c-prompt','Instrucción para IA (opcional)',txa('c-prompt','prompt',d.prompt,'Usá [CORCHETES] para lo que otros deben cambiar, como [TEMA] o [GRADO].',2500,90));
  } else {
    T='Subir un proyecto';
    h+='<div class="warnbox">'+ic('shield',18)+'<span>Si aparecen estudiantes menores: sin nombres completos ni rostros, y solo con permiso de su institución.</span></div>';
    h+=fotoField(d,'Agregar una foto del proyecto');
    h+=fld('c-titulo','Título del proyecto',inp('c-titulo','titulo',d.titulo,'Ej. Mural del barrio',80));
    h+=fld('c-texto','¿Qué hicieron y cómo?',txa('c-texto','texto',d.texto,'',1500,90));
    h+='<div class="two">'+fld('c-area','Área',areaSel)+fld('c-grado','Nivel',gradoSel(d.grado,'Elegí'))+'</div>';
  }
  h+=dondeSel(d)+'<button type="submit" class="btn btn-primary btn-block">Publicar</button></form>';
  return wrapSheet(T,h);
}

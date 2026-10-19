/**
 * HOJA EVENTO: detalle de un evento, compartir e inscribirse.
 */
function gdate(ms){return new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');}
function shareText(e){var s=estado(e),t=total(e);return e.titulo+'\n'+fFecha(e.fecha)+' · '+fHora(e.fecha)+' · '+(e.modalidad==='virtual'?'Virtual':(e.lugar||'Presencial'))+'\n'+(s==='despegando'?'Faltan '+(e.minimo-t)+' personas para que exista. ':'¡Ya despegó! ')+'Apuntate en DORA.';}
function evSheet(id){
  var e=D.eventos[id];if(!e)return '';
  var s=estado(e),t=total(e),yo=inscrito(e),org=soyOrg(e),ok=s==='confirmado'||s==='lleno'||s==='realizado',c=e.comId&&comOf(e.comId);
  var url=safeUrl(e.enlace),pub=(PUBLICOS.filter(function(p){return p[0]===e.publico;})[0]||[0,'Todo público'])[1],edad=(EDADES.filter(function(x){return x[0]===(e.edadMin||0);})[0]||[0,''])[1];
  var ins=Object.keys(e.inscritos||{}).filter(function(k){return e.inscritos[k];}).map(function(k){var v=Object.assign({},e.inscritos[k]);v.uid=k;return v;});
  var h='<div class="stack" style="gap:16px"><div class="row" style="gap:6px;flex-wrap:wrap">'+stBadge(s)+pill(e.area)+'</div>';
  h+='<div class="kv">'+
    '<div><span class="k">'+ic('cal',18)+'</span><span><b>'+fFecha(e.fecha)+' · '+fHora(e.fecha)+'</b><span class="note">'+((DURS.filter(function(x){return x[0]===e.dur;})[0]||[0,''])[1])+'</span></span></div>'+
    '<div><span class="k">'+ic(e.modalidad==='virtual'?'video':'pin',18)+'</span><span><b>'+(e.modalidad==='virtual'?'Virtual':esc(e.lugar||'Presencial'))+'</b><span class="note">'+(e.modalidad==='virtual'?'Por videollamada':'Presencial')+'</span></span></div>'+
    '<div><span class="k">'+ic('users',18)+'</span><span><b>'+esc(pub)+'</b><span class="note">'+esc(edad)+(e.maximo?' · máximo '+e.maximo:'')+'</span></span></div>'+
    (c?'<div data-a="com" data-id="'+esc(c.id)+'" style="cursor:pointer">'+cav(c)+'<span><b>'+esc(e.porCom?c.nombre:e.organizador.nombre)+verBadge(c)+'</b><span class="note">'+esc(e.porCom?'Organiza '+e.organizador.nombre:c.nombre)+'</span></span></div>':'<div><span class="k">'+ic('users',18)+'</span><span><b>'+esc(e.organizador.nombre)+'</b><span class="note">Organiza</span></span></div>')+'</div>';
  if(e.descripcion)h+='<div class="post-text">'+esc(e.descripcion)+'</div>';
  h+='<div class="card'+(ui.burst===id?' burst':'')+'" style="padding:14px">'+tipBar(e)+(ins.length?'<div class="row" style="margin-top:12px;gap:10px"><div class="faces">'+ins.slice(0,6).map(function(v){return av(v.nombre,v.uid,'sm');}).join('')+'</div><span class="note">'+esc(ins.slice(0,2).map(function(v){return String(v.nombre||'').split(' ')[0]+(v.cupos>1?' (+'+(v.cupos-1)+')':'');}).join(', '))+(ins.length>2?' y '+(ins.length-2)+' más':'')+'</span></div>':'')+'</div>';
  if(e.modalidad==='virtual'){
    if(ok&&(yo||org)&&url)h+='<a class="linkbtn" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" style="border-color:var(--teal-hi)">'+ic('video',18)+'<span>Entrar a la reunión</span></a>';
    else if(org&&!url&&vivo(e))h+='<div class="lock">'+ic('link',18)+'<span>Todavía no pusiste el enlace de la reunión.</span></div>';
    else if(url&&vivo(e))h+='<div class="lock">'+ic('lock',18)+'<span>'+(ok?'Inscribite para ver el enlace.':'El enlace aparece cuando el evento despega.')+'</span></div>';
  }
  if(org&&vivo(e)&&e.modalidad==='virtual')h+='<form id="fEnlace" class="row" data-id="'+id+'" novalidate><label class="sr" for="enl">Enlace de la reunión</label><input class="input grow" id="enl" type="url" maxlength="300" placeholder="https://meet.google.com/…" value="'+esc(e.enlace||'')+'"><button type="submit" class="btn btn-soft" style="flex-shrink:0">Guardar</button></form>';
  var gcal='https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(e.titulo)+'&dates='+gdate(new Date(e.fecha).getTime())+'/'+gdate(finMs(e))+'&details='+encodeURIComponent((e.descripcion||'')+'\n\nEvento de DORA')+'&location='+encodeURIComponent(e.modalidad==='virtual'?'Virtual':(e.lugar||''));
  var wa='https://wa.me/?text='+encodeURIComponent(shareText(e));
  if(!vivo(e)){}
  else if(org){
    h+='<p class="note">Sos quien organiza. Compartilo en tus grupos para llegar al mínimo.</p><div class="two"><a class="btn btn-primary" href="'+esc(wa)+'" target="_blank" rel="noopener noreferrer" data-a="share" data-id="'+id+'">'+ic('send',18)+'Compartir</a><a class="btn btn-soft" href="'+esc(gcal)+'" target="_blank" rel="noopener noreferrer">'+ic('cal',18)+'Calendario</a></div><button type="button" class="btn btn-danger btn-block" data-a="cancelar-ev" data-id="'+id+'">Cancelar evento</button>';
  } else if(yo){
    h+='<div class="two"><a class="btn btn-primary" href="'+esc(gcal)+'" target="_blank" rel="noopener noreferrer">'+ic('cal',18)+'A mi calendario</a><a class="btn btn-soft" href="'+esc(wa)+'" target="_blank" rel="noopener noreferrer" data-a="share" data-id="'+id+'">'+ic('send',18)+'Invitar</a></div><button type="button" class="btn btn-ghost btn-block" data-a="salir-ev" data-id="'+id+'">Ya no puedo ir</button>';
  } else if(s==='lleno'){
    h+='<div class="lock">'+ic('users',18)+'<span>Este evento ya llenó su cupo.</span></div>';
  } else {
    var libre=e.maximo?e.maximo-t:99;
    if(e.publico==='estudiantes'||e.publico==='familias')h+='<div class="field"><span class="lbl">¿Cuántas personas inscribís? (vos y tu grupo)</span><div class="stepper"><button type="button" data-a="cupos" data-id="-1" aria-label="Menos">−</button><output aria-live="polite">'+Math.min(ui.cupos,libre)+'</output><button type="button" data-a="cupos" data-id="1" aria-label="Más">+</button></div></div>';
    h+='<div class="two"><button type="button" class="btn btn-primary" data-a="apuntar" data-id="'+id+'">'+ic('rocket',18)+'Me apunto</button><a class="btn btn-soft" href="'+esc(wa)+'" target="_blank" rel="noopener noreferrer" data-a="share" data-id="'+id+'">'+ic('send',18)+'Compartir</a></div>';
  }
  h+='</div>';
  return wrapSheet(e.titulo,h);
}

/**
 * VISTA EVENTOS: agenda, tarjeta de evento y barra de cupos.
 */
/* --- eventos --- */
function stBadge(s){return {despegando:'<span class="st st-go">'+ic('rocket',13)+'Por despegar</span>',confirmado:'<span class="st st-ok">'+ic('check',13,2.6)+'Confirmado</span>',lleno:'<span class="st st-ok">'+ic('check',13,2.6)+'Cupo lleno</span>',realizado:'<span class="st st-off">Realizado</span>',apagado:'<span class="st st-off">No despegó</span>',cancelado:'<span class="st st-off">Cancelado</span>'}[s];}
function tipBar(e){
  var t=total(e),m=e.minimo,s=estado(e),bar;
  if(m<=20){var n='';for(var i=0;i<m;i++)n+='<i'+(i<t?' class="on"':'')+'></i>';bar='<div class="slots" aria-hidden="true">'+n+'</div>';}
  else bar='<div class="bar" aria-hidden="true"><i style="width:'+Math.min(100,Math.round(t/m*100))+'%"></i></div>';
  var l,r='';
  if(s==='despegando'){l=t+' de '+m+' · faltan '+(m-t);r=enTiempo(new Date(e.cierre).getTime());}
  else if(s==='confirmado'){l='¡Existe! '+pl(t,'inscrito','inscritos');r=e.maximo?pl(e.maximo-t,'cupo libre','cupos libres'):'Se pueden sumar más';}
  else if(s==='lleno'){l=pl(t,'inscrito','inscritos');r='Sin cupos';}
  else if(s==='realizado'){l='Se realizó con '+t;}
  else l=t+' de '+m;
  return '<div class="tip">'+bar+'<div class="tip-txt"><span>'+esc(l)+'</span><span class="r">'+esc(r)+'</span></div></div>';
}
function evCard(e){
  var s=estado(e),d=new Date(e.fecha),ok=s==='confirmado'||s==='lleno',off=!vivo(e);
  return '<article class="card ev'+(ok?' ok':'')+(off?' off':'')+(ui.burst===e.id?' burst':'')+'" data-a="ev" data-id="'+e.id+'" role="button" tabindex="0" aria-label="'+esc(e.titulo)+'">'+
    '<div class="ev-top"><div class="date"><b>'+d.getDate()+'</b><span>'+MES[d.getMonth()]+'</span><small>'+DIAS[d.getDay()]+'</small></div><div class="grow">'+
    '<div class="tags">'+stBadge(s)+pill(e.area)+'</div><h3>'+esc(e.titulo)+'</h3>'+
    '<div class="meta">'+(e.modalidad==='virtual'?'Virtual':esc(e.lugar||'Presencial'))+' · '+fHora(e.fecha)+'</div>'+
    '<div class="meta">'+esc(quienOrg(e))+'</div></div></div>'+tipBar(e)+'</article>';
}
function feCard(e,w){
  var s=estado(e),d=new Date(e.fecha),yo=inscrito(e),org=soyOrg(e);
  var act=org?'<span class="note">Sos quien organiza</span>':yo?'<span class="st st-ok">'+ic('check',13,2.6)+'Estás dentro</span>':
    (s==='lleno'?'<span class="note">Sin cupos</span>':(e.publico==='estudiantes'||e.publico==='familias')?'<button type="button" class="btn btn-soft btn-sm" data-a="ev" data-id="'+e.id+'">Inscribir</button>':'<button type="button" class="btn btn-primary btn-sm" data-a="apuntar" data-id="'+e.id+'">'+ic('rocket',16)+'Me apunto</button>');
  return '<article class="card ev fe'+(s==='confirmado'||s==='lleno'?' ok':'')+(ui.burst===e.id?' burst':'')+'" data-a="ev" data-id="'+e.id+'" role="button" tabindex="0" aria-label="'+esc(e.titulo)+'" style="--c:'+areaC(e.area)+'">'+
    '<div class="cov"><div class="bigdate"><b>'+d.getDate()+' '+MES[d.getMonth()]+'</b><span>'+DIAS[d.getDay()]+' · '+fHora(e.fecha)+'</span></div>'+stBadge(s)+'</div>'+
    '<div class="body">'+why(w,'rocket')+'<h3>'+esc(e.titulo)+'</h3><div class="meta">'+(e.modalidad==='virtual'?'Virtual':esc(e.lugar||'Presencial'))+' · '+esc(quienOrg(e))+'</div>'+tipBar(e)+
    '<div class="between">'+pill(e.area)+act+'</div></div></article>';
}
function vEventos(){
  var h='<div class="stack" style="gap:4px"><span class="eyebrow">Eventos</span><h1 class="h-title">Si llega al mínimo, existe</h1><p class="muted small">Proponé un evento, poné el mínimo de personas y compartilo. Cuando se llena el mínimo, despega.</p></div>';
  h+='<div class="seg" role="group" aria-label="Sección">'+[['agenda','Agenda'],['aprender','Quiero aprender'],['mios','Míos']].map(function(t){return '<button type="button" data-a="evtab" data-id="'+t[0]+'" aria-pressed="'+(ui.evTab===t[0])+'">'+t[1]+'</button>';}).join('')+'</div>';
  if(ui.evTab==='aprender')return h+vPedidos();
  if(ui.evTab==='agenda'){
    h+='<button type="button" class="composer" data-a="compose" data-id="evento"><span class="ico">'+ic('rocket',18)+'</span><span class="fake">Proponé un evento</span></button>';
    h+=areaChips(ui.evArea,'evarea');
    h+='<div class="seg" role="group" aria-label="Modalidad">'+[['','Todas'],['virtual','Virtual'],['presencial','Presencial']].map(function(t){return '<button type="button" data-a="evmod" data-id="'+t[0]+'" aria-pressed="'+(ui.evMod===t[0])+'">'+t[1]+'</button>';}).join('')+'</div>';
  }
  if(mode==='loading')return h+'<div class="card muted">Cargando eventos…</div>';
  var l=eventos().filter(function(e){
    if(ui.evTab==='mios')return soyOrg(e)||inscrito(e);
    if(!vivo(e))return false;
    if(ui.evArea&&e.area!==ui.evArea)return false;
    if(ui.evMod&&e.modalidad!==ui.evMod)return false;
    return true;});
  if(ui.evTab==='mios')l.sort(function(a,b){return (vivo(b)?1:0)-(vivo(a)?1:0)||(a.fecha<b.fecha?-1:1);});
  if(!l.length)return h+'<section class="card glow empty"><img class="iso" src="'+ISO+'" alt=""><b style="font-size:17px">'+(ui.evTab==='mios'?'Todavía no tenés eventos':'No hay eventos por aquí todavía')+'</b><p class="muted small">Un taller de guitarra con 5 personas, una feria con 50, una colecta en un parque. Ponés el mínimo y la comunidad decide si despega.</p><button type="button" class="btn btn-primary" data-a="compose" data-id="evento">'+ic('rocket',18)+'Proponer un evento</button></section>';
  return h+l.map(evCard).join('');
}

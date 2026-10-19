/**
 * HOJAS (base): envoltura de hoja y el despachador sheet() que decide cuál abrir.
 */
/* ================= hojas ================= */
function wrapSheet(title,inner,sub,raw){return '<div class="scrim" data-a="cerrar"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><div class="wrap gutter"><div class="grab"></div>'+(raw?'':'<div class="sheet-head"><div><h2>'+esc(title)+'</h2>'+(sub?'<p class="note" style="margin-top:4px">'+sub+'</p>':'')+'</div><button type="button" class="x" data-a="cerrar" aria-label="Cerrar">'+ic('x',20)+'</button></div>')+inner+'</div></div>';}
function sheet(){
  var s=ui.sheet;if(!s)return '';
  if(s.t==='nuevo')return wrapSheet('¿Qué querés crear?','<div class="stack">'+
    [['evento','rocket','Un evento','Ponés el mínimo; si se llena, despega','#F1EEFF','#0A0A12',1],['comunidad','orbit','Una comunidad','Nace cuando llegan '+NACE+' personas','#C7A6F233','#C7A6F2'],['material','book','Material o plantilla','Guías, enlaces, instrucciones para IA','#00817033','#36C7AE'],['proyecto','camera','Un proyecto','Con foto, para inspirar a otros','#F2C14E22','#F2C14E'],['post','idea','Una idea','Algo que aprendiste o te funcionó','#232D3F','#C9D6E8'],['pedido','hand','Quiero aprender…','Si muchos lo piden, alguien lo enseña','#F28FB022','#F28FB0']].map(function(o){
      return '<button type="button" class="opt'+(o[6]?' hero-opt':'')+'" data-a="compose" data-id="'+o[0]+'"><span class="ic" style="background:'+o[4]+';color:'+o[5]+'">'+ic(o[1],22)+'</span><span class="grow"><b>'+o[2]+'</b><br><span class="note">'+o[3]+'</span></span></button>';}).join('')+'</div>');
  if(s.t==='compose')return composeSheet(s.tipo);
  if(s.t==='coms')return comsSheet(s.id);
  if(s.t==='ev')return evSheet(s.id);
  if(s.t==='com')return comSheet(s.id);
  if(s.t==='perfil')return perfilSheet();
  if(s.t==='reportar')return wrapSheet('Reportar','<p class="muted" style="margin-bottom:12px">¿Qué pasa con esto? Lo revisamos.</p><div class="stack">'+['Es ofensivo o violento','Muestra a menores de forma inapropiada','Es spam o engaño','Otra cosa'].map(function(r){return '<button type="button" class="opt" data-a="reportar-ok" data-id="'+esc(r)+'"><span class="grow"><b>'+esc(r)+'</b></span></button>';}).join('')+'</div>');
  if(s.t==='borrar')return wrapSheet('¿Borrar esta publicación?','<p class="muted">Se borra para todos y no se puede recuperar.</p><div class="two" style="margin-top:16px"><button type="button" class="btn btn-soft" data-a="cerrar">Cancelar</button><button type="button" class="btn btn-primary" style="background:var(--danger)" data-a="borrar-ok" data-id="'+s.id+'">Borrar</button></div>');
  if(s.t==='cancelar-ev')return wrapSheet('¿Cancelar el evento?','<p class="muted">Las personas inscritas lo verán como cancelado.</p><div class="two" style="margin-top:16px"><button type="button" class="btn btn-soft" data-a="ev" data-id="'+s.id+'">Volver</button><button type="button" class="btn btn-primary" style="background:var(--danger)" data-a="cancelar-ok" data-id="'+s.id+'">Cancelar evento</button></div>');
  return '';
}

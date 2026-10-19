/**
 * HOJA MIS COMUNIDADES: lista para elegir comunidad.
 */
function comsSheet(id){
  var p=D.posts[id];if(!p)return '';
  var cs=Object.keys(p.comentarios||{}).map(function(k){return p.comentarios[k];}).filter(Boolean).sort(function(a,b){return a.creado<b.creado?-1:1;});
  var h=cs.length?'<div>'+cs.map(function(c){return '<div class="comment">'+av(c.nombre,c.uid)+'<div class="grow"><b>'+esc(c.nombre)+'</b> <span class="note">'+hace(c.creado)+'</span><div class="post-text">'+esc(c.texto)+'</div></div></div>';}).join('')+'</div>':'<p class="muted">Todavía no hay comentarios. Contá si lo probaste o hacé una pregunta.</p>';
  h+='<form id="fCom" class="row" style="margin-top:14px;align-items:flex-end" data-id="'+id+'" novalidate><label class="sr" for="com">Tu comentario</label><textarea class="input grow" id="com" maxlength="600" style="min-height:50px" placeholder="Escribí un comentario"></textarea><button type="submit" class="btn btn-primary" aria-label="Enviar comentario" style="width:50px;padding:0;flex-shrink:0">'+ic('send',20)+'</button></form>';
  return wrapSheet('Comentarios',h);
}

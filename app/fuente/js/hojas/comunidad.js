/**
 * HOJA COMUNIDAD: detalle de una comunidad.
 */
function comSheet(id){
  var c=comOf(id);if(!c)return '';
  var n=nMiem(id),miembro=soyMiembro(id),nac=nacio(c),inst=c.tipo==='institucion';
  var evs=eventos().filter(function(e){return e.comId===id&&vivo(e);});
  var ps=posts().filter(function(p){return (p.comId||p.instId)===id&&visible(p);}).slice(0,10);
  var mem=(IX.mem[id]||[]).slice(0,6);
  var wa='https://wa.me/?text='+encodeURIComponent((nac?'Unite a '+c.nombre+' en DORA.':c.nombre+' está por nacer en DORA: faltan '+(NACE-n)+' personas. Unite.'));
  var h='<div class="chero" style="--c:'+comColor(c)+'"><div class="between" style="align-items:flex-start">'+cav(c,'lg')+'<button type="button" class="x" data-a="cerrar" aria-label="Cerrar">'+ic('x',20)+'</button></div>'+
    '<h2 style="font-size:22px;margin-top:12px;line-height:1.25">'+esc(c.nombre)+'</h2><div class="row" style="gap:8px;margin-top:6px;flex-wrap:wrap">'+(inst?(c.verificado?'<span class="badge b-ver">'+ic('verified',13)+'Oficial</span>':'<span class="badge b-gris">Sin verificar</span>'):(nac?'<span class="badge b-material">'+ic('star',13)+'Activa</span>':'<span class="badge b-proyecto">'+ic('orbit',13)+'Por nacer</span>'))+'<span class="note">'+esc(comSub(c))+'</span></div>'+
    (c.descripcion?'<p class="post-text muted" style="margin-top:10px">'+esc(c.descripcion)+'</p>':'')+'</div>';
  h+='<div class="stack" style="gap:14px;margin-top:14px">';
  if(!nac){var seg='';for(var i=0;i<NACE;i++)seg+='<i'+(i<n?' class="on"':'')+'></i>';h+='<div class="card" style="padding:14px"><div class="tip"><div class="slots">'+seg+'</div><div class="tip-txt"><span>'+n+' de '+NACE+' · faltan '+(NACE-n)+' para que nazca</span></div></div></div>';}
  h+='<div class="row" style="gap:10px">'+(mem.length?'<div class="faces">'+mem.map(function(m){return av(m.nombre,m.uid,'sm');}).join('')+'</div>':'')+'<span class="note grow">'+pl(n,'miembro','miembros')+(evs.length?' · '+pl(evs.length,'evento próximo','eventos próximos'):'')+'</span></div>';
  h+='<div class="two">'+(miembro?'<button type="button" class="btn btn-soft" data-a="salir-com" data-id="'+esc(id)+'">'+ic('check',18)+'Sos miembro</button>':'<button type="button" class="btn btn-primary" data-a="unirme" data-id="'+esc(id)+'">'+ic('plus',18)+'Unirme</button>')+
    '<a class="btn btn-soft" href="'+esc(wa)+'" target="_blank" rel="noopener noreferrer">'+ic('send',18)+'Invitar</a></div>';
  if(miembro)h+='<div class="two"><button type="button" class="btn btn-soft btn-sm" data-a="publicar-en" data-id="'+esc(id)+'">'+ic('pen',16)+'Publicar aquí</button><button type="button" class="btn btn-soft btn-sm" data-a="evento-en" data-id="'+esc(id)+'">'+ic('rocket',16)+'Crear evento</button></div>';
  if(inst&&!c.verificado&&miembro)h+='<div class="card" style="padding:14px"><b>¿Trabajás en la dirección?</b><p class="muted small" style="margin:4px 0 10px">Pedí la verificación para que tenga el sello oficial y pueda publicar eventos para sus estudiantes.</p><button type="button" class="btn btn-soft btn-sm" data-a="pedir-ver" data-id="'+esc(id)+'">'+ic('verified',17)+'Pedir verificación</button></div>';
  if(evs.length)h+='<h3 class="h-sub" style="margin-top:4px">Próximos eventos</h3>'+evs.map(evCard).join('');
  h+='<h3 class="h-sub" style="margin-top:4px">Publicaciones</h3>'+(ps.length?ps.map(function(p){return postCard(p);}).join(''):'<p class="muted small">Todavía no hay publicaciones aquí.</p>');
  if(!inst)h+='<button type="button" class="btn btn-ghost btn-sm" style="align-self:center;color:var(--dim)" data-a="reportar" data-id="com:'+esc(id)+'">'+ic('flag',15)+'Reportar comunidad</button>';
  h+='</div>';
  return wrapSheet(c.nombre,h,'',true);
}

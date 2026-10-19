/**
 * VISTA PARA VOS: pantalla de inicio y las tarjetas de post y comunidad.
 */
/* --- Para vos --- */
function why(w,i){return w?'<div class="why">'+ic(i||'orbit',14)+'<span>'+esc(w)+'</span></div>':'';}
function vInicio(){
  var h='<div class="stack" style="gap:4px"><span class="eyebrow">Hola, '+esc(me.nombre.split(' ')[0])+'</span><h1 class="h-title">Para vos</h1></div>';
  var mc=misComs();
  h+='<div class="mycoms" aria-label="Tus comunidades">'+mc.map(function(c){return '<button type="button" data-a="com" data-id="'+esc(c.id)+'">'+cav(c,'lg')+'<span class="l">'+esc(c.nombre)+'</span></button>';}).join('')+
    '<button type="button" class="new" data-a="tab" data-id="explorar">'+'<span class="cav lg">'+ic('plus',24)+'</span><span class="l">'+(mc.length?'Explorar':'Unite a una')+'</span></button></div>';
  h+='<div class="chips" role="group" aria-label="Qué ver">'+[['todo','Todo'],['evento','Eventos'],['material','Material'],['proyecto','Proyectos'],['post','Ideas'],['pedido','Quieren aprender'],['com','Comunidades']].map(function(t){return '<button type="button" class="chip" data-a="ftipo" data-id="'+t[0]+'" aria-pressed="'+(ui.ftipo===t[0])+'">'+t[1]+'</button>';}).join('')+'</div>';
  if(mode==='local')h+='<div class="banner">'+ic('shield',16)+'<span>Sin conexión a la comunidad: lo que publiqués queda solo en este teléfono.</span></div>';
  if(mode==='loading')return h+'<div class="card muted">Cargando…</div>';
  var l=paraVos().filter(function(x){return ui.ftipo==='todo'||x.t===ui.ftipo;});
  if(!l.length)return h+emptyFeed();
  return h+l.slice(0,60).map(function(x){
    if(x.k==='evento')return feCard(x.o,x.w);
    if(x.k==='pedido')return pedCard(x.o,x.w);
    if(x.k==='com')return comFeed(x.o,x.w);
    return postCard(x.o,x.w);}).join('');
}
function emptyFeed(){
  return '<section class="card glow empty"><img class="iso" src="'+ISO+'" alt=""><b style="font-size:17px">'+(ui.ftipo==='todo'?'Tu Para vos está por despegar':'Nada por aquí todavía')+'</b>'+
    '<p class="muted small">Unite a comunidades y aquí te aparece lo que hacen. O empezá algo vos:</p><div class="steps">'+
    '<button type="button" data-a="tab" data-id="explorar"><span class="n">1</span><span>Unite a tu comunidad o creá una</span></button>'+
    '<button type="button" data-a="compose" data-id="evento"><span class="n">2</span><span>Proponé un evento y mirá si despega</span></button>'+
    '<button type="button" data-a="compose" data-id="material"><span class="n">3</span><span>Compartí algo que sabés</span></button></div></section>';
}
function badge(t){return (t==='material'||t==='plantilla')?'<span class="badge b-material">'+ic('book',13)+'Material</span>':t==='proyecto'?'<span class="badge b-proyecto">'+ic('grid',13)+'Proyecto</span>':'';}
function postCard(p,w){
  var liked=p.likes&&p.likes[me.uid],mine=p.autor&&p.autor.uid===me.uid,url=safeUrl(p.enlace),c=comOf(p.comId||p.instId);
  var h='<article class="card post">'+why(w)+'<div class="post-head">'+av(p.autor&&p.autor.nombre,p.autor&&p.autor.uid)+
    '<div class="who"><div class="name">'+esc(p.autor&&p.autor.nombre)+'</div><div class="meta">'+(c?esc(c.nombre)+' · ':'')+hace(p.creado)+'</div></div>'+
    badge(p.tipo)+(mine?'<button type="button" class="kebab" data-a="borrar" data-id="'+p.id+'" aria-label="Borrar publicación">'+ic('trash',18)+'</button>':'<button type="button" class="kebab" data-a="reportar" data-id="post:'+p.id+'" aria-label="Reportar publicación">'+ic('flag',17)+'</button>')+'</div>';
  if(p.titulo)h+='<div class="post-title">'+esc(p.titulo)+'</div>';
  if(p.texto)h+='<div class="post-text">'+esc(p.texto)+'</div>';
  if(p.img)h+='<img class="post-img" src="'+esc(p.img)+'" alt="'+esc(p.titulo||'Imagen')+'" loading="lazy">';
  if(url)h+='<a class="linkbtn" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+ic('link',18)+'<span>Abrir material</span></a>';
  if(p.prompt)h+='<div class="prompt">'+esc(p.prompt)+'</div>';
  var tags=pill(p.area||p.materia)+(p.grado?'<span class="pill plain">'+esc(p.grado)+'</span>':'');
  if(tags)h+='<div class="row" style="gap:6px;flex-wrap:wrap">'+tags+'</div>';
  h+='<div class="actions"><button type="button" class="act" data-a="like" data-id="'+p.id+'" aria-pressed="'+(!!liked)+'">'+ic('heart',18)+(likes(p)||'Me sirve')+'</button>'+
    '<button type="button" class="act" data-a="coms" data-id="'+p.id+'">'+ic('chat',18)+(nComs(p)||'Comentar')+'</button>'+
    (p.prompt?'<button type="button" class="act" data-a="copiar-post" data-id="'+p.id+'">'+ic('copy',18)+'Copiar</button><button type="button" class="act" data-a="usar-post" data-id="'+p.id+'">'+ic('spark',18)+'Usar</button>':'')+'</div></article>';
  return h;
}
function comFeed(c,w){
  var n=nMiem(c.id),seg='';for(var i=0;i<NACE;i++)seg+='<i'+(i<n?' class="on"':'')+'></i>';
  return '<article class="card fcom" data-a="com" data-id="'+esc(c.id)+'" role="button" tabindex="0" style="cursor:pointer">'+why(w,'orbit')+'<div class="row">'+cav(c,'lg')+'<div class="grow"><div class="post-title">'+esc(c.nombre)+'</div><div class="meta">'+esc(comSub(c))+' · creada por '+esc(c.creador&&c.creador.nombre)+'</div></div></div>'+
    (c.descripcion?'<div class="post-text muted">'+esc(c.descripcion.length>160?c.descripcion.slice(0,159)+'…':c.descripcion)+'</div>':'')+
    '<div class="tip"><div class="slots">'+seg+'</div><div class="tip-txt"><span>'+n+' de '+NACE+' · faltan '+(NACE-n)+' para que nazca</span></div></div>'+
    '<button type="button" class="btn btn-primary btn-sm" data-a="unirme" data-id="'+esc(c.id)+'">'+ic('plus',17)+'Unirme</button></article>';
}


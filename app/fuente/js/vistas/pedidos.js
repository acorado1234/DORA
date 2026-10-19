/**
 * VISTA PEDIDOS: "Quiero aprender" / "Yo lo enseño" y filtro por área.
 */
function areaChips(cur,act){return '<div class="chips" role="group" aria-label="Áreas"><button type="button" class="chip" data-a="'+act+'" data-id="" aria-pressed="'+(!cur)+'">Todas</button>'+AREAS.map(function(a){return '<button type="button" class="chip" style="--c:'+a[2]+'" data-a="'+act+'" data-id="'+a[0]+'" aria-pressed="'+(cur===a[0])+'"><i></i>'+a[1]+'</button>';}).join('')+'</div>';}
function vPedidos(){
  var l=list('pedidos').sort(function(a,b){return nVotos(b)-nVotos(a)||(a.creado<b.creado?1:-1);});
  var h='<p class="muted small">Pedí lo que querés aprender. Cuando muchos lo piden, alguien levanta la mano y lo enseña.</p><button type="button" class="composer" data-a="compose" data-id="pedido"><span class="ico">'+ic('hand',18)+'</span><span class="fake">¿Qué te gustaría aprender?</span></button>';
  if(mode==='loading')return h+'<div class="card muted">Cargando…</div>';
  if(!l.length)return h+'<div class="card muted small">Todavía no hay pedidos. Sé quien abre el primero.</div>';
  return h+l.map(function(p){return pedCard(p);}).join('');
}
function pedCard(p,w){
  var v=nVotos(p),yo=p.votos&&p.votos[me.uid],meta=p.meta||10,ev=p.tomado&&D.eventos[p.tomado.eventoId],a=p.autor||{};
  return '<article class="card ped">'+why(w,'hand')+'<div class="row" style="align-items:flex-start">'+av(a.nombre,a.uid)+'<div class="grow"><div class="post-title">'+esc(p.tema)+'</div><div class="meta">Lo pidió '+esc(a.nombre)+' · '+hace(p.creado)+'</div></div>'+(a.uid===me.uid?'<button type="button" class="kebab" data-a="borrar-ped" data-id="'+p.id+'" aria-label="Borrar pedido">'+ic('trash',18)+'</button>':'')+'</div>'+
    (p.detalle?'<div class="post-text muted">'+esc(p.detalle)+'</div>':'')+(p.area?'<div class="row" style="gap:6px">'+pill(p.area)+'</div>':'')+
    '<div class="votes"><span class="big">'+v+'</span><div class="grow"><div class="bar"><i style="width:'+Math.min(100,Math.round(v/meta*100))+'%"></i></div><div class="note" style="margin-top:4px">'+(v>=meta?'¡Hay grupo! Ya se puede armar el evento.':'Faltan '+(meta-v)+' para llegar a '+meta)+'</div></div></div>'+
    (ev?'<button type="button" class="linkbtn" data-a="ev" data-id="'+ev.id+'" style="width:100%;text-align:left">'+ic('rocket',18)+'<span>'+esc(p.tomado.nombre)+' lo enseña · ver evento</span></button>':
    '<div class="two"><button type="button" class="btn btn-soft btn-sm" data-a="votar" data-id="'+p.id+'" aria-pressed="'+(!!yo)+'"'+(yo?' style="color:var(--teal-hi)"':'')+'>'+ic(yo?'check':'hand',17)+(yo?'Lo quiero':'Yo también')+'</button><button type="button" class="btn btn-primary btn-sm" data-a="ensenar" data-id="'+p.id+'">'+ic('idea',17)+'Yo lo enseño</button></div>')+'</article>';
}


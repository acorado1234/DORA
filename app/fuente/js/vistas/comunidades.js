/**
 * VISTA COMUNIDADES: explorar, tarjetas y el cielo de estrellas.
 */
/* --- comunidades (explorar) --- */
function ccard(c){var n=nMiem(c.id),nac=nacio(c);
  return '<button type="button" class="ccard" data-a="com" data-id="'+esc(c.id)+'" style="--c:'+comColor(c)+'"><span class="cv">'+cav(c)+'</span><span class="cb"><b>'+esc(c.nombre)+'</b><span class="note">'+esc(comSub(c))+'</span><span class="note">'+(c.verificado?'<span style="color:var(--teal-hi)">'+ic('verified',12)+' Oficial</span> · ':'')+(nac?pl(n,'miembro','miembros'):'Por nacer · '+n+'/'+NACE)+'</span></span></button>';}
function vExplorar(){
  var all=Object.keys(IX.coms).map(function(k){return IX.coms[k];});
  var abiertas=all.filter(function(c){return c.tipo!=='institucion';});
  var h='<div class="between"><div class="stack" style="gap:4px"><span class="eyebrow">Comunidades</span><h1 class="h-title">Encontrá tu gente</h1></div><button type="button" class="btn btn-primary btn-sm" data-a="compose" data-id="comunidad">'+ic('plus',17)+'Crear</button></div>';
  h+=combo('buscar','Buscá comunidades, colegios, universidades');
  h+='<div class="chips" role="group" aria-label="Categorías"><button type="button" class="chip" data-a="excat" data-id="" aria-pressed="'+(!ui.excat)+'">Todas</button><button type="button" class="chip" data-a="excat" data-id="_inst" aria-pressed="'+(ui.excat==='_inst')+'">'+ic('school',15)+'Instituciones</button>'+AREAS.map(function(a){return '<button type="button" class="chip" style="--c:'+a[2]+'" data-a="excat" data-id="'+a[0]+'" aria-pressed="'+(ui.excat===a[0])+'"><i></i>'+a[1]+'</button>';}).join('')+'</div>';
  if(ui.excat==='_inst'){
    var inst=all.filter(function(c){return c.tipo==='institucion';}).sort(function(a,b){return (b.verificado?1:0)-(a.verificado?1:0)||nMiem(b.id)-nMiem(a.id)||a.nombre.localeCompare(b.nombre);});
    return h+'<div class="gal">'+inst.map(ccard).join('')+'</div>';
  }
  var filt=abiertas.filter(function(c){return !ui.excat||c.cat===ui.excat;});
  var vivas=filt.filter(nacio).sort(function(a,b){return nMiem(b.id)-nMiem(a.id);});
  var por=filt.filter(function(c){return !nacio(c);}).sort(function(a,b){return nMiem(b.id)-nMiem(a.id)||(a.creado<b.creado?1:-1);});
  if(mode==='loading')return h+'<div class="card muted">Cargando…</div>';
  if(!filt.length)h+='<section class="card glow empty"><img class="iso" src="'+ISO+'" alt=""><b style="font-size:17px">'+(ui.excat?'Todavía no hay comunidades de '+esc(areaN(ui.excat)):'Las comunidades están por nacer')+'</b><p class="muted small">Matemáticos, bailarines, lectores, robótica, arte. Creá la tuya: nace cuando llegan '+NACE+' personas.</p><button type="button" class="btn btn-primary" data-a="compose" data-id="comunidad">'+ic('plus',18)+'Crear una comunidad</button></section>';
  if(vivas.length)h+='<h2 class="h-sub">'+ic('star',15)+'Activas</h2><div class="gal">'+vivas.map(ccard).join('')+'</div>';
  if(por.length)h+='<h2 class="h-sub">'+ic('orbit',15)+'Por nacer</h2><p class="note" style="margin-top:-8px">Necesitan '+NACE+' miembros para existir. Quizá solo faltás vos.</p><div class="gal">'+por.map(ccard).join('')+'</div>';
  if(!ui.excat){var rk=ranking();h+='<h2 class="h-sub" style="margin-top:6px">'+ic('star',15)+'Constelación DORA</h2>'+sky(rk)+'<p class="note">Cada estrella es una comunidad; brilla más con lo que comparte, organiza y suma. Tocá una para entrar.</p>';
    if(rk.length)h+='<section class="card">'+rk.slice(0,8).map(function(r,i){return '<button type="button" class="rank" data-a="com" data-id="'+esc(r.com.id)+'"><span class="pos">'+(i+1)+'</span>'+cav(r.com,'sm')+'<span class="grow"><b>'+esc(r.com.nombre)+'</b><br><span class="note">'+pl(r.miem,'miembro','miembros')+' · '+pl(r.posts,'publicación','publicaciones')+' · '+pl(r.eventos,'evento','eventos')+'</span></span><span class="pts">'+r.score+'</span></button>';}).join('')+'</section>';}
  return h;
}
function sky(rk){
  var ids=Object.keys(IX.coms),sc={};rk.forEach(function(r,i){sc[r.com.id]={s:r.score,i:i};});
  var W=360,H=220,stars='',lines='',lab='',pos={};
  ids.forEach(function(id){var h=hash(id),h2=hash(id+'*');pos[id]=[18+(h%10007)/10007*(W-36),18+(h2%10007)/10007*(H-36)];});
  var tp=rk.slice(0,7);
  for(var k=1;k<tp.length;k++){var a=pos[tp[k-1].com.id],b=pos[tp[k].com.id];lines+='<line x1="'+a[0].toFixed(1)+'" y1="'+a[1].toFixed(1)+'" x2="'+b[0].toFixed(1)+'" y2="'+b[1].toFixed(1)+'" stroke="#B9A8FF" stroke-opacity=".35" stroke-width="1"/>';}
  ids.forEach(function(id){var p=pos[id],s=sc[id],mine=soyMiembro(id),r=s?Math.min(11,2.6+Math.sqrt(s.s)*1.2):1.5,col=s?comColor(IX.coms[id]):'#ffffff70';
    if(mine)stars+='<circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="'+(r+5).toFixed(1)+'" fill="none" stroke="#F2C14E" stroke-width="1.2" stroke-dasharray="2 3"/>';
    stars+='<circle class="'+(s?'tw':'')+'" style="animation-delay:'+(hash(id)%3000)+'ms" cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="'+r.toFixed(1)+'" fill="'+col+'"'+(s?' filter="url(#gl)"':'')+'/>';
    stars+='<circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="'+Math.max(10,r+4).toFixed(1)+'" fill="transparent" data-a="com" data-id="'+esc(id)+'"><title>'+esc(IX.coms[id].nombre)+'</title></circle>';
    if(s&&s.i<3){var nm=IX.coms[id].nombre.replace(/^(Colegio|Universidad|Instituto)( de| del)?\s+/,'');lab+='<text x="'+Math.min(W-40,Math.max(40,p[0])).toFixed(1)+'" y="'+Math.min(H-6,p[1]+r+13).toFixed(1)+'" fill="#CFE3DF" font-size="10" font-weight="700" text-anchor="middle" font-family="Quicksand,sans-serif" pointer-events="none">'+esc(nm.length>22?nm.slice(0,21)+'…':nm)+'</text>';}
  });
  return '<svg class="sky" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Constelación de comunidades: cada estrella es una comunidad y brilla más según su actividad. Las tuyas tienen anillo dorado."><defs><filter id="gl" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>'+lines+stars+lab+'</svg>';
}


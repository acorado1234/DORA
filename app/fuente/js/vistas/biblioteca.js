/**
 * VISTA BIBLIOTECA: plantillas oficiales y DORA IA.
 */
/* --- biblioteca --- */
function vBiblioteca(){
  var h='<div class="stack" style="gap:4px"><span class="eyebrow">Biblioteca</span><h1 class="h-title">'+(ui.bib==='ia'?'Prepará tu clase con DORA':'Plantillas para tu IA')+'</h1></div>';
  h+='<div class="seg" role="group" aria-label="Sección"><button type="button" data-a="bib" data-id="ia" aria-pressed="'+(ui.bib==='ia')+'">'+ic('spark',16)+'DORA IA</button><button type="button" data-a="bib" data-id="plantillas" aria-pressed="'+(ui.bib==='plantillas')+'">'+ic('book',16)+'Plantillas</button></div>';
  return h+(ui.bib==='ia'?vIA():vPlantillas());
}
function vPlantillas(){
  var q=ui.q.trim().toLowerCase();
  var of=OFICIALES.filter(function(t){return (ui.cat==='Todas'||t.cat===ui.cat)&&(!q||(t.t+' '+t.d+' '+t.p).toLowerCase().indexOf(q)>=0);});
  var com=posts().filter(function(p){return p.prompt&&visible(p)&&(!q||((p.titulo||'')+' '+(p.prompt||'')).toLowerCase().indexOf(q)>=0);});
  var h='<p class="muted small">Cambiá lo que está entre [corchetes] y usala con DORA o con tu IA de siempre.</p>';
  h+='<label class="sr" for="q">Buscar plantillas</label><input class="input" id="q" data-in="q" type="search" placeholder="Buscá: rúbrica, padres, ejercicios…" value="'+esc(ui.q)+'" autocomplete="off">';
  h+='<div class="chips" role="group" aria-label="Categorías">'+['Todas'].concat(CATS).map(function(c){return '<button type="button" class="chip" data-a="cat" data-id="'+c+'" aria-pressed="'+(ui.cat===c)+'">'+c+'</button>';}).join('')+'</div>';
  h+=of.length?of.map(function(t){return '<article class="card tpl"><div class="between"><span class="cat">'+esc(t.cat)+'</span><span class="badge b-oficial">DORA</span></div><h3>'+esc(t.t)+'</h3><p>'+esc(t.d)+'</p><div class="prompt">'+esc(t.p)+'</div>'+
    '<div class="two"><button type="button" class="btn btn-soft btn-sm" data-a="copiar-of" data-id="'+t.id+'">'+ic('copy',17)+'Copiar</button><button type="button" class="btn btn-primary btn-sm" data-a="usar-of" data-id="'+t.id+'">'+ic('spark',17)+'Usar con DORA</button></div></article>';}).join(''):'<div class="card muted">No hay plantillas oficiales con esa búsqueda.</div>';
  h+='<div class="between" style="margin-top:6px"><h2 class="h-sub">De la comunidad</h2><button type="button" class="btn btn-ghost btn-sm" data-a="compose" data-id="material">'+ic('plus',17)+'Compartir</button></div>';
  h+=com.length?com.map(function(p){return postCard(p);}).join(''):'<div class="card muted small">Todavía nadie ha compartido plantillas. Si una instrucción te funciona, compartila aquí.</div>';
  return h;
}
function vIA(){
  var I=ui.ia;
  var h='<p class="muted small">Elegí qué necesitás y DORA lo arma en segundos. Vos revisás y decidís.</p><section class="card stack" style="gap:14px" aria-label="Pedido">'+
    '<div class="field"><span class="lbl">¿Qué necesitás?</span><div class="chips wrapchips" role="group" aria-label="Tipo">'+TIPOS.map(function(t){return '<button type="button" class="chip" data-a="tipo" data-id="'+t.id+'" aria-pressed="'+(!I.from&&I.tipo===t.id)+'">'+t.l+'</button>';}).join('')+'</div></div>'+
    '<div class="two"><div class="field"><label for="ia-area">Área</label><select class="input" id="ia-area" data-in="ia" data-k="area">'+areaOpts(I.area)+'</select></div>'+
    '<div class="field"><label for="ia-grado">Grado</label><select class="input" id="ia-grado" data-in="ia" data-k="grado"><option value="">Elegí</option>'+GRADOS.map(function(g){return '<option'+(I.grado===g?' selected':'')+'>'+g+'</option>';}).join('')+'</select></div></div>'+
    '<div class="field"><label for="ia-tema">Tema</label><input class="input" id="ia-tema" data-in="ia" data-k="tema" maxlength="120" placeholder="Ej. Fracciones equivalentes" value="'+esc(I.tema)+'"></div>'+
    '<div class="field"><label for="ia-extra">Algo más (opcional)</label><textarea class="input" id="ia-extra" data-in="ia" data-k="extra" maxlength="1500" placeholder="Ej. Somos 38 estudiantes y no hay proyector.">'+esc(I.extra)+'</textarea></div>';
  if(I.from)h+='<div class="banner">'+ic('book',16)+'<span>Usando la plantilla: <b>'+esc(I.from.t)+'</b>. <button type="button" style="border:none;background:none;font-weight:700;padding:0;color:var(--teal-hi)" data-a="quitar-tpl">Quitar</button></span></div>';
  if(I.busy)h+='<div class="stack"><div class="thinking"><i></i><i></i><i></i> DORA está preparando tu material…</div><button type="button" class="btn btn-soft btn-sm" data-a="ia-stop">Detener</button></div>';
  else h+=(sampleFn?'<button type="button" class="btn btn-primary btn-block" data-a="ia-go">'+ic('spark',19)+'Crear con DORA</button>':'<button type="button" class="btn btn-primary btn-block" data-a="ia-copy-prompt">'+ic('copy',19)+'Copiar instrucción para tu IA</button><p class="note">DORA IA no está disponible en este dispositivo. Copiá la instrucción y pegala en la IA que usés.</p>');
  if(I.err)h+='<p class="small" style="color:var(--danger)">'+esc(I.err)+'</p>';
  h+='</section>';
  if(I.out)h+='<section class="stack" aria-label="Resultado"><div class="between"><h2 class="h-sub">Tu material</h2><span class="note">Revisalo antes de usarlo</span></div><div class="out">'+md(I.out)+'</div>'+
    (I.busy?'':'<div class="two"><button type="button" class="btn btn-soft btn-sm" data-a="ia-copy">'+ic('copy',17)+'Copiar</button><button type="button" class="btn btn-soft btn-sm" data-a="ia-share">'+ic('send',17)+'Compartir</button></div>')+'</section>';
  return h;
}


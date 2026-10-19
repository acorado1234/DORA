/**
 * HOJAS (campos): piezas de formulario reutilizables (foto, campo, input,
 * textarea, select, grado y "¿dónde lo publicás?").
 */
function fotoField(d,label){return (d.img?'<img class="post-img" src="'+esc(d.img)+'" alt="Vista previa"><div class="two"><label for="c-foto" class="btn btn-soft btn-sm">Cambiar foto</label><button type="button" class="btn btn-soft btn-sm" data-a="quitar-foto">Quitar</button></div>':'<label for="c-foto" class="photo-pick">'+ic('camera',30)+'<span>'+label+'</span></label>')+'<input type="file" id="c-foto" accept="image/*" class="sr" data-in="foto">';}
function fld(id,label,inner){return '<div class="field"><label for="'+id+'">'+label+'</label>'+inner+'</div>';}
function inp(id,k,v,ph,max,type){return '<input class="input" id="'+id+'" data-in="draft" data-k="'+k+'" '+(type?'type="'+type+'" ':'')+'maxlength="'+(max||80)+'" placeholder="'+esc(ph||'')+'" value="'+esc(v||'')+'">';}
function txa(id,k,v,ph,max,h){return '<textarea class="input" id="'+id+'" data-in="draft" data-k="'+k+'" maxlength="'+(max||1500)+'" placeholder="'+esc(ph||'')+'"'+(h?' style="min-height:'+h+'px"':'')+'>'+esc(v||'')+'</textarea>';}
function sel(id,k,opts,v){return '<select class="input" id="'+id+'" data-in="draft" data-k="'+k+'">'+opts.map(function(o){return '<option value="'+esc(o[0])+'"'+(String(v)===String(o[0])?' selected':'')+'>'+esc(o[1])+'</option>';}).join('')+'</select>';}
function gradoSel(v,empty){return '<select class="input" id="c-grado" data-in="draft" data-k="grado"><option value="">'+empty+'</option>'+GRADOS.map(function(g){return '<option'+(v===g?' selected':'')+'>'+g+'</option>';}).join('')+'</select>';}
function dondeSel(d){var mc=misComs();return fld('c-com','¿Dónde lo publicás?','<select class="input" id="c-com" data-in="draft" data-k="comId"><option value="">Todo DORA</option>'+mc.map(function(c){return '<option value="'+esc(c.id)+'"'+(d.comId===c.id?' selected':'')+'>'+esc(c.nombre)+'</option>';}).join('')+'</select>'+(mc.length?'':'<span class="note">Unite a comunidades para publicar dentro de ellas.</span>'));}

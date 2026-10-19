/**
 * BUSCADOR: el combo para elegir institución o comunidad.
 */
/* --- buscador de instituciones y comunidades --- */
function comRow(c){return cav(c,'sm')+'<span class="grow"><b>'+esc(c.nombre)+'</b>'+(c.verificado?' <span style="color:var(--teal-hi)">'+ic('verified',14)+'</span>':'')+'<br><span class="note">'+esc(comSub(c))+(c.tipo!=='institucion'?' · '+pl(nMiem(c.id),'miembro','miembros'):'')+'</span></span>';}
function comboList(ctx){
  var q=norm(ui.cq[ctx]),soloInst=ctx!=='buscar';
  if(ui.nueva&&ui.nueva.ctx===ctx){var n=ui.nueva;
    return '<div class="card stack" style="gap:10px;padding:14px"><b>Agregar «'+esc(n.nombre)+'»</b><div class="two"><div class="field"><label for="ni-tipo">Tipo</label><select class="input" id="ni-tipo" data-in="nueva" data-k="tipo">'+TIPOS_INST.map(function(t){return '<option'+(n.tipo===t?' selected':'')+'>'+t+'</option>';}).join('')+'</select></div>'+
      '<div class="field"><label for="ni-depto">Departamento</label><select class="input" id="ni-depto" data-in="nueva" data-k="depto">'+DEPTOS.map(function(d){return '<option'+(n.depto===d?' selected':'')+'>'+d+'</option>';}).join('')+'</select></div></div>'+
      '<div class="two"><button type="button" class="btn btn-soft btn-sm" data-a="nueva-cancel">Cancelar</button><button type="button" class="btn btn-primary btn-sm" data-a="nueva-ok">Agregar</button></div><p class="note">Aparecerá sin sello oficial hasta que la institución lo verifique.</p></div>';}
  if(!q)return '';
  var arr=Object.keys(IX.coms).map(function(k){return IX.coms[k];}).filter(function(c){return !soloInst||c.tipo==='institucion';});
  var res=arr.filter(function(c){return norm(c.nombre).indexOf(q)>=0;}).sort(function(a,b){return (b.verificado?1:0)-(a.verificado?1:0)||a.nombre.length-b.nombre.length;}).slice(0,6);
  var exact=arr.some(function(c){return norm(c.nombre)===q;});
  return res.map(function(c){return '<button type="button" class="citem" data-a="pick-inst" data-ctx="'+ctx+'" data-id="'+esc(c.id)+'">'+comRow(c)+'</button>';}).join('')+
    (exact||q.length<3?'':'<button type="button" class="citem add" data-a="nueva-inst" data-ctx="'+ctx+'">'+ic('plus',18)+'<span class="grow">'+(ctx==='buscar'?'Agregar la institución':'No está: agregar')+' «'+esc(ui.cq[ctx].trim())+'»</span></button>');
}
function combo(ctx,ph){
  var s=ui.pick[ctx];
  if(s)return '<div class="picked">'+comRow(s)+'<button type="button" class="btn btn-ghost btn-sm" data-a="unpick" data-id="'+ctx+'">Cambiar</button></div>';
  return '<div class="combo"><input class="input" id="cq-'+ctx+'" data-in="combo" data-ctx="'+ctx+'" placeholder="'+esc(ph)+'" value="'+esc(ui.cq[ctx])+'" autocomplete="off" aria-controls="cl-'+ctx+'"><div class="combo-list" id="cl-'+ctx+'">'+comboList(ctx)+'</div></div>';
}
function refreshCombo(ctx){var el=document.getElementById('cl-'+ctx);if(el)el.innerHTML=comboList(ctx);}


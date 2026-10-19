/**
 * HOJA PERFIL: tu perfil y salir.
 */
function perfilSheet(){
  var mine=posts().filter(function(p){return p.autor&&p.autor.uid===me.uid;}),lk=mine.reduce(function(t,p){return t+likes(p);},0);
  var desp=eventos().filter(soyOrg).filter(function(e){var s=estado(e);return s==='confirmado'||s==='lleno'||s==='realizado';}).length;
  return wrapSheet('Tu perfil','<div class="row" style="margin-bottom:16px">'+av(me.nombre,me.uid,'lg')+'<div class="grow"><b style="font-size:18px">'+esc(me.nombre)+'</b><br><span class="note">'+esc([me.rol,areaN(me.area),me.inst].filter(Boolean).join(' · '))+'</span></div></div>'+
    '<div class="stats" style="margin-bottom:16px"><div><b>'+mine.length+'</b><span>publicaciones</span></div><div><b>'+lk+'</b><span>veces sirvió</span></div><div><b>'+desp+'</b><span>eventos despegados</span></div></div>'+
    '<form id="fPerfil" class="stack" style="gap:12px" novalidate><div class="field"><label for="p-nombre">Nombre</label><input class="input" id="p-nombre" name="nombre" maxlength="40" value="'+esc(me.nombre)+'"></div>'+
    '<div class="two"><div class="field"><label for="p-rol">¿Quién sos?</label><select class="input" id="p-rol" name="rol">'+ROLES.map(function(r){return '<option'+(me.rol===r?' selected':'')+'>'+r+'</option>';}).join('')+'</select></div>'+
    '<div class="field"><label for="p-area">Lo que más te mueve</label><select class="input" id="p-area" name="area">'+areaOpts(me.area)+'</select></div></div>'+
    '<div class="field"><label for="cq-perfil">Tu institución (opcional)</label>'+combo('perfil','Buscá tu institución')+'</div>'+
    '<button type="submit" class="btn btn-primary btn-block">Guardar cambios</button></form>'+
    '<button type="button" class="btn btn-ghost btn-block" style="margin-top:6px" data-a="salir">Salir de este teléfono</button>');
}


/**
 * VISTA BIENVENIDA: registro inicial con la casilla de mayor de 18.
 */
/* --- bienvenida --- */
function vOnb(){
  var o=ui.onb;
  return '<div class="onb gutter"><div class="wrap stack" style="gap:18px">'+
    '<div class="hero"><span class="prism" aria-hidden="true"></span><span class="streak" aria-hidden="true"></span><span class="core" aria-hidden="true"></span><span class="flare" aria-hidden="true"></span><span class="flare h" aria-hidden="true"></span><img class="iso" src="'+ISO+'" alt="Monja blanca, símbolo de DORA"><h1 class="sr">DORA</h1><img class="wm" src="'+WORD+'" alt="">'+
    '<p class="lead">Las comunidades que aprenden, enseñan y crean en Guatemala, en un solo lugar.</p></div>'+
    '<form id="fOnb" class="card stack" style="gap:14px" novalidate>'+
    '<div class="field"><label for="o-nombre">Tu nombre</label><input class="input" id="o-nombre" data-in="onb" data-k="nombre" autocomplete="name" maxlength="40" placeholder="Ej. Ana López" value="'+esc(o.nombre)+'"></div>'+
    '<div class="two"><div class="field"><label for="o-rol">¿Quién sos?</label><select class="input" id="o-rol" data-in="onb" data-k="rol">'+ROLES.map(function(r){return '<option'+(o.rol===r?' selected':'')+'>'+r+'</option>';}).join('')+'</select></div>'+
    '<div class="field"><label for="o-area">Lo que más te mueve</label><select class="input" id="o-area" data-in="onb" data-k="area">'+areaOpts(o.area)+'</select></div></div>'+
    '<div class="field"><label for="cq-onb">Tu colegio o universidad (opcional)</label>'+combo('onb','Buscá tu institución')+'</div>'+
    '<label class="check"><input type="checkbox" data-in="onb" data-k="adulto"'+(o.adulto?' checked':'')+'><span>Tengo 18 años o más. <span class="note">Los estudiantes de colegio participan a través de su institución.</span></span></label>'+
    '<button type="submit" class="btn btn-primary btn-block">Entrar a DORA</button>'+
    '<p class="note" style="text-align:center">Tu nombre se ve en lo que publicás.</p></form></div></div>';
}


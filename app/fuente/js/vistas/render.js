/**
 * RENDER: estado de la interfaz (ui), el ciclo de dibujo (render/doRender),
 * encabezado (top) y barra de pestañas (tabbar).
 */
/* ================= interfaz ================= */
var ui={tab:'inicio',ftipo:'todo',evTab:'agenda',evArea:'',evMod:'',bib:'ia',cat:'Todas',q:'',excat:'',sheet:null,
  ia:{area:'',grado:'',tema:'',tipo:'plan',extra:'',busy:false,out:'',err:'',from:null},
  draft:{},onb:{nombre:'',area:'',rol:'Docente',adulto:false},cq:{onb:'',perfil:'',buscar:''},pick:{onb:null,perfil:null},nueva:null,cupos:1,burst:null};
if(me)ui.ia.area=me.area||'';
if(prev){ui.onb={nombre:prev.nombre||'',area:areaId(prev.area||prev.materia)||'',rol:ROLES.indexOf(prev.rol)>=0?prev.rol:'Docente',adulto:false};}
var app=document.getElementById('app'),layer=document.getElementById('layer');
var rq=null,pending=false;
function typing(){var a=document.activeElement;return a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'||a.tagName==='SELECT');}
function render(){if(rq)return;rq=requestAnimationFrame(function(){rq=null;doRender();});}
function doRender(force){
  if(typing()&&!force){pending=true;return;}
  buildIdx();
  var y=window.scrollY,sh=document.querySelector('.sheet>.wrap'),sy=sh?sh.scrollTop:0;
  if(!me){app.innerHTML=vOnb();layer.innerHTML='';return;}
  var v=ui.tab==='eventos'?vEventos():ui.tab==='biblioteca'?vBiblioteca():ui.tab==='explorar'?vExplorar():vInicio();
  app.innerHTML=top()+'<main class="page wrap gutter">'+v+'</main>'+tabbar();
  var had=!!sh;layer.innerHTML=sheet();
  var sh2=document.querySelector('.sheet>.wrap');
  if(sh2&&had){sh2.parentNode.style.animation='none';var sc=document.querySelector('.scrim');if(sc)sc.style.animation='none';sh2.scrollTop=sy;}
  try{window.scrollTo(0,y);}catch(e){}
}
document.addEventListener('focusout',function(){setTimeout(function(){if(pending&&!typing()){pending=false;doRender();}},60);});

function top(){return '<header class="top gutter"><div class="wrap"><div class="brand"><img class="iso" src="'+ISO+'" alt=""><img class="wm" src="'+WORD+'" alt="DORA"></div><button type="button" class="avbtn" data-a="perfil" aria-label="Tu perfil">'+av(me.nombre,me.uid)+'</button></div></header>';}
function tabbar(){
  var t=[['inicio','Para vos','home'],['explorar','Comunidades','compass'],['nuevo',null,'plus'],['eventos','Eventos','cal'],['biblioteca','Biblioteca','book']];
  return '<nav class="tabbar" aria-label="Principal"><div class="wrap gutter">'+t.map(function(x){
    if(!x[1])return '<button type="button" class="fab" data-a="nuevo" aria-label="Crear">'+ic('plus',28,2.4)+'</button>';
    return '<button type="button" class="tab" data-a="tab" data-id="'+x[0]+'"'+(ui.tab===x[0]?' aria-current="page"':'')+'>'+ic(x[2],23)+x[1]+'</button>';}).join('')+'</div></nav>';
}


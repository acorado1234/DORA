/**
 * ACCIONES: qué pasa al tocar cada botón (objeto A, por data-a="...").
 * Para encontrar un botón: buscá su data-a en las vistas y luego aquí.
 */
/* ================= acciones ================= */
function autor(){return {uid:me.uid,nombre:me.nombre,area:me.area||'',rol:me.rol||''};}
function ensureInst(i){if(!i||!i.nuevo)return;setDoc('comunidades',i.id,{nombre:i.nombre,tipo:'institucion',sub:i.sub||'Colegio',depto:i.depto||'',verificado:false,creador:{uid:me?me.uid:'',nombre:me?me.nombre:''},creado:new Date().toISOString()});}
function joinInst(id){if(!id||!me)return;var mid=id+'__'+me.uid;if(!D.miembros[mid])setDoc('miembros',mid,{comId:id,uid:me.uid,nombre:me.nombre,creado:new Date().toISOString()});}
function openSheet(s){ui.sheet=s;layer.innerHTML='';doRender(true);var w=document.querySelector('.sheet>.wrap');if(w)w.scrollTop=0;}
function defaultFecha(){var d=new Date(Date.now()+3*86400000),p=function(n){return (n<10?'0':'')+n;};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T16:00';}
var A={
  tab:function(id){ui.tab=id;ui.sheet=null;doRender(true);try{window.scrollTo(0,0);}catch(e){}},
  ftipo:function(id){ui.ftipo=id;doRender(true);},
  excat:function(id){ui.excat=id||'';doRender(true);},
  evtab:function(id){ui.evTab=id;doRender(true);},
  evarea:function(id){ui.evArea=id||'';doRender(true);},
  evmod:function(id){ui.evMod=id||'';doRender(true);},
  bib:function(id){ui.bib=id;doRender(true);},
  cat:function(id){ui.cat=id;doRender(true);},
  nuevo:function(){ui.draft={};openSheet({t:'nuevo'});},
  compose:function(t,b){var pre=ui.draft&&ui.draft._pre;ui.draft={area:t==='post'?'':(me.area||''),comId:pre||''};
    if(t==='evento'){ui.draft.modalidad='virtual';ui.draft.minimo=5;ui.draft.dur=60;ui.draft.cierreH=24;ui.draft.publico='todos';ui.draft.fecha=defaultFecha();}
    if(t==='pedido')ui.draft.meta=10;if(t==='comunidad'){ui.draft.color=COLORES[hash(Date.now())%COLORES.length];}
    openSheet({t:'compose',tipo:t});},
  'publicar-en':function(id){ui.draft={_pre:id};openSheet({t:'nuevo'});},
  'evento-en':function(id){ui.draft={_pre:id};A.compose('evento');},
  color:function(c){ui.draft.color=c;doRender(true);},
  modalidad:function(m){ui.draft.modalidad=m;doRender(true);},
  porcom:function(v){ui.draft.porCom=v==='1';doRender(true);},
  min:function(dv){var c=ui.draft.minimo||5,n=Number(dv),st=(c>20||(c===20&&n>0))?5:1;ui.draft.minimo=Math.max(2,Math.min(500,c+n*st));doRender(true);},
  cupos:function(dv){ui.cupos=Math.max(1,Math.min(60,ui.cupos+Number(dv)));doRender(true);},
  'quitar-foto':function(){delete ui.draft.img;doRender(true);},
  'ev-ia':evIA,
  cerrar:function(){ui.sheet=null;ui.nueva=null;doRender(true);},
  perfil:function(){ui.pick.perfil=me.instId?comOf(me.instId):null;ui.cq.perfil='';openSheet({t:'perfil'});},
  salir:function(){marcarSalida();me=null;ui.sheet=null;ui.pick.onb=null;doRender(true);},
  like:function(id){var p=D.posts[id];if(!p)return;var o={};o[me.uid]=!(p.likes&&p.likes[me.uid]);updDoc('posts',id,{likes:o});},
  coms:function(id){openSheet({t:'coms',id:id});},
  borrar:function(id){openSheet({t:'borrar',id:id});},
  'borrar-ok':function(id){ui.sheet=null;delDoc('posts',id);toast('Publicación borrada.');},
  'borrar-ped':function(id){delDoc('pedidos',id);toast('Pedido borrado.');},
  reportar:function(id){ui.rep=id;openSheet({t:'reportar'});},
  'reportar-ok':function(motivo){var r=ui.rep||'';ui.sheet=null;doRender(true);sendOnly('reportes',slug(r)+'-'+me.uid,{ref:r,motivo:motivo,uid:me.uid,nombre:me.nombre,creado:new Date().toISOString()},'Gracias. Lo vamos a revisar.');},
  'copiar-post':function(id){var p=D.posts[id];if(p)copyText(p.prompt);},
  'usar-post':function(id){var p=D.posts[id];if(!p)return;ui.ia.from={t:p.titulo||'Plantilla de la comunidad',p:p.prompt};ui.ia.out='';ui.bib='ia';A.tab('biblioteca');},
  'copiar-of':function(id){var t=OFICIALES.filter(function(x){return x.id===id;})[0];if(t)copyText(t.p);},
  'usar-of':function(id){var t=OFICIALES.filter(function(x){return x.id===id;})[0];if(!t)return;ui.ia.from=t;ui.ia.out='';ui.bib='ia';A.tab('biblioteca');},
  'quitar-tpl':function(){ui.ia.from=null;doRender(true);},
  tipo:function(id){ui.ia.tipo=id;ui.ia.from=null;doRender(true);},
  'ia-go':iaGo,
  'ia-stop':function(){if(iaCtl)iaCtl.abort();},
  'ia-copy':function(){copyText(ui.ia.out);},
  'ia-copy-prompt':function(){if(!ui.ia.tema.trim()&&!ui.ia.from){ui.ia.err='Escribí el tema primero.';doRender(true);return;}copyText(buildPrompt());},
  'ia-share':function(){var I=ui.ia,tl=I.from?I.from.t:(TIPOS.filter(function(t){return t.id===I.tipo;})[0]||{}).l;ui.draft={titulo:((tl||'Material')+(I.tema?': '+I.tema:'')).slice(0,80),prompt:buildPrompt(),texto:'Lo armé con DORA IA y me sirvió. Así le pedí:',area:I.area,comId:''};openSheet({t:'compose',tipo:'material'});},
  ev:function(id){ui.cupos=1;if(ui.burst!==id)ui.burst=null;openSheet({t:'ev',id:id});},
  com:function(id){openSheet({t:'com',id:id});},
  unirme:function(id){unirme(id);},
  'salir-com':function(id){salirCom(id);},
  apuntar:function(id){
    var e=D.eventos[id];if(!e)return;var s=estado(e);if(s!=='despegando'&&s!=='confirmado'){toast('Este evento ya no recibe inscripciones.');return;}
    var antes=total(e),libre=e.maximo?e.maximo-antes:999,c=(e.publico==='estudiantes'||e.publico==='familias')?Math.min(ui.cupos,libre):1;if(c<1){toast('No quedan cupos.');return;}
    var o={};o[me.uid]={nombre:me.nombre,cupos:c,creado:new Date().toISOString()};
    if(antes<e.minimo&&antes+c>=e.minimo){ui.burst=id;toast('¡Despegó! Con vos, el evento existe.',true);}else toast(antes+c<e.minimo?'Estás dentro. Faltan '+(e.minimo-antes-c)+' para que exista.':'Estás dentro.');
    updDoc('eventos',id,{inscritos:o});},
  'salir-ev':function(id){var o={};o[me.uid]=null;updDoc('eventos',id,{inscritos:o});toast('Listo, liberaste tu lugar.');},
  'cancelar-ev':function(id){openSheet({t:'cancelar-ev',id:id});},
  'cancelar-ok':function(id){updDoc('eventos',id,{cancelado:true});ui.sheet=null;doRender(true);toast('Evento cancelado.');},
  share:function(id){var e=D.eventos[id];if(e&&navigator.share){navigator.share({text:shareText(e)}).catch(function(){});return false;}return true;},
  votar:function(id){var p=D.pedidos[id];if(!p)return;var o={};o[me.uid]=!(p.votos&&p.votos[me.uid]);updDoc('pedidos',id,{votos:o});},
  ensenar:function(id){var p=D.pedidos[id];if(!p)return;ui.draft={_pre:p.comId&&soyMiembro(p.comId)?p.comId:''};A.compose('evento');ui.draft.titulo=String(p.tema).slice(0,80);ui.draft.area=p.area||me.area||'';ui.draft.minimo=Math.max(2,Math.min(nVotos(p)||5,20));ui.draft.pedidoId=id;doRender(true);},
  'pick-inst':function(id,b){var ctx=b.dataset.ctx,c=comOf(id);if(!c)return;if(ctx==='buscar'){ui.cq.buscar='';A.com(id);return;}ui.pick[ctx]=c;ui.cq[ctx]='';doRender(true);},
  unpick:function(ctx){ui.pick[ctx]=null;doRender(true);var n=document.getElementById('cq-'+ctx);if(n)n.focus();},
  'nueva-inst':function(_,b){var ctx=b.dataset.ctx;ui.nueva={ctx:ctx,nombre:ui.cq[ctx].trim().slice(0,80),tipo:'Colegio',depto:'Guatemala'};refreshCombo(ctx);},
  'nueva-cancel':function(){var c=ui.nueva&&ui.nueva.ctx;ui.nueva=null;if(c)refreshCombo(c);},
  'nueva-ok':function(){var n=ui.nueva;if(!n)return;var i={id:'i-'+slug(n.nombre),nombre:n.nombre,tipo:'institucion',sub:n.tipo,depto:n.depto,verificado:false,nuevo:true};ui.nueva=null;ui.cq[n.ctx]='';
    if(n.ctx==='buscar'){ensureInst(i);doRender(true);A.com(i.id);toast('Institución agregada.');return;}ui.pick[n.ctx]=i;doRender(true);},
  'pedir-ver':function(id){sendOnly('verificaciones',slug(id)+'-'+me.uid,{comId:id,nombre:comName(id),uid:me.uid,quien:me.nombre,rol:me.rol,creado:new Date().toISOString()},'Solicitud enviada. La revisamos y te confirmamos.');}
};
document.addEventListener('mousedown',function(e){if(e.target.closest&&e.target.closest('.combo-list .citem'))e.preventDefault();});
document.addEventListener('click',function(ev){var b=ev.target.closest('[data-a]');if(!b)return;var f=A[b.dataset.a];if(!f)return;var r=f(b.dataset.id,b,ev);if(r!==true)ev.preventDefault();});
document.addEventListener('keydown',function(ev){
  if(ev.key==='Escape'&&ui.sheet){ui.sheet=null;doRender(true);return;}
  if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches&&ev.target.matches('article[data-a]')){ev.preventDefault();ev.target.click();}
});
document.addEventListener('input',function(ev){
  var t=ev.target,k=t.dataset&&t.dataset.in;if(!k)return;
  var v=t.type==='checkbox'?t.checked:t.value;
  if(k==='onb')ui.onb[t.dataset.k]=v;
  else if(k==='ia')ui.ia[t.dataset.k]=v;
  else if(k==='draft'){ui.draft[t.dataset.k]=v;if(ui.sheet&&ui.sheet.tipo==='comunidad'&&t.dataset.k==='nombre'){var pv=document.querySelector('.sheet .card.row b');if(pv)pv.textContent=v||'Tu comunidad';var ca=document.querySelector('.sheet .card.row .cav');if(ca)ca.textContent=comIni(v||'Tu comunidad');}}
  else if(k==='nueva'&&ui.nueva)ui.nueva[t.dataset.k]=v;
  else if(k==='combo'){var c=t.dataset.ctx;ui.cq[c]=v;if(ui.nueva&&ui.nueva.ctx===c)ui.nueva=null;refreshCombo(c);}
  else if(k==='q'){ui.q=v;clearTimeout(window.__qt);window.__qt=setTimeout(function(){var pos=t.selectionStart;doRender(true);var n=document.getElementById('q');if(n){n.focus();try{n.setSelectionRange(pos,pos);}catch(e){}}},220);}
});
document.addEventListener('change',function(ev){var t=ev.target,k=t.dataset&&t.dataset.in;if(!k)return;var v=t.type==='checkbox'?t.checked:t.value;
  if(k==='foto'){leerFoto(t.files&&t.files[0]);return;}
  if(k==='draft'){ui.draft[t.dataset.k]=v;if(t.dataset.k==='publico'||t.dataset.k==='comId'){if(t.dataset.k==='comId'){var cc=comOf(v);if(!(cc&&cc.tipo==='institucion'&&cc.verificado)&&ui.draft.publico==='estudiantes')ui.draft.publico='todos';if(!v)ui.draft.porCom=false;}doRender(true);}}
  else if(k==='ia')ui.ia[t.dataset.k]=v;else if(k==='onb')ui.onb[t.dataset.k]=v;else if(k==='nueva'&&ui.nueva)ui.nueva[t.dataset.k]=v;});
document.addEventListener('submit',function(ev){
  ev.preventDefault();var f=ev.target,now=new Date().toISOString();
  if(f.id==='fOnb'){
    var o=ui.onb,pk=ui.pick.onb;if(!o.nombre.trim()){toast('Escribí tu nombre.');return;}if(!o.adulto){toast('Por ahora DORA es para mayores de 18.');return;}
    me={uid:(prev&&prev.uid)||('u'+Math.random().toString(36).slice(2,10)+Date.now().toString(36)),nombre:o.nombre.trim().slice(0,40),instId:pk?pk.id:'',inst:pk?pk.nombre:'',area:o.area,rol:o.rol||'Otro',adulto:true};
    saveMe();prev=null;if(pk){ensureInst(pk);joinInst(pk.id);}ui.ia.area=me.area||'';doRender(true);toast('Bienvenida a DORA, '+me.nombre.split(' ')[0]+'.');return;
  }
  if(f.id==='fCompose'){
    var tipo=ui.sheet&&ui.sheet.tipo,d=ui.draft,id;
    var comId=d.comId&&comOf(d.comId)?d.comId:'';
    if(tipo==='comunidad'){
      var nm=(d.nombre||'').trim();if(nm.length<3){toast('Ponele nombre a la comunidad.');return;}if(!d.area){toast('Elegí una categoría.');return;}
      var dup=Object.keys(IX.coms).some(function(k){return norm(IX.coms[k].nombre)===norm(nm);});if(dup){toast('Ya existe una comunidad con ese nombre. Buscala y unite.');return;}
      id='c-'+slug(nm)+'-'+Math.random().toString(36).slice(2,6);
      setDoc('comunidades',id,{nombre:nm.slice(0,60),tipo:'abierta',cat:d.area,descripcion:(d.descripcion||'').trim().slice(0,600),color:d.color||COLORES[0],verificado:false,creador:{uid:me.uid,nombre:me.nombre},creado:now});
      setDoc('miembros',id+'__'+me.uid,{comId:id,uid:me.uid,nombre:me.nombre,creado:now});
      ui.draft={};ui.tab='explorar';ui.sheet={t:'com',id:id};layer.innerHTML='';doRender(true);toast('Creada. Invitá a '+(NACE-1)+' personas para que nazca.');return;
    }
    if(tipo==='evento'){
      if(!(d.titulo||'').trim()){toast('Ponele nombre al evento.');return;}
      if(!d.area){toast('Elegí el área del evento.');return;}
      var fe=d.fecha?new Date(d.fecha):null;if(!fe||isNaN(fe.getTime())){toast('Elegí la fecha y hora.');return;}
      if(fe.getTime()<Date.now()+3600000){toast('La fecha tiene que ser al menos en una hora.');return;}
      if(d.modalidad==='presencial'&&!(d.lugar||'').trim()){toast('Escribí dónde será.');return;}
      if(d.modalidad!=='presencial'&&(d.enlace||'').trim()&&!safeUrl(d.enlace)){toast('El enlace debe empezar con https://');return;}
      var mx=Number(d.maximo)||0,mn=d.minimo||5;if(mx&&mx<mn){toast('El cupo máximo no puede ser menor que el mínimo.');return;}
      var cc=comId&&comOf(comId),pub=d.publico||'todos';if(pub==='estudiantes'&&!(cc&&cc.tipo==='institucion'&&cc.verificado))pub='todos';
      var ci=Math.max(Date.now()+600000,fe.getTime()-Number(d.cierreH||24)*3600000);
      var e={titulo:d.titulo.trim().slice(0,80),area:d.area,modalidad:d.modalidad==='presencial'?'presencial':'virtual',fecha:fe.toISOString(),dur:Number(d.dur)||60,minimo:mn,maximo:mx||null,cierre:new Date(ci).toISOString(),
        publico:pub,edadMin:Number(d.edadMin)||0,descripcion:(d.descripcion||'').trim().slice(0,1500),organizador:autor(),comId:comId,porCom:!!(comId&&d.porCom),inscritos:{},creado:now};
      if(e.modalidad==='presencial')e.lugar=d.lugar.trim().slice(0,100);else e.enlace=safeUrl(d.enlace);
      id=nid('e');setDoc('eventos',id,e);
      if(d.pedidoId&&D.pedidos[d.pedidoId])updDoc('pedidos',d.pedidoId,{tomado:{eventoId:id,nombre:me.nombre,uid:me.uid}});
      ui.draft={};ui.tab='eventos';ui.evTab='mios';ui.sheet={t:'ev',id:id};layer.innerHTML='';doRender(true);toast('Publicado. Compartilo para llegar a '+mn+'.');return;
    }
    if(tipo==='pedido'){
      if(!(d.tema||'').trim()){toast('Escribí qué querés aprender.');return;}
      var vv={};vv[me.uid]=true;
      setDoc('pedidos',nid('q'),{tema:d.tema.trim().slice(0,100),area:d.area||'',detalle:(d.detalle||'').trim().slice(0,500),meta:Number(d.meta)||10,autor:autor(),comId:comId,votos:vv,creado:now});
      ui.draft={};ui.sheet=null;ui.tab='eventos';ui.evTab='aprender';doRender(true);toast('Pedido publicado. Invitá a otros a sumarse.');return;
    }
    if(tipo==='post'&&!(d.texto||'').trim()){toast('Escribí algo para publicar.');return;}
    if(tipo==='material'&&!(d.titulo||'').trim()){toast('Ponele nombre al material.');return;}
    if(tipo==='material'&&!(d.texto||'').trim()&&!(d.enlace||'').trim()&&!(d.prompt||'').trim()&&!d.img){toast('Agregá una descripción, enlace, foto o instrucción.');return;}
    if((d.enlace||'').trim()&&!safeUrl(d.enlace)){toast('El enlace debe empezar con https://');return;}
    if(tipo==='proyecto'&&!(d.titulo||'').trim()){toast('Ponele título al proyecto.');return;}
    var obj={tipo:tipo,comId:comId,autor:autor(),creado:now,likes:{},comentarios:{}};
    ['titulo','texto','prompt'].forEach(function(k){if((d[k]||'').trim())obj[k]=d[k].trim().slice(0,k==='titulo'?80:2500);});
    if(d.area)obj.area=d.area;if(d.grado)obj.grado=d.grado;if(d.img)obj.img=d.img;if(safeUrl(d.enlace))obj.enlace=safeUrl(d.enlace);
    var back=ui.sheet&&comId&&ui.tab==='explorar';
    ui.sheet=null;ui.draft={};if(!back){ui.tab='inicio';ui.ftipo='todo';}
    setDoc('posts',nid('p'),obj);toast('Publicado.');if(back)openSheet({t:'com',id:comId});else try{window.scrollTo(0,0);}catch(e){}return;
  }
  if(f.id==='fEnlace'){var en=document.getElementById('enl'),u=(en&&en.value||'').trim();if(u&&!safeUrl(u)){toast('El enlace debe empezar con https://');return;}en.blur();updDoc('eventos',f.dataset.id,{enlace:safeUrl(u)});toast(u?'Enlace guardado.':'Enlace quitado.');return;}
  if(f.id==='fCom'){var ta=document.getElementById('com'),txt=(ta&&ta.value||'').trim();if(!txt)return;var o2={};o2[nid('c')]={uid:me.uid,nombre:me.nombre,texto:txt.slice(0,600),creado:now};ta.value='';ta.blur();updDoc('posts',f.dataset.id,{comentarios:o2});return;}
  if(f.id==='fPerfil'){
    var n=f.nombre.value.trim(),pk2=ui.pick.perfil;if(!n){toast('El nombre no puede quedar vacío.');return;}
    me.nombre=n.slice(0,40);me.instId=pk2?pk2.id:'';me.inst=pk2?pk2.nombre:'';me.area=f.area.value;me.rol=f.rol.value;saveMe();if(pk2){ensureInst(pk2);joinInst(pk2.id);}ui.sheet=null;doRender(true);toast('Perfil actualizado.');
  }
});


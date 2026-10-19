/**
 * PARA VOS (algoritmo): mezcla y ordena posts, eventos y comunidades del feed.
 * Si el orden del feed se ve raro, el cambio va aquí.
 */
/* ================= Para vos: mezcla y ordena todo =================
   puntaje = (tipo + afinidad + interacción + urgencia) × frescura. Afinidad: tus comunidades, tu institución, tu área. */
function paraVos(){
  var now=Date.now(),out=[];
  function fresco(iso,horas){var h=(now-new Date(iso).getTime())/3600000;return 1/(1+Math.max(0,h)/(horas||48));}
  function afin(comId,area){var a=0,w='';var c=comId&&comOf(comId);
    if(c&&soyMiembro(comId)){a+=3;w=(comId===me.instId?'Tu institución · ':'Tu comunidad · ')+c.nombre;}
    if(area&&area===me.area){a+=2;if(!w)w='Porque te interesa '+areaN(area);}
    return [a,w];}
  posts().forEach(function(p){if(!visible(p))return;var ar=areaId(p.area||p.materia),af=afin(p.comId||p.instId,ar);var t=p.tipo==='plantilla'?'material':p.tipo;
    var c=p.comId&&comOf(p.comId);out.push({k:'post',t:t,o:p,s:(1+af[0]+likes(p)*.5+nComs(p)*.7+(p.img?.6:0))*fresco(p.creado),w:af[1]||(c?c.nombre:'')});});
  eventos().forEach(function(e){if(!vivo(e))return;var af=afin(e.comId,e.area),t=total(e),st=estado(e),u=0,w=af[1];
    if(st==='despegando'&&t/e.minimo>=.5){u+=2;w=w||'Está por despegar';}
    var dd=(new Date(e.fecha).getTime()-now)/86400000;if(dd<7)u+=1.5;
    out.push({k:'evento',t:'evento',o:e,s:(2+af[0]+t*.6+u)*Math.max(fresco(e.creado,72),dd<14?.6:.3),w:w||(st==='despegando'?'Evento por despegar':'Evento confirmado')});});
  list('pedidos').forEach(function(p){if(p.tomado)return;var af=afin(p.comId,p.area);out.push({k:'pedido',t:'pedido',o:p,s:(1+af[0]+nVotos(p)*.5)*fresco(p.creado,72),w:af[1]||'Quieren aprender'});});
  Object.keys(IX.coms).forEach(function(id){var c=IX.coms[id];if(c.tipo==='institucion'||nacio(c)||soyMiembro(id)||!c.creado)return;
    var n=nMiem(id);out.push({k:'com',t:'com',o:c,s:(1.5+(c.cat===me.area?2:0)+n*.8)*fresco(c.creado,120),w:'Comunidad por nacer'});});
  out.sort(function(a,b){return b.s-a.s;});
  var res=[];while(out.length){var i=0,L=res.length;if(L>=2&&res[L-1].k===res[L-2].k){i=out.findIndex(function(x){return x.k!==res[L-1].k;});if(i<0)i=0;}res.push(out.splice(i,1)[0]);}
  return res;
}


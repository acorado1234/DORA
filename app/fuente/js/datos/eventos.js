/**
 * EVENTOS (reglas): inscritos, organizador, estado (despegando, despegó,
 * cerrado) y votos de pedidos.
 * Si un evento muestra un estado equivocado, revisá estado() aquí.
 */
/* eventos */
function total(e){var t=0;Object.keys(e.inscritos||{}).forEach(function(k){var v=e.inscritos[k];if(v)t+=Math.max(1,v.cupos||1);});return t;}
function inscrito(e){return !!(e.inscritos&&e.inscritos[me.uid]);}
function soyOrg(e){return e.organizador&&e.organizador.uid===me.uid;}
function finMs(e){return new Date(e.fecha).getTime()+(e.dur||60)*60000;}
function estado(e){
  var now=Date.now(),t=total(e);
  if(e.cancelado)return 'cancelado';
  if(now>finMs(e))return t>=e.minimo?'realizado':'apagado';
  if(t>=e.minimo)return (e.maximo&&t>=e.maximo)?'lleno':'confirmado';
  if(now>new Date(e.cierre).getTime())return 'apagado';
  return 'despegando';
}
function vivo(e){var s=estado(e);return s==='despegando'||s==='confirmado'||s==='lleno';}
function eventos(){return list('eventos').sort(function(a,b){return a.fecha<b.fecha?-1:1;});}
function quienOrg(e){var c=e.comId&&comOf(e.comId);return e.porCom&&c?c.nombre:(e.organizador&&e.organizador.nombre)+(c?' · '+c.nombre:'');}
function nVotos(p){return Object.keys(p.votos||{}).filter(function(k){return p.votos[k];}).length;}


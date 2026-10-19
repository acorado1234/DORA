/**
 * RANKING: cada comunidad brilla según lo que comparte, organiza y suma.
 */
/* ranking: cada comunidad brilla con lo que comparte, organiza y suma */
function ranking(){
  var S={};
  function get(id){if(!id||!IX.coms[id])return null;return S[id]||(S[id]={com:IX.coms[id],score:0,posts:0,eventos:0,act:{}});}
  list('posts').forEach(function(p){var s=get(p.comId||p.instId);if(!s)return;s.posts++;s.score+=2;if(p.autor)s.act[p.autor.uid]=1;});
  list('eventos').forEach(function(e){if(e.cancelado)return;var s=get(e.comId||e.instId);if(!s)return;s.eventos++;s.score+=4;var st=estado(e);if(st==='confirmado'||st==='lleno'||st==='realizado')s.score+=6;if(e.organizador)s.act[e.organizador.uid]=1;});
  Object.keys(IX.mem).forEach(function(id){var s=get(id);if(s)s.score+=IX.mem[id].length;});
  return Object.keys(S).map(function(k){var s=S[k];s.nAct=Object.keys(s.act).length;s.miem=nMiem(k);s.score+=s.nAct*3;return s;}).filter(function(s){return s.score>0;}).sort(function(a,b){return b.score-a.score;});
}


/**
 * COMUNIDADES (reglas): índice de comunidades y miembros, nacer con NACE,
 * unirse, salir y qué publicaciones ve cada quien.
 */
/* ================= comunidades =================
   Dos tipos: institución (colegio/universidad; respaldo, verificable) y abierta (cualquiera la crea; nace con 5). */
var IX={coms:{},mem:{},mine:{}};
function buildIdx(){
  var m={};INST_SEED.forEach(function(s){m[s[0]]={id:s[0],nombre:s[1],tipo:'institucion',sub:s[2],cat:'',depto:'',verificado:false,color:'#9DB8E8',seed:true};});
  list('comunidades').forEach(function(d){m[d.id]=Object.assign({},m[d.id]||{},d,{id:d.id});});
  var mem={},mine={};list('miembros').forEach(function(x){if(!x.comId)return;(mem[x.comId]=mem[x.comId]||[]).push(x);if(me&&x.uid===me.uid)mine[x.comId]=1;});
  if(me&&me.instId)mine[me.instId]=1;
  IX={coms:m,mem:mem,mine:mine};
}
function comOf(id){return IX.coms[id]||null;}
function comName(id,fb){var c=comOf(id);return c?c.nombre:(fb||'');}
function comColor(c){return c&&c.color||(c&&c.tipo==='institucion'?'#9DB8E8':'#36C7AE');}
function nMiem(id){return (IX.mem[id]||[]).length;}
function soyMiembro(id){return !!(id&&IX.mine[id]);}
function nacio(c){return c.tipo==='institucion'||nMiem(c.id)>=NACE;}
function comIni(n){return ini(String(n).replace(/^(Colegio|Liceo|Instituto|Universidad|Escuela|Comunidad)( de| del| de la)?\s+/i,''));}
function cav(c,cls){return '<span class="cav'+(cls?' '+cls:'')+'" style="--c:'+comColor(c)+'" aria-hidden="true">'+esc(comIni(c.nombre))+'</span>';}
function comSub(c){if(c.tipo==='institucion')return [c.sub||'Institución',c.depto].filter(Boolean).join(' · ');return areaN(c.cat)||'Comunidad';}
function verBadge(c){return c&&c.verificado?' <span class="badge b-ver">'+ic('verified',13)+'Oficial</span>':'';}
function misComs(){return Object.keys(IX.mine).map(comOf).filter(Boolean).sort(function(a,b){return (a.id===(me&&me.instId)?-1:0)-(b.id===(me&&me.instId)?-1:0)||a.nombre.localeCompare(b.nombre);});}
function unirme(id){var c=comOf(id);if(!c||soyMiembro(id))return;var antes=nMiem(id);setDoc('miembros',id+'__'+me.uid,{comId:id,uid:me.uid,nombre:me.nombre,creado:new Date().toISOString()});
  if(c.tipo!=='institucion'&&antes<NACE&&antes+1>=NACE)toast('¡Nació! Con vos, '+c.nombre+' ya existe.',true);else toast('Te uniste a '+c.nombre+'.');}
function salirCom(id){if(id===me.instId){toast('Es tu institución. Cambiala desde tu perfil.');return;}delDoc('miembros',id+'__'+me.uid);toast('Saliste de la comunidad.');}
function visible(p){return !(p.alcance==='colegio'&&!soyMiembro(p.comId||p.instId));}


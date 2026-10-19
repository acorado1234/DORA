/**
 * BASE DE DATOS: colecciones (COLS), memoria local (D), modo db/local,
 * guardar, actualizar, borrar y listar documentos.
 * Toda escritura a la base pasa por setDoc/updDoc/delDoc/sendOnly.
 */
/* ================= datos ================= */
var COLS=['posts','eventos','pedidos','comunidades','miembros'];
var D={posts:{},eventos:{},pedidos:{},comunidades:{},miembros:{}};
var db=null,sampleFn=null,mode='loading';
var LKEY='dora-local-v3';
function loadLocal(){try{var o=JSON.parse(localStorage.getItem(LKEY)||'{}')||{};COLS.forEach(function(c){D[c]=o[c]||{};});}catch(e){}}
function saveLocal(){if(mode!=='local')return;try{localStorage.setItem(LKEY,JSON.stringify(D));}catch(e){toast('No hay espacio en este teléfono para guardar más.');}}
function fail(e){var c=e&&e.code;if(c==='invalid_argument')toast('No tenés permiso para publicar aquí.');else if(c==='quota_exceeded')toast('DORA llegó a su límite de espacio.');else toast('No se pudo guardar. Revisá tu conexión.');}
function setDoc(col,id,obj){D[col][id]=obj;saveLocal();render();if(mode==='db')return db.collection(col).doc(id).set(obj).catch(fail);return Promise.resolve();}
function updDoc(col,id,patch){var p=D[col][id];if(!p)return Promise.resolve();Object.keys(patch).forEach(function(k){var v=patch[k];if(v&&typeof v==='object'&&!Array.isArray(v)&&p[k]&&typeof p[k]==='object')p[k]=Object.assign({},p[k],v);else p[k]=v;});saveLocal();render();if(mode==='db')return db.collection(col).doc(id).update(patch).catch(fail);return Promise.resolve();}
function delDoc(col,id){delete D[col][id];saveLocal();render();if(mode==='db')return db.collection(col).doc(id).delete().catch(fail);return Promise.resolve();}
function sendOnly(col,id,obj,ok){if(mode!=='db'){toast('Necesitás conexión para esto.');return;}db.collection(col).doc(id).set(obj).then(function(){toast(ok);}).catch(fail);}
function list(col){return Object.keys(D[col]).map(function(k){var p=D[col][k];p.id=k;return p;});}
function posts(){return list('posts').sort(function(a,b){return a.creado<b.creado?1:-1;});}
function likes(p){return Object.keys(p.likes||{}).filter(function(k){return p.likes[k];}).length;}
function nComs(p){return Object.keys(p.comentarios||{}).filter(function(k){return p.comentarios[k];}).length;}


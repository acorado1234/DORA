/**
 * CUENTA: el mismo perfil en todos tus dispositivos (data/users/{cuenta}/perfil).
 * Si alguien entra en otro teléfono y no lo reconoce, el problema está aquí.
 */
/* ================= cuenta: el mismo perfil en todos tus dispositivos =================
   Copia privada del perfil en data/users/{cuenta}/perfil (solo la persona la ve).
   El uid de siempre se conserva, así lo ya publicado sigue siendo tuyo. */
var SALIO_KEY='dora-salio-v1';
var cuentaId=null;
function salioDeEsteTelefono(){try{return localStorage.getItem(SALIO_KEY)==='1';}catch(e){return false;}}
function marcarSalida(){try{localStorage.removeItem(PKEY);localStorage.setItem(SALIO_KEY,'1');}catch(e){}}
function perfilCuenta(){return db.collection('data/users/'+cuentaId).doc('perfil');}
function perfilValido(r){return !!(r&&typeof r.uid==='string'&&r.uid&&typeof r.nombre==='string'&&r.nombre&&r.adulto);}
function guardarPerfilCuenta(){if(!db||!cuentaId||!me)return;perfilCuenta().set(Object.assign({},me,{actualizado:new Date().toISOString()})).catch(function(){});}
function usarPerfilCuenta(r){me={uid:r.uid,nombre:String(r.nombre).slice(0,40),instId:r.instId||'',inst:r.inst||'',area:r.area||'',rol:r.rol||'',adulto:true};prev=null;try{localStorage.setItem(PKEY,JSON.stringify(me));}catch(e){}}
function unirCuenta(r){
  if(me){if(perfilValido(r)&&r.uid!==me.uid){usarPerfilCuenta(r);if(mode==='db')afterData();doRender(true);toast('Trajimos tu perfil de tu cuenta.');}else guardarPerfilCuenta();return;}
  if(!perfilValido(r))return;
  if(salioDeEsteTelefono()){prev=r;if(mode==='db'&&r.instId&&!ui.pick.onb)ui.pick.onb=comOf(r.instId)||null;doRender(true);return;}
  usarPerfilCuenta(r);if(mode==='db')afterData();doRender(true);toast('Hola de nuevo, '+me.nombre.split(' ')[0]+'.');
}
function conectarCuenta(){
  if(!useFn||!db)return;
  useFn('user').then(function(u){return u&&typeof u.id==='function'?u.id():null;}).then(function(id){
    if(!id)return;cuentaId=id;
    return perfilCuenta().get().then(function(snap){unirCuenta(snap&&snap.exists?snap.data():null);});
  }).catch(function(){});
}


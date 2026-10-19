/**
 * PERFIL LOCAL: quién sos en este teléfono (localStorage dora-perfil-v1).
 */
/* ================= perfil local ================= */
var PKEY='dora-perfil-v1';
var me=null;try{me=JSON.parse(localStorage.getItem(PKEY)||'null');}catch(e){me=null;}
var prev=null;
if(me&&!me.adulto){prev=me;me=null;} /* perfiles anteriores confirman edad una vez */
function saveMe(){try{localStorage.setItem(PKEY,JSON.stringify(me));localStorage.removeItem(SALIO_KEY);}catch(e){}guardarPerfilCuenta();}


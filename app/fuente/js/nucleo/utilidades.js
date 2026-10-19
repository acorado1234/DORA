/**
 * UTILIDADES: escapar texto (esc), fechas y horas en español, plurales,
 * ids, iniciales, avatares, normalizar textos y validar enlaces.
 */
/* ================= utilidades ================= */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
var MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
var DIAS=['dom','lun','mar','mié','jue','vie','sáb'];
function hace(iso){var m=Math.round((Date.now()-new Date(iso).getTime())/60000);if(m<1)return 'ahora';if(m<60)return 'hace '+m+' min';var h=Math.round(m/60);if(h<24)return 'hace '+h+' h';var d=new Date(iso);return d.getDate()+' '+MES[d.getMonth()];}
function fHora(iso){var d=new Date(iso),h=d.getHours(),m=d.getMinutes();return (h%12||12)+':'+(m<10?'0':'')+m+(h>=12?' p. m.':' a. m.');}
function fFecha(iso){var d=new Date(iso);return DIAS[d.getDay()]+' '+d.getDate()+' '+MES[d.getMonth()];}
function enTiempo(ms){var d=ms-Date.now();if(d<=0)return 'ya cerró';var h=d/3600000;if(h<1)return 'cierra en '+Math.max(1,Math.round(d/60000))+' min';if(h<24)return 'cierra en '+Math.round(h)+' h';var dd=Math.round(h/24);return 'cierra en '+dd+(dd===1?' día':' días');}
function pl(n,a,b){return n+' '+(n===1?a:b);}
function nid(p){return (p||'x')+Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
function ini(n){var p=String(n||'?').trim().split(/\s+/);return ((p[0]||'?').charAt(0)+(p[1]?p[1].charAt(0):'')).toUpperCase();}
var AVC=['#36C7AE','#8FD3C7','#F2C14E','#9DB8E8','#E8A3C4','#B9E66B','#F29E6B'];
function hash(s){var h=2166136261;s=String(s||'');for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return h;}
function av(nombre,uid,cls){return '<span class="avatar'+(cls?' '+cls:'')+'" style="background:'+AVC[hash(uid||nombre)%AVC.length]+'" aria-hidden="true">'+esc(ini(nombre))+'</span>';}
function norm(s){return String(s||'').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ');}
function slug(s){return norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'x';}
function safeUrl(u){u=String(u||'').trim();return /^https:\/\/[^\s"'<>]+$/i.test(u)?u:'';}

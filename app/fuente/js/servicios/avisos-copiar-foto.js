/**
 * SERVICIOS: copiar al portapapeles, toast (avisos) y leer fotos.
 */
/* ================= copiar, avisos, foto ================= */
function copyText(t){try{navigator.clipboard.writeText(t).then(function(){toast('Copiado.');},function(){fallbackCopy(t);});}catch(e){fallbackCopy(t);}}
function fallbackCopy(t){var ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();var ok=false;try{ok=document.execCommand('copy');}catch(e){}document.body.removeChild(ta);toast(ok?'Copiado.':'Seleccioná el texto y copialo a mano.');}
var tHost=document.getElementById('toast-host'),tT=null;
function toast(m,big){tHost.innerHTML='<div class="toast'+(big?' big':'')+'">'+esc(m)+'</div>';clearTimeout(tT);tT=setTimeout(function(){tHost.innerHTML='';},big?4200:3200);}
function leerFoto(f){
  if(!f)return;var fr=new FileReader();
  fr.onload=function(){var img=new Image();img.onload=function(){var mx=900,k=Math.min(1,mx/Math.max(img.width,img.height));var cv=document.createElement('canvas');cv.width=Math.round(img.width*k);cv.height=Math.round(img.height*k);cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);var q=.7,d=cv.toDataURL('image/jpeg',q);while(d.length>170000&&q>.3){q-=.08;d=cv.toDataURL('image/jpeg',q);}ui.draft.img=d;doRender(true);};img.onerror=function(){toast('No se pudo leer esa imagen. Probá con otra.');};img.src=fr.result;};
  fr.readAsDataURL(f);
}


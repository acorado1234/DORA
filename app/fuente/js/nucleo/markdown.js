/**
 * MARKDOWN: md() convierte el texto de la IA en HTML seguro.
 */
function md(t){
  var lines=String(t||'').split('\n'),h='',list=null;
  function inl(s){return esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g,'$1<i>$2</i>');}
  function close(){if(list){h+='</'+list+'>';list=null;}}
  lines.forEach(function(l){var s=l.trim();if(!s){close();return;}var m;
    if((m=s.match(/^#{1,6}\s+(.*)$/))){close();h+='<h4>'+inl(m[1])+'</h4>';}
    else if((m=s.match(/^[-*•]\s+(.*)$/))){if(list!=='ul'){close();h+='<ul>';list='ul';}h+='<li>'+inl(m[1])+'</li>';}
    else if((m=s.match(/^\d+[.)]\s+(.*)$/))){if(list!=='ol'){close();h+='<ol>';list='ol';}h+='<li>'+inl(m[1])+'</li>';}
    else {close();h+='<p>'+inl(s)+'</p>';}});
  close();return h;
}


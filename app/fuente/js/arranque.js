/**
 * ARRANQUE: conecta la base y la IA de Claude; si no hay, arranca en modo local.
 */
/* ================= arranque ================= */
function afterData(){buildIdx();if(prev&&prev.instId&&!ui.pick.onb){ui.pick.onb=comOf(prev.instId)||null;}if(me&&me.instId)joinInst(me.instId);}
function startLocal(){if(mode!=='loading')return;mode='local';loadLocal();afterData();render();}
doRender(true);
var useFn=window.claude&&typeof window.claude.use==='function'?window.claude.use.bind(window.claude):null;
if(!useFn)startLocal();
else{
  var fb=setTimeout(startLocal,9000);
  useFn('db').then(function(d){
    if(!d){clearTimeout(fb);startLocal();return;}
    db=d;var got={};conectarCuenta();
    COLS.forEach(function(c){
      try{db.collection(c).orderBy('creado','desc').limit(c==='miembros'?3000:(c==='comunidades'?1000:300)).onSnapshot(function(s){
        var n={};s.docs.forEach(function(x){var v=x.data();if(v)n[x.id]=JSON.parse(JSON.stringify(v));});D[c]=n;got[c]=1;
        if(mode==='loading'&&got.posts&&got.eventos&&got.miembros&&got.comunidades){clearTimeout(fb);mode='db';afterData();}
        render();
      },function(){if(mode==='loading'){clearTimeout(fb);startLocal();}else toast('Se perdió la conexión con la comunidad. Recargá la página.');});}
      catch(e){clearTimeout(fb);startLocal();}
    });
  }).catch(function(){clearTimeout(fb);startLocal();});
  useFn('sample').then(function(s){sampleFn=s||null;render();}).catch(function(){sampleFn=null;});
}

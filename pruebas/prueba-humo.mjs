import { chromium } from 'playwright';
const dir=process.argv[2];
const b = await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',args:['--headless=new']});
const ctx = await b.newContext({viewport:{width:390,height:844}});
const p = await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file://'+dir+'/dora.html');
const shot=async n=>p.screenshot({path:dir+'/v3-'+n+'.png'});
const W=t=>p.waitForTimeout(t||200);
await p.fill('#o-nombre','Ana López'); await p.selectOption('#o-area','matematica');
await p.fill('#cq-onb','javier'); await W(80); await p.click('.citem[data-id=liceo-javier]');
await p.click('#fOnb button[type=submit]'); await W(); // should fail: adult unchecked
const still=await p.$('#fOnb'); console.log('gate works', !!still);
await p.check('#fOnb input[type=checkbox]'); await p.click('#fOnb button[type=submit]'); await W(300); await shot('1');
// crear comunidad
await p.click('[data-a=tab][data-id=explorar]'); await W(); await shot('2');
await p.click('main [data-a=compose][data-id=comunidad] >> nth=0'); await W();
await p.fill('#c-nombre','Matemáticos de Xela'); await p.selectOption('#c-area','matematica'); await p.fill('#c-desc','Retos y olimpiadas cada sábado.');
await shot('3');
await p.click('#fCompose button[type=submit]'); await W(300); await shot('4');
// publicar aquí
await p.click('#layer [data-a=publicar-en]'); await W(); await p.click('#layer [data-a=compose][data-id=post]'); await W();
await p.fill('#c-texto','Primer reto: ¿cuántos triángulos hay en una estrella de 5 puntas?'); 
console.log('donde preset', await p.$eval('#c-com',e=>e.value));
await p.click('#fCompose button[type=submit]'); await W(300); await shot('5');
await p.keyboard.press('Escape'); await W();
// evento
await p.click('.fab'); await p.click('#layer [data-a=compose][data-id=evento]'); await W();
await p.fill('#c-titulo','Taller de olimpiadas'); await p.selectOption('#c-com',{index:1}); await W();
await p.click('#fCompose button[type=submit]'); await W(300); await p.keyboard.press('Escape'); await W();
// simular otra persona: comunidad por nacer creada por otro + evento ajeno
await p.evaluate(()=>{const k='dora-local-v3';const o=JSON.parse(localStorage.getItem(k));const now=new Date().toISOString();
 o.comunidades['c-baile-x']={nombre:'Baile folklórico GT',tipo:'abierta',cat:'baile',descripcion:'Ensayos abiertos.',color:'#F28FB0',creador:{uid:'u2',nombre:'Luis'},creado:now};
 o.miembros['c-baile-x__u2']={comId:'c-baile-x',uid:'u2',nombre:'Luis',creado:now};
 o.miembros['c-baile-x__u3']={comId:'c-baile-x',uid:'u3',nombre:'Sofía',creado:now};
 o.miembros['c-baile-x__u4']={comId:'c-baile-x',uid:'u4',nombre:'Marta',creado:now};
 o.miembros['c-baile-x__u5']={comId:'c-baile-x',uid:'u5',nombre:'Juan',creado:now};
 localStorage.setItem(k,JSON.stringify(o));});
await p.reload(); await W(400);
await p.click('[data-a=tab][data-id=inicio]'); await W(); await shot('6');
await p.screenshot({path:dir+'/v3-6full.png',fullPage:true});
// unirse a baile => nace
await p.click('main .fcom [data-a=unirme]'); await W(300); await shot('7');
await p.click('[data-a=tab][data-id=explorar]'); await W(); await p.screenshot({path:dir+'/v3-8full.png',fullPage:true});
const st=await p.evaluate(()=>JSON.parse(localStorage.getItem('dora-local-v3')));
console.log(Object.fromEntries(Object.entries(st).map(([k,v])=>[k,Object.keys(v).length])));
console.log('ERR',errs);
await b.close();

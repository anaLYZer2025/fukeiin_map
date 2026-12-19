const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
for(const [w,h] of [[360,740],[1440,900]])for(const sc of ['first','multi']){const c=await b.newContext({viewport:{width:w,height:h}});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
await c.addInitScript(()=>{if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('fukeiin-lists-v1',JSON.stringify({lists:[{id:'k',name:'香川',memo:'',ids:[],v:1}]}))}});
const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
const st=async()=>p.evaluate(()=>{const m=fk.map,c=m.getCenter();return location.hash+' '+c.lat.toFixed(3)+','+c.lng.toFixed(3)+' z'+m.getZoom().toFixed(1)+' pop:'+(document.querySelector('.leaflet-popup h3,.leaflet-popup .pn,.leaflet-popup b')?.textContent||'-')});
await p.goto('http://localhost:8765/#pref-37');await p.waitForTimeout(2000);
const add=async(n)=>{await p.evaluate(n=>document.querySelectorAll('#list button[data-id]')[n].click(),n);await p.waitForTimeout(1500);
 await p.evaluate(()=>{const bs=[...document.querySelector('.leaflet-popup').querySelectorAll('button')];bs[bs.findIndex(b=>/お気に入り/.test(b.textContent))+2].click()});await p.waitForTimeout(400);
 await p.evaluate(()=>[...document.querySelectorAll('.bsheet button')].find(b=>/香川/.test(b.textContent)).click());await p.waitForTimeout(400)};
if(sc==='multi'){for(const n of [0,20])await add(n)}
await add(40);const before=await st();
await p.evaluate(()=>document.querySelector('.toast .tlk').click());await p.waitForTimeout(1800);const mid=await st();
await p.evaluate(()=>document.querySelector('[data-mlclose]').click());await p.waitForTimeout(2600);
console.log(w,sc,'\n before',before,'\n list  ',mid,'\n closed',await st());await c.close()}
console.log('errs',errs);await b.close()})();
